package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class FarrowingQuickResult(val operationId: String, val status: CommandStatus, val input: RecordFarrowingInput)
class FarrowingQuickReads(private val tasks: ProductionTaskReads<FarrowingTask>, private val catalog: TaskCatalogReads, private val pigs: PigProfileReads) {
    suspend fun context(lease: ScopeLease, taskId: String, pigId: String, networkOnly: Boolean = false): FarrowingQuickContext {
        val task=tasks.task(lease,taskId);val metadata=catalog.metadata(lease,taskId);val pig=pigs.detail(lease,pigId)
        val sources=listOf(task.source,metadata.source,pig.source)
        if(networkOnly) require(sources.all { it == DataSource.NETWORK })
        return FarrowingQuickContext(requireNotNull(metadata.value),requireNotNull(task.value),requireNotNull(pig.value),DataSource.CACHE in sources)
    }
}
class FarrowingQuickActions(private val reads: FarrowingQuickReads, private val queue: SqliteCommandQueue,
    private val check: (ScopeLease)->Unit, private val onSaved: (ScopeLease,QueuedCommand)->Unit = {_,_->}) {
    private val mutex=Mutex()
    suspend fun records(lease: ScopeLease, taskId: String, pigId: String): List<FarrowingQuickResult> = withContext(Dispatchers.IO) {
        check(lease)
        queue.list(lease.scope).filter { it.input is RecordFarrowingInput && it.input.taskId == taskId && it.input.pigId == pigId && it.record.status != CommandStatus.CANCELLED }
            .map { FarrowingQuickResult(it.record.operationId,it.record.status,it.input as RecordFarrowingInput) }
    }
    suspend fun save(lease: ScopeLease, shown: FarrowingQuickContext, draft: FarrowingQuickDraft): FarrowingQuickResult = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease);require(shown.eligible && shown.pig.farmId == lease.scope.farmId)
        val rows=queue.list(lease.scope)
        val previous=rows.filter { it.input is RecordFarrowingInput && it.input.taskId == shown.task.id && it.input.pigId == shown.pig.id && it.record.status != CommandStatus.CANCELLED }
        require(previous.none { it.record.status in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN,CommandStatus.FAILED,CommandStatus.CONFLICTED) })
        val pending=previous.filter { it.record.status == CommandStatus.QUEUED }
        require(pending.none { (it.input as RecordFarrowingInput).completed })
        val fresh=reads.context(lease,shown.task.id,shown.pig.id)
        require(fresh.eligible && fresh.pig.role == shown.pig.role && fresh.pig.locationCode == shown.pig.locationCode && fresh.pig.location?.unitId == shown.pig.location?.unitId &&
            farrowingObservation(requireNotNull(fresh.row)) == farrowingObservation(requireNotNull(shown.row)))
        val base=pending.lastOrNull()?.let { (it.input as RecordFarrowingInput).counts } ?: farrowingObservation(requireNotNull(fresh.row)).counts
        val counts=farrowingCounts(draft.counts)
        require(farrowingCountsIncrease(base,counts) && farrowingTotal(counts) > 0 && (counts != base || draft.completed))
        // OTHER means different things in the old stock and record projections; preserve, never edit it here.
        require(counts.single { it.type == FarrowingPigletType.OTHER } == base.single { it.type == FarrowingPigletType.OTHER })
        val now=System.currentTimeMillis()
        val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply { timeZone=java.util.TimeZone.getTimeZone("UTC") }.format(java.util.Date(now))
        val input=RecordFarrowingInput(fresh.task.id,fresh.pig.id,fresh.task.batchId,fresh.pig.role,fresh.pig.locationCode,fresh.pig.location?.unitId,at,counts,draft.completed,
            farrowingObservation(requireNotNull(fresh.row)),pending.lastOrNull()?.record?.operationId)
        val deps=rows.filter { input.pigId in it.input.targetPigIds && it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED) }.map { it.record.id }.toSet()
        check(lease)
        val command=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,maxOf(now,(previous.maxOfOrNull{it.record.createdAtMillis}?:now-1)+1))
        runCatching { onSaved(lease,command) }
        FarrowingQuickResult(command.record.operationId,command.record.status,input)
    } }
    suspend fun cancel(lease: ScopeLease, taskId: String, pigId: String, id: String) = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease);queue.cancelFarrowingBranch(lease.scope,id,taskId,pigId,System.currentTimeMillis())
    } }
}
data class FarrowingQuickCallbacks(val context: suspend(String,String)->FarrowingQuickContext,
    val save: suspend(FarrowingQuickContext,FarrowingQuickDraft)->FarrowingQuickResult,
    val records: suspend(String,String)->List<FarrowingQuickResult>, val cancel: suspend(String,String,String)->Unit)
