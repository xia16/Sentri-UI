package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeRecordPregnancyBatchMutation
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.ProductionBatch
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

fun interface PregnantRecordGateway { suspend fun send(command:QueuedCommand):CommandOutcome }
class GraphqlPregnantRecordGateway(private val executor:GraphqlExecutor):PregnantRecordGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as RecordPregnantInput
        val response=executor.mutation(NativeRecordPregnancyBatchMutation(input.graphql()),command.record.operationId).production.record_pregnancy_batch
        return when(response.status.rawValue){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}
class PregnantRecordSync(private val queue:SqliteCommandQueue,private val gateway:PregnantRecordGateway,
    private val read:suspend(ScopeLease,String)->PregnantRecordContext,private val batch:suspend(ScopeLease,String)->ProductionBatch?,
    private val check:(ScopeLease)->Unit,private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis) {
    private val mutex=Mutex()
    private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is RecordPregnantInput&&it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as RecordPregnantInput
            val accepted=command.receipt?.let{runCatching{PregnantRecordReceipt.decode(it).also{value->require(value.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{
                val after=read(lease,input.pigId);check(lease)
                if(pregnantRecordReflected(input,after.pig))queue.finish(command,CommandOutcome.Success(accepted.copy(confirmed=true).encode()),now())
            }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Preserve original acceptance. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport{
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as RecordPregnantInput
                val facts=try{read(lease,input.pigId).also{check(lease)}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                // Matching dates can predate this observation; never treat the preflight snapshot as a receipt.
                if(facts.pig.farmId!=lease.scope.farmId||!pregnantRecordPreconditions(input,facts))return CommandOutcome.Rejected("PIG_OR_BATCH_CHANGED",true)
                input.targetBatchId?.let{id->
                    val target=try{batch(lease,id).also{check(lease)}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("BATCH_READ_UNAVAILABLE")}
                    if(target==null||target.farmId!=lease.scope.farmId||!pregnantJoinCandidate(target))return CommandOutcome.Rejected("DESTINATION_CHANGED",true)
                }
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val accepted=PregnantRecordReceipt(command.record.operationId,input.matingAt,input.targetBatchId?:input.originBatchId)
                queue.recordPregnantAcceptance(command,accepted.encode(),now())
                val after=read(lease,input.pigId);check(lease)
                return if(pregnantRecordReflected(input,after.pig))CommandOutcome.Success(accepted.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object {val operations=setOf("RecordPregnancyBatch")}
}
