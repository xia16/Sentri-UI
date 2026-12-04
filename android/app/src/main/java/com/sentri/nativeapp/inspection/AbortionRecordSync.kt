package com.sentri.nativeapp.inspection

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.NativeRecordAbortionBatchMutation
import com.sentri.nativeapp.graphql.type.*
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

/** Confirms the legacy event only. Causes and notes are deliberately retained as an unsent local supplement. */
data class AbortionRecordReceipt(val operationId:String,val pigId:String,val at:String,val target:String?,val confirmed:Boolean=false) {
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("pig",pigId).put("at",at)
        .put("target",target?:JSONObject.NULL).put("confirmed",confirmed).toString()
    fun validates(input:RecordAbortionInput,id:String)=operationId==id && pigId==input.pigId && pregnancySameTime(at,input.abortionAt) && target==input.targetBatchId
    companion object { fun decode(text:String)=JSONObject(text).let{
        require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","pig","at","target","confirmed"))
        require(it.get("format")==1 && it.get("accepted")==true)
        AbortionRecordReceipt(it.getString("operation"),it.getString("pig"),it.getString("at"),if(it.isNull("target"))null else it.getString("target"),it.get("confirmed") as? Boolean?:error("Invalid abortion confirmation"))
    } }
}
fun interface AbortionRecordGateway { suspend fun send(command:QueuedCommand):CommandOutcome }
class GraphqlAbortionRecordGateway(private val executor:GraphqlExecutor):AbortionRecordGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as RecordAbortionInput
        val request=ProductionRecordAbortionBatchCommandStrawberryInput(records=Optional.Present(listOf(ProductionAbortionRecordItemStrawberryInput(
            pig_id=input.pigId,abortion_at=Optional.Present(input.abortionAt)))))
        val status=executor.mutation(NativeRecordAbortionBatchMutation(request),command.record.operationId).production.record_abortion_batch.status.rawValue
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}
class AbortionRecordSync(private val queue:SqliteCommandQueue,private val gateway:AbortionRecordGateway,
    private val read:suspend(ScopeLease,String)->AbortionRecordContext,private val after:suspend(ScopeLease,RecordAbortionInput)->AbortionReadback,
    private val check:(ScopeLease)->Unit,private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis,
    private val unopenedLitter: suspend (ScopeLease, RecordAbortionInput) -> Boolean = { _, input -> input.sourceFarrowingTaskId == null }) {
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is RecordAbortionInput && it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as RecordAbortionInput
            val accepted=command.receipt?.let{runCatching{AbortionRecordReceipt.decode(it).also{v->require(v.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{
                val result=after(lease,input);check(lease)
                if(abortionReflected(input,result.pig,result.streamsLeft))queue.finish(command,CommandOutcome.Success(accepted.copy(confirmed=true).encode()),now())
            }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Only poll after known acceptance. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport{
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as RecordAbortionInput
                val facts=try{read(lease,input.pigId).also{check(lease)}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(facts.pig.farmId!=lease.scope.farmId||!abortionPreconditions(input,facts))return CommandOutcome.Rejected("PIG_OR_BATCH_CHANGED",true)
                if (input.sourceFarrowingTaskId != null) {
                    val empty = try { unopenedLitter(lease, input).also { check(lease) } }
                    catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { return CommandOutcome.NotSent("FARROWING_READ_UNAVAILABLE") }
                    if (!empty) return CommandOutcome.Rejected("FARROWING_LITTER_CHANGED", true)
                }
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val receipt=AbortionRecordReceipt(command.record.operationId,input.pigId,input.abortionAt,input.targetBatchId)
                queue.recordAbortionAcceptance(command,receipt.encode(),now())
                val result=after(lease,input);check(lease)
                return if(abortionReflected(input,result.pig,result.streamsLeft))CommandOutcome.Success(receipt.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object{val operations=setOf("RecordAbortionBatch")}
}
/** Derived from the durable event payload, never an evictable cache and never a blocker for later clinical work. */
data class AbortionCausePending(val operationId:String,val pigId:String,val abortionAt:String,val cause:AbortionCause,val note:String)
class AbortionCauseBacklog(private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit){
    suspend fun pending(lease:ScopeLease):List<AbortionCausePending> = withContext(Dispatchers.IO){
        check(lease)
        queue.list(lease.scope).filter{it.input is RecordAbortionInput && it.record.status==CommandStatus.SYNCED}.map{
            val input=it.input as RecordAbortionInput;AbortionCausePending(it.record.operationId,input.pigId,input.abortionAt,input.cause,input.note)
        }
    }
}
