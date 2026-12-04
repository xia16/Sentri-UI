package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class AbortionReadback(val pig: PigProfile, val streamsLeft: Boolean)
class AbortionRecordReads(private val profiles: PigProfileReads, private val batches: ProductionAuxiliaryReads,
    private val tasks: TaskCatalogReads, private val farrowing: ProductionTaskReads<FarrowingTask>? = null) {
    suspend fun unopenedLitter(lease: ScopeLease, input: RecordAbortionInput, networkOnly: Boolean): Boolean {
        val taskId = input.sourceFarrowingTaskId ?: return true
        val read = requireNotNull(farrowing).task(lease, taskId)
        if (networkOnly) require(read.source == DataSource.NETWORK)
        val task = read.value ?: return false
        return task.id == taskId && task.farmId == lease.scope.farmId && task.batchId == input.originBatchId &&
            task.status == ProductionTaskStatus.RUNNING.name && task.pigs.singleOrNull { it.id == input.pigId }?.let {
                it.location.unitId == input.unitId && it.location.locationCode == input.locationCode && it.hasUnopenedLitter()
            } == true
    }
    suspend fun context(lease: ScopeLease, id: String, networkOnly: Boolean = false): AbortionRecordContext {
        val profile = profiles.detail(lease, id).also { if(networkOnly) require(it.source == DataSource.NETWORK) }
        val pig = requireNotNull(profile.value)
        suspend fun batch(id: String) = batches.batch(lease, id).also { if(networkOnly) require(it.source == DataSource.NETWORK) }.value
        val batch = pig.currentBatchId?.let { requireNotNull(batch(it)) }
        val target = batch?.let { if(it.id == "${it.lineId}-default") it else batch("${it.lineId}-default") }
        return AbortionRecordContext(pig, batch, target)
    }
    suspend fun after(lease: ScopeLease, input: RecordAbortionInput): AbortionReadback {
        val pig = requireNotNull(profiles.detail(lease, input.pigId).also { require(it.source == DataSource.NETWORK) }.value)
        var left = true
        input.streamIds.forEach { id ->
            val task = tasks.metadata(lease, id).also { require(it.source == DataSource.NETWORK) }.value
            if(task != null) {
                require(task.batch.id == input.originBatchId)
                if(task.status != ProductionTaskStatus.COMPLETED && task.pigs.any { it.id == input.pigId && !it.disabled }) left = false
            }
        }
        return AbortionReadback(pig, left)
    }
}
class AbortionRecordActions(private val reads: AbortionRecordReads, private val queue: SqliteCommandQueue,
    private val check: (ScopeLease) -> Unit, private val onSaved: (ScopeLease, QueuedCommand) -> Unit = { _, _ -> }) {
    private val mutex = Mutex()
    suspend fun load(lease: ScopeLease, pigId: String, operationId: String? = null): AbortionRecordResult? = withContext(Dispatchers.IO) {
        check(lease)
        queue.list(lease.scope).lastOrNull { it.input is RecordAbortionInput && it.input.pigId == pigId &&
            if(operationId == null) it.record.status != CommandStatus.CANCELLED else it.record.operationId == operationId }
            ?.let { AbortionRecordResult(it.record.operationId, it.record.status, it.input as RecordAbortionInput) }
    }
    suspend fun save(lease: ScopeLease, shown: AbortionRecordContext, draft: AbortionRecordDraft,
        sourceFarrowingTaskId: String? = null): AbortionRecordResult = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease); require(shown.pig.farmId == lease.scope.farmId && shown.eligible && shown.exitReady)
        val rows = queue.list(lease.scope)
        require(rows.none { it.input is RecordAbortionInput && it.input.pigId == shown.pig.id && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) })
        val now = System.currentTimeMillis()
        val at = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US).apply {
            timeZone = java.util.TimeZone.getTimeZone("UTC")
        }.format(java.util.Date(now))
        val pig = shown.pig
        val input = RecordAbortionInput(pig.id, at, draft.cause, draft.note.trim(), pig.currentBatchId, shown.expectedBatchId, shown.batch?.lineId,
            shown.streamIds, pig.role, requireNotNull(heatProductionStatus(pig)), pig.lastMatingAt, pig.lastFarrowingAt, pig.locationCode, pig.location?.unitId,
            sourceFarrowingTaskId)
        require(abortionPreconditions(input, reads.context(lease, pig.id)))
        require(reads.unopenedLitter(lease, input, networkOnly = false))
        check(lease)
        val dependencies = rows.filter { pig.id in it.input.targetPigIds && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) }.map { it.record.id }.toSet()
        val saved = queue.enqueue(lease.scope, UUID.randomUUID().toString(), input, dependencies, now)
        runCatching { onSaved(lease, saved) }
        AbortionRecordResult(saved.record.operationId, saved.record.status, input)
    } }
    suspend fun cancel(lease: ScopeLease, pigId: String, operationId: String) = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease); queue.cancelAbortionRecord(lease.scope, operationId, pigId, System.currentTimeMillis())
    } }
}
data class AbortionRecordCallbacks(val context: suspend (String) -> AbortionRecordContext,
    val save: suspend (AbortionRecordContext, AbortionRecordDraft) -> AbortionRecordResult,
    val load: suspend (String, String?) -> AbortionRecordResult?, val cancel: suspend (String, String) -> Unit)
