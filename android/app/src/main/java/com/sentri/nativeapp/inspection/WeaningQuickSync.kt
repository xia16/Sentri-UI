package com.sentri.nativeapp.inspection

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.NativeRecordWeaningBatchMutation
import com.sentri.nativeapp.graphql.type.*
import com.sentri.nativeapp.graphql.NativeSubmitLactationPigStatusMutation
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.IdentityPigletInput
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

data class WeaningQuickReceipt(val operationId:String,val payload:String,val confirmed:Boolean=false) {
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("payload",payload).put("confirmed",confirmed).toString()
    fun validates(input:RecordWeaningCheckInput,id:String)=operationId==id&&CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,payload)==input
    companion object {fun decode(text:String)=JSONObject(text).let{
        require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","payload","confirmed")&&it.get("format")==1&&it.get("accepted")==true)
        WeaningQuickReceipt(it.get("operation") as? String?:error("Invalid operation"),it.get("payload") as? String?:error("Invalid payload"),it.get("confirmed") as? Boolean?:error("Invalid confirmation"))
    }}
}
fun interface WeaningQuickGateway {suspend fun send(command:QueuedCommand):CommandOutcome}
class GraphqlWeaningQuickGateway(private val executor:GraphqlExecutor):WeaningQuickGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as RecordWeaningCheckInput
        val commandInput=input.command()
        val status=if(!input.execute)executor.mutation(NativeSubmitLactationPigStatusMutation(commandInput.graphql()),command.record.operationId).production.submit_lactation_pig_status.status.rawValue
        else {
            val weight=(input.draft.weight?:input.baseline.totalWeight)?.toDouble()?.also{require(it.isFinite())}
            val record=ProductionWeaningRecordItemStrawberryInput(pig_id=input.pigId,weaning_at=Optional.Present(input.occurredAt),
                check_status=Optional.Present(commandInput.assessment?.graphql()),description=Optional.Present(commandInput.description),is_obsoleted=Optional.Present(commandInput.obsoleted),
                obsoleted_reason=Optional.Present(commandInput.obsoletedReason),male_count=Optional.Present(input.draft.male),female_count=Optional.Present(input.draft.female),
                total_count=Optional.Present(weaningTotal(input.draft.counts)),weaned_weight=Optional.Present(weight),
                piglet_counts=Optional.Present(input.draft.counts.map{it.graphql()}),piglet_type_counts=Optional.Present(input.draft.counts.map{it.graphql()}),
                identity_piglets=Optional.Present(input.draft.identities.map{it.graphql()}))
            executor.mutation(NativeRecordWeaningBatchMutation(ProductionRecordWeaningBatchCommandStrawberryInput(records=Optional.Present(listOf(record)))),command.record.operationId).production.record_weaning_batch.status.rawValue
        }
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}
class WeaningQuickSync(private val queue:SqliteCommandQueue,private val gateway:WeaningQuickGateway,
    private val read:suspend(ScopeLease,String,String)->WeaningQuickContext,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis,
    private val identitiesAvailable:suspend(ScopeLease,List<IdentityPigletInput>)->Boolean={_,_->true}) {
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is RecordWeaningCheckInput&&it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as RecordWeaningCheckInput
            val accepted=command.receipt?.let{runCatching{WeaningQuickReceipt.decode(it).also{r->require(r.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{val facts=read(lease,input.taskId,input.pigId);check(lease)
                if(facts.pig.farmId==lease.scope.farmId&&weanExecutionReadback(input,facts))queue.finish(command,CommandOutcome.Success(accepted.copy(confirmed=true).encode()),now())
            }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep acceptance; only re-read. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport {
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as RecordWeaningCheckInput
                val facts=try{read(lease,input.taskId,input.pigId).also{check(lease)}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(facts.pig.farmId!=lease.scope.farmId||input.execute&&(!facts.executionReady||input.expectedDefaultBatch!="${facts.metadata.batch.line?.id}-default")||!facts.eligible||facts.task.batchId!=input.batchId||facts.pig.role!=input.role||facts.pig.lifecycle!=input.lifecycle||
                    facts.pig.locationCode!=input.locationCode||facts.pig.location?.unitId!=input.unitId||weaningObservation(requireNotNull(facts.row?.result))!=weaningObservation(input.baseline))return CommandOutcome.Rejected("SOW_OR_LITTER_CHANGED",true)
                val newCodes=weaningChangedIdentities(weaningIdentities(input.baseline),input.draft.identities)
                val free=try{identitiesAvailable(lease,newCodes).also{check(lease)}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("IDENTITY_READ_UNAVAILABLE")}
                if(!free)return CommandOutcome.Rejected("IDENTITY_IN_USE",true)
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command);if(sent !is CommandOutcome.Success)return sent
                val receipt=WeaningQuickReceipt(command.record.operationId,CommandPayloadCodec.encode(input))
                queue.recordWeaningAcceptance(command,receipt.encode(),now())
                val after=read(lease,input.taskId,input.pigId);check(lease)
                return if(after.pig.farmId==lease.scope.farmId&&weanExecutionReadback(input,after))CommandOutcome.Success(receipt.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object {val operations=setOf("RecordWeaningCheck","ExecuteWeaning")}
}
