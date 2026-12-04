package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

fun interface FarrowingQuickGateway { suspend fun send(command: QueuedCommand): CommandOutcome }
// Legacy cumulative commands are retained for review, never sent as ledger deltas.
object RetiredFarrowingQuickGateway : FarrowingQuickGateway {
    override suspend fun send(command: QueuedCommand): CommandOutcome = CommandOutcome.NotSent("LEDGER_MIGRATION_REQUIRED")
}
class FarrowingQuickSync(private val queue: SqliteCommandQueue, private val gateway: FarrowingQuickGateway,
    private val read: suspend(ScopeLease,String,String)->FarrowingQuickContext, private val check: (ScopeLease)->Unit,
    private val context: (ScopeLease)->QueueContext?, private val now: ()->Long=System::currentTimeMillis) {
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    private fun acceptance(command: QueuedCommand): FarrowingQuickReceipt? = command.receipt?.let { raw -> runCatching {
        FarrowingQuickReceipt.decode(raw).also { require(it.validates(command.input as RecordFarrowingInput,command.record.operationId)) }
    }.getOrNull() }
    private fun confirmed(command: QueuedCommand, accepted: FarrowingQuickReceipt, facts: FarrowingQuickContext): CommandOutcome.Success? {
        val row=facts.row?:return null
        if(!farrowingReadback(command.input as RecordFarrowingInput,accepted.before,row)) return null
        return CommandOutcome.Success(accepted.copy(after=farrowingObservation(row)).encode())
    }
    suspend fun sync(lease: ScopeLease)=withContext(Dispatchers.IO) { mutex.withLock {
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease)) queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated || !ctx.goodNetwork) return@withLock
        queue.list(lease.scope).filter { it.input is RecordFarrowingInput && it.record.status == CommandStatus.UNCERTAIN }.forEach { command ->
            val accepted=acceptance(command)?:return@forEach
            val input=command.input as RecordFarrowingInput
            try { val facts=read(lease,input.taskId,input.pigId);check(lease);confirmed(command,accepted,facts)?.let { queue.finish(command,it,now()) } }
            catch(cancelled: CancellationException) { throw cancelled } catch(_: Exception) { /* Keep accepted result for later readback. */ }
        }
        val dispatcher=CommandDispatcher(queue,object: CommandTransport {
            override suspend fun send(command: QueuedCommand): CommandOutcome {
                val input=command.input as RecordFarrowingInput
                val facts=try { read(lease,input.taskId,input.pigId).also { check(lease) } }
                    catch(cancelled: CancellationException) { throw cancelled } catch(_: Exception) { return CommandOutcome.NotSent("READ_UNAVAILABLE") }
                if(!facts.eligible || facts.pig.farmId != lease.scope.farmId || facts.task.batchId != input.batchId || facts.pig.role != input.role ||
                    facts.pig.locationCode != input.locationCode || facts.pig.location?.unitId != input.unitId) return CommandOutcome.Rejected("PIG_OR_TASK_CHANGED",true)
                val before=if(input.joinOperation != null) {
                    val parent=queue.list(lease.scope).singleOrNull { it.record.operationId==input.joinOperation && it.record.id in command.record.dependsOn }
                    val join=parent?.input as? JoinFarrowingBatchInput
                    if(parent?.record?.status!=CommandStatus.SYNCED || join?.taskId!=input.taskId || join.pigId!=input.pigId || join.targetBatchId!=input.batchId)
                        return CommandOutcome.Rejected("JOIN_UNCONFIRMED",true)
                    val receipt=parent.receipt?.let { runCatching { FarrowingEntryReceipt.decode(it) }.getOrNull() }
                    val initial=receipt?.takeIf { it.validates(join,parent.record.operationId) }?.after
                        ?:return CommandOutcome.Rejected("JOIN_RECEIPT_MISSING",true)
                    if(farrowingTotal(initial.counts)>0 || initial.records.isNotEmpty())return CommandOutcome.Rejected("BIRTHS_ALREADY_RECORDED",true)
                    initial
                } else if(input.previousOperation == null) requireNotNull(input.baseline) else {
                    val parent=queue.list(lease.scope).singleOrNull { it.record.operationId == input.previousOperation && it.record.id in command.record.dependsOn }
                    val previous=parent?.input as? RecordFarrowingInput
                    if(parent?.record?.status != CommandStatus.SYNCED || previous?.taskId != input.taskId || previous.pigId != input.pigId) return CommandOutcome.Rejected("PREVIOUS_FARROWING_UNCONFIRMED",true)
                    acceptance(parent)?.after?:return CommandOutcome.Rejected("PREVIOUS_RECEIPT_MISSING",true)
                }
                if(farrowingObservation(requireNotNull(facts.row)) != before) return CommandOutcome.Rejected("FARROWING_HISTORY_CHANGED",true)
                if(!farrowingCountsIncrease(before.counts,input.counts) || before.counts == input.counts && !input.completed) return CommandOutcome.Rejected("INVALID_COUNTS",true)
                if(input.counts.single { it.type == com.sentri.nativeapp.production.FarrowingPigletType.OTHER } != before.counts.single { it.type == com.sentri.nativeapp.production.FarrowingPigletType.OTHER }) return CommandOutcome.Rejected("LEGACY_OTHER_CHANGED",true)
                if(context(lease) != ctx) return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success) return sent
                val accepted=FarrowingQuickReceipt(command.record.operationId,before)
                queue.recordFarrowingAcceptance(command,accepted.encode(),now())
                val after=read(lease,input.taskId,input.pigId);check(lease)
                return confirmed(command,accepted,after)?:CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne()) check(lease)
    } }
    companion object { val operations=setOf("RecordTaskFarrowing") }
}
