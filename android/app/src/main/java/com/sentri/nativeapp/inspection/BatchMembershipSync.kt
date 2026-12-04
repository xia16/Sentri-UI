package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeJoinInspectionBatchMutation
import com.sentri.nativeapp.graphql.NativeLeaveInspectionBatchMutation
import com.sentri.nativeapp.production.ProductionBatch
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

data class BatchMembershipReceipt(val operationId:String,val payload:String,val confirmed:Boolean=false){
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("payload",payload).put("confirmed",confirmed).toString()
    fun validates(input:ChangeBatchMembershipInput,id:String)=operationId==id&&CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,payload)==input
    companion object{fun decode(text:String)=JSONObject(text).let{
        require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","payload","confirmed")&&it.get("format")==1&&it.get("accepted")==true)
        BatchMembershipReceipt(it.get("operation") as? String?:error("Invalid operation"),it.get("payload") as? String?:error("Invalid payload"),it.get("confirmed") as? Boolean?:error("Invalid confirmation"))
    }}
}
fun interface BatchMembershipGateway {suspend fun send(command:QueuedCommand):CommandOutcome}
class GraphqlBatchMembershipGateway(private val executor:GraphqlExecutor):BatchMembershipGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as ChangeBatchMembershipInput
        val status=when(input.action){
            BatchMembershipAction.JOIN->executor.mutation(NativeJoinInspectionBatchMutation(input.joinGraphql()),command.record.operationId).production.join_batch.status.rawValue
            BatchMembershipAction.LEAVE->executor.mutation(NativeLeaveInspectionBatchMutation(input.leaveGraphql()),command.record.operationId).production.leave_batch.status.rawValue
        }
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}

class BatchMembershipSync(private val queue:SqliteCommandQueue,private val gateway:BatchMembershipGateway,
    private val read:suspend(ScopeLease,String)->BatchMembershipContext,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val target:suspend(ScopeLease,String)->ProductionBatch,
    private val now:()->Long=System::currentTimeMillis){
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is ChangeBatchMembershipInput&&it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as ChangeBatchMembershipInput
            val accepted=command.receipt?.let{runCatching{BatchMembershipReceipt.decode(it).also{v->require(v.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{val facts=read(lease,input.before.pigId);check(lease)
                if(batchMembershipMatches(input,facts))queue.finish(command,CommandOutcome.Success(accepted.copy(confirmed=true).encode()),now())
            }catch(c:CancellationException){throw c}catch(_:Exception){/* Known acceptance only permits readback. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport{
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as ChangeBatchMembershipInput
                val facts=try{read(lease,input.before.pigId).also{check(lease)}}catch(c:CancellationException){throw c}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(facts.pig.farmId!=lease.scope.farmId||facts.pig.lifecycle!="ACTIVE"||PigIdentityBaseline.from(facts.pig)!=input.before)return CommandOutcome.Rejected("SOW_OR_ASSESSMENT_CHANGED",true)
                val destination=try{target(lease,input.target.id).also{check(lease)}}catch(c:CancellationException){throw c}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(BatchMembershipTarget.from(destination)!=input.target||facts.current?.lineId!=input.originLine)return CommandOutcome.Rejected("BATCH_CHANGED",true)
                if(input.action==BatchMembershipAction.LEAVE&&(facts.productionBatch==null||facts.defaultBatch?.id!=input.target.id))return CommandOutcome.Rejected("DEFAULT_BATCH_CHANGED",true)
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val receipt=BatchMembershipReceipt(command.record.operationId,CommandPayloadCodec.encode(input))
                queue.recordBatchMembershipAcceptance(command,receipt.encode(),now())
                val after=read(lease,input.before.pigId);check(lease)
                return if(batchMembershipMatches(input,after))CommandOutcome.Success(receipt.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object{val operations=setOf("ChangeBatchMembership")}
}
