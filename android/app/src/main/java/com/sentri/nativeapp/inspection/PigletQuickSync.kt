package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.*
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

fun interface PigletQuickGateway { suspend fun send(command:QueuedCommand):CommandOutcome }
class GraphqlPigletQuickGateway(private val executor:GraphqlExecutor):PigletQuickGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as RecordPigletQuickInput;val draft=input.draft
        val status=when(draft.kind){
            PigletQuickKind.ITEMS->executor.mutation(NativeSubmitPigletHandlingItemMutation(SubmitPigletItemsInput(input.taskId,input.pigId,draft.items.sortedBy{it.name},input.occurredAt).graphql()),command.record.operationId).production.submit_piglet_handling_item.status.rawValue
            PigletQuickKind.WEIGHT->executor.mutation(NativeSubmitPigletTotalWeightMutation(SubmitPigletWeightInput(input.taskId,input.pigId,requireNotNull(draft.weight),input.occurredAt).graphql()),command.record.operationId).production.submit_piglet_total_weight.status.rawValue
            PigletQuickKind.INFO->executor.mutation(NativeSubmitPigletInfoMutation(SubmitPigletInfoInput(input.taskId,input.pigId,requireNotNull(draft.female),requireNotNull(draft.male),draft.identities,draft.weight,null,null,input.occurredAt).graphql()),command.record.operationId).production.submit_piglet_info.status.rawValue
        }
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}
class PigletQuickSync(private val queue:SqliteCommandQueue,private val gateway:PigletQuickGateway,
    private val read:suspend(ScopeLease,String,String)->PigletQuickContext,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis,
    private val identitiesAvailable:suspend(ScopeLease,List<IdentityPigletInput>)->Boolean={_,_->true}) {
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    private fun acceptance(command:QueuedCommand)=command.receipt?.let{runCatching{PigletQuickReceipt.decode(it).also{v->require(v.operationId==command.record.operationId)}}.getOrNull()}
    private fun confirmed(command:QueuedCommand,accepted:PigletQuickReceipt,facts:PigletQuickContext):CommandOutcome.Success? {
        val row=facts.row?:return null
        if(!pigletReadback(command.input as RecordPigletQuickInput,accepted.before,row))return null
        return CommandOutcome.Success(accepted.copy(after=pigletObservation(row)).encode())
    }
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is RecordPigletQuickInput && it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val accepted=acceptance(command)?:return@forEach;val input=command.input as RecordPigletQuickInput
            try{val facts=read(lease,input.taskId,input.pigId);check(lease);confirmed(command,accepted,facts)?.let{queue.finish(command,it,now())}}
            catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Preserve accepted result. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport{
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as RecordPigletQuickInput
                val facts=try{read(lease,input.taskId,input.pigId).also{check(lease)}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(!facts.eligible || facts.pig.farmId!=lease.scope.farmId || facts.task.batchId!=input.batchId || facts.pig.role!=input.role ||
                    facts.pig.locationCode!=input.locationCode || facts.pig.location?.unitId!=input.unitId)return CommandOutcome.Rejected("PIG_OR_TASK_CHANGED",true)
                val before=if(input.previousOperation==null)input.baseline else{
                    val parent=queue.list(lease.scope).singleOrNull{it.record.operationId==input.previousOperation && it.record.id in command.record.dependsOn}
                    val previous=parent?.input as? RecordPigletQuickInput
                    if(parent?.record?.status!=CommandStatus.SYNCED || previous?.pigId!=input.pigId || previous.taskId!=input.taskId)return CommandOutcome.Rejected("PREVIOUS_RECORD_UNCONFIRMED",true)
                    acceptance(parent)?.after?:return CommandOutcome.Rejected("PREVIOUS_RECEIPT_MISSING",true)
                }
                if(pigletObservation(requireNotNull(facts.row))!=before)return CommandOutcome.Rejected("LITTER_CHANGED",true)
                if(!pigletDraftAllowed(input.draft,facts))return CommandOutcome.Rejected("ITEM_OR_IDENTITY_CHANGED",true)
                if(input.draft.kind==PigletQuickKind.INFO) {
                    val available=try{identitiesAvailable(lease,requireNotNull(input.draft.identities)).also{check(lease)}}
                        catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("IDENTITY_READ_UNAVAILABLE")}
                    if(!available)return CommandOutcome.Rejected("IDENTITY_IN_USE",true)
                }
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val receipt=PigletQuickReceipt(command.record.operationId,before)
                queue.recordPigletAcceptance(command,receipt.encode(),now())
                val after=read(lease,input.taskId,input.pigId);check(lease)
                return confirmed(command,receipt,after)?:CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object {val operations=setOf("RecordPigletQuick")}
}
