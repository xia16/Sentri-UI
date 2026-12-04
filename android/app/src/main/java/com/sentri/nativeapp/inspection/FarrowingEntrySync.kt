package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeJoinFarrowingBatchMutation
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.ProductionBatch
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

fun interface FarrowingEntryGateway { suspend fun send(command:QueuedCommand):CommandOutcome }
class GraphqlFarrowingEntryGateway(private val executor:GraphqlExecutor):FarrowingEntryGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as JoinFarrowingBatchInput
        val status=executor.mutation(NativeJoinFarrowingBatchMutation(input.graphql()),command.record.operationId).production.join_batch.status.rawValue
        return when(status) { "SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain }
    }
}
class FarrowingEntrySync(private val queue:SqliteCommandQueue,private val gateway:FarrowingEntryGateway,
    private val read:suspend(ScopeLease,String)->FarrowingEntryContext,private val batch:suspend(ScopeLease,String)->ProductionBatch?,
    private val boar:suspend(ScopeLease,String)->PigProfile?,private val after:suspend(ScopeLease,JoinFarrowingBatchInput)->FarrowingQuickContext,
    private val check:(ScopeLease)->Unit,private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis) {
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    private fun acceptance(command:QueuedCommand):FarrowingEntryReceipt? = command.receipt?.let { runCatching {
        FarrowingEntryReceipt.decode(it).also { value->require(value.validates(command.input as JoinFarrowingBatchInput,command.record.operationId)) }
    }.getOrNull() }
    private fun confirmed(command:QueuedCommand,receipt:FarrowingEntryReceipt,facts:FarrowingQuickContext):CommandOutcome.Success? =
        farrowingJoinReadback(command.input as JoinFarrowingBatchInput,facts)?.let { CommandOutcome.Success(receipt.copy(after=it).encode()) }
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO) { mutex.withLock {
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated || !ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter { it.input is JoinFarrowingBatchInput && it.record.status==CommandStatus.UNCERTAIN }.forEach { command ->
            val accepted=acceptance(command)?:return@forEach
            try { val facts=after(lease,command.input as JoinFarrowingBatchInput);check(lease);confirmed(command,accepted,facts)?.let { queue.finish(command,it,now()) } }
            catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep acceptance; never join twice. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport {
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as JoinFarrowingBatchInput
                val facts=try { read(lease,input.pigId).also { check(lease) } }
                    catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(facts.pig.farmId!=lease.scope.farmId || !farrowingEntryPreconditions(input,facts))return CommandOutcome.Rejected("PIG_OR_BATCH_CHANGED",true)
                val target=try { batch(lease,input.targetBatchId).also { check(lease) } }
                    catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("BATCH_READ_UNAVAILABLE")}
                if(target==null || target.farmId!=lease.scope.farmId || !farrowingEntryTarget(input,target))return CommandOutcome.Rejected("DESTINATION_CHANGED",true)
                val sire=try { boar(lease,input.boarId).also { check(lease) } }
                    catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("BOAR_READ_UNAVAILABLE")}
                if(sire?.let { it.farmId==lease.scope.farmId && matingBoarEligible(it) }!=true)return CommandOutcome.Rejected("BOAR_CHANGED",true)
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val receipt=FarrowingEntryReceipt(command.record.operationId,input.pigId,input.targetBatchId,input.taskId,input.matingAt)
                queue.recordFarrowingEntryAcceptance(command,receipt.encode(),now())
                val factsAfter=after(lease,input);check(lease)
                return confirmed(command,receipt,factsAfter)?:CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    } }
    companion object { val operations=setOf("JoinFarrowingBatch") }
}
