package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeCompleteProductionTaskMutation
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.GrowingStage
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

data class GrowingCompletionReceipt(val operationId:String,val payload:String,val confirmed:Boolean=false){
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("payload",payload).put("confirmed",confirmed).toString()
    fun validates(input:CompleteGrowingTaskInput,id:String)=operationId==id&&CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,payload)==input
    companion object{fun decode(text:String)=JSONObject(text).let{
        require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","payload","confirmed")&&it.get("format")==1&&it.get("accepted")==true)
        GrowingCompletionReceipt(it.get("operation") as? String?:error("Invalid operation"),it.get("payload") as? String?:error("Invalid payload"),it.get("confirmed") as? Boolean?:error("Invalid confirmation"))
    }}
}
fun interface GrowingCompletionGateway{suspend fun send(command:QueuedCommand):CommandOutcome}
class GraphqlGrowingCompletionGateway(private val executor:GraphqlExecutor):GrowingCompletionGateway{
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as CompleteGrowingTaskInput
        val status=executor.mutation(NativeCompleteProductionTaskMutation(input.command().graphql()),command.record.operationId).production.complete_task.status.rawValue
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}
/** Background work only reconciles accepted results. A queued ending is never submitted after a later reconnect. */
class GrowingCompletionSync(private val queue:SqliteCommandQueue,private val gateway:GrowingCompletionGateway,
    private val read:suspend(ScopeLease,String,String)->GrowingCompletionContext,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val enabledStages:Set<GrowingStage> = setOf(GrowingStage.NURSERY),
    private val now:()->Long=System::currentTimeMillis){
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    private fun recover(lease:ScopeLease){if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)}
    suspend fun sendConfirmed(lease:ScopeLease,id:String)=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);recover(lease)
        val saved=queue.list(lease.scope).single{it.record.operationId==id};val input=saved.input as CompleteGrowingTaskInput
        require(input.baseline.farmId==lease.scope.farmId&&input.baseline.stage in enabledStages)
        val ctx=context(lease)?:return@withLock
        if(!ctx.authenticated||!ctx.goodNetwork||saved.record.status!=CommandStatus.QUEUED)return@withLock
        val dispatcher=CommandDispatcher(queue,object:CommandTransport{
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val facts=try{read(lease,input.taskId,id).also{check(lease)}}catch(c:CancellationException){throw c}catch(_:Exception){return CommandOutcome.Rejected("ENDING_NOT_SENT")}
                if(!facts.ready||facts.metadata.farmId!=lease.scope.farmId||growingComparable(facts.task)!=growingComparable(input.baseline)||facts.metadata.startedAt!=input.startedAt)return CommandOutcome.Rejected("TASK_CHANGED",true)
                if(context(lease)!=ctx)return CommandOutcome.Rejected("ENDING_NOT_SENT")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return if(sent is CommandOutcome.NotSent)CommandOutcome.Rejected("ENDING_NOT_SENT")else sent
                val receipt=GrowingCompletionReceipt(command.record.operationId,CommandPayloadCodec.encode(input))
                queue.recordGrowingCompletionAcceptance(command,receipt.encode(),now())
                val after=read(lease,input.taskId,id);check(lease)
                return if(growingCompletionMatches(input,after))CommandOutcome.Success(receipt.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimSpecificOperation(c,t,"CompleteGrowingTask",id)},now=now)
        dispatcher.drainOne()
    }}
    suspend fun reconcile(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);recover(lease);val ctx=context(lease)?:return@withLock
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is CompleteGrowingTaskInput&&it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as CompleteGrowingTaskInput
            val receipt=command.receipt?.let{runCatching{GrowingCompletionReceipt.decode(it).also{v->require(v.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{val facts=read(lease,input.taskId,command.record.operationId);check(lease)
                if(facts.metadata.farmId==lease.scope.farmId&&growingCompletionMatches(input,facts))queue.finish(command,CommandOutcome.Success(receipt.copy(confirmed=true).encode()),now())
            }catch(c:CancellationException){throw c}catch(_:Exception){/* Readback cannot replay completion. */}
        }
    }}
    companion object{val operations=setOf("CompleteGrowingTask")}
}
