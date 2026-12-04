package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeMarkTaskPigMutation
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

data class TaskMarkReceipt(val operationId:String,val payload:String,val confirmed:Boolean=false) {
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("payload",payload).put("confirmed",confirmed).toString()
    fun validates(input:RecordTaskMarkInput,id:String)=operationId==id && CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,payload)==input
    companion object { fun decode(text:String)=JSONObject(text).let{
        require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","payload","confirmed") && it.get("format")==1 && it.get("accepted")==true)
        TaskMarkReceipt(it.get("operation") as? String?:error("Invalid operation"),it.get("payload") as? String?:error("Invalid payload"),it.get("confirmed") as? Boolean?:error("Invalid confirmation"))
    } }
}
fun interface TaskMarkGateway { suspend fun send(command:QueuedCommand):CommandOutcome }
class GraphqlTaskMarkGateway(private val executor:GraphqlExecutor):TaskMarkGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as RecordTaskMarkInput
        val status=executor.mutation(NativeMarkTaskPigMutation(input.command().graphql()),command.record.operationId).production.mark_task_pig.status.rawValue
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}
class TaskMarkSync(private val queue:SqliteCommandQueue,private val gateway:TaskMarkGateway,
    private val read:suspend(ScopeLease,String,String)->TaskMarkContext,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis) {
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is RecordTaskMarkInput && it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as RecordTaskMarkInput
            val accepted=command.receipt?.let{runCatching{TaskMarkReceipt.decode(it).also{v->require(v.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{val facts=read(lease,input.taskId,input.pigId);check(lease)
                if(facts.pig.farmId==lease.scope.farmId&&taskMarkMatches(input,facts))queue.finish(command,CommandOutcome.Success(accepted.copy(confirmed=true).encode()),now())
            }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Preserve known acceptance. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport {
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as RecordTaskMarkInput
                val facts=try{read(lease,input.taskId,input.pigId).also{check(lease)}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(facts.pig.farmId!=lease.scope.farmId || !facts.eligible || facts.task.batch.id!=input.batchId || facts.task.kind!=input.kind ||
                    facts.pig.locationCode!=input.location || facts.pig.location?.unitId!=input.unit || facts.member?.mark!=input.before)return CommandOutcome.Rejected("SOW_OR_ASSESSMENT_CHANGED",true)
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val receipt=TaskMarkReceipt(command.record.operationId,CommandPayloadCodec.encode(input))
                queue.recordTaskMarkAcceptance(command,receipt.encode(),now())
                val after=read(lease,input.taskId,input.pigId);check(lease)
                return if(after.pig.farmId==lease.scope.farmId&&taskMarkMatches(input,after))CommandOutcome.Success(receipt.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object {val operations=setOf("RecordTaskMark")}
}

internal fun taskMarkMatches(input:RecordTaskMarkInput,facts:TaskMarkContext)=facts.task.id==input.taskId&&facts.task.batch.id==input.batchId&&facts.task.kind==input.kind&&facts.member?.let{it.mark==input.mark}==true
