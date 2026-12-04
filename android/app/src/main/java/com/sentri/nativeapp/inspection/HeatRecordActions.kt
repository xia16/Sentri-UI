package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class HeatRecordDraft(val mode: HeatRecordMode = HeatRecordMode.RECORD_ONLY, val batchId: String? = null)
data class HeatRecordResult(val operationId: String, val status: CommandStatus, val input: RecordHeatInput)

class HeatRecordReads(private val profiles: PigProfileReads, private val batches: ProductionAuxiliaryReads) {
    suspend fun context(lease: ScopeLease, id: String, networkOnly: Boolean = false): HeatRecordContext {
        val profile = profiles.detail(lease, id)
        if (networkOnly) require(profile.source == DataSource.NETWORK)
        val pig = requireNotNull(profile.value)
        val batch = pig.currentBatchId?.let { batches.batch(lease, it).also { row ->
            if (networkOnly) require(row.source == DataSource.NETWORK)
        }.value.let(::requireNotNull) }
        return HeatRecordContext(pig, batch)
    }
    suspend fun batch(lease: ScopeLease, id: String, networkOnly: Boolean = false): ProductionBatch? =
        batches.batch(lease, id).also { if (networkOnly) require(it.source == DataSource.NETWORK) }.value
    suspend fun batches(lease: ScopeLease, offset: Int): BatchPage =
        batches.batches(lease, BatchRequest.active().copy(offset = offset)).value
}

class HeatRecordActions(private val reads: HeatRecordReads, private val queue: SqliteCommandQueue,
    private val check: (ScopeLease) -> Unit, private val onSaved: (ScopeLease, QueuedCommand) -> Unit = { _, _ -> }) {
    private val mutex = Mutex()
    suspend fun load(lease: ScopeLease, pigId: String, operationId: String? = null): HeatRecordResult? = withContext(Dispatchers.IO) {
        check(lease)
        queue.list(lease.scope).lastOrNull { it.input is RecordHeatInput && it.input.pigId == pigId &&
            if (operationId != null) it.record.operationId == operationId else it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) }
            ?.let { HeatRecordResult(it.record.operationId, it.record.status, it.input as RecordHeatInput) }
    }
    suspend fun save(lease: ScopeLease, shown: HeatRecordContext, draft: HeatRecordDraft): HeatRecordResult = withContext(Dispatchers.IO) {
        mutex.withLock {
            check(lease)
            val pig = shown.pig
            require(pig.farmId == lease.scope.farmId && canRecordHeat(pig))
            val rows = queue.list(lease.scope)
            val pending = rows.filter { it.input is RecordHeatInput && it.input.pigId == pig.id && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) }
            require(pending.isEmpty()) { "Review the existing heat record first" }
            val at = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US)
                .apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }.format(java.util.Date())
            val target = when (draft.mode) {
                HeatRecordMode.RECORD_ONLY -> null
                HeatRecordMode.JOIN_BATCH -> requireNotNull(draft.batchId)
                HeatRecordMode.RETURN_TO_DEFAULT -> "${requireNotNull(shown.productionBatch).lineId}-default"
            }
            val input = RecordHeatInput(pig.id, at, draft.mode, pig.currentBatchId, target, pig.role,
                requireNotNull(heatProductionStatus(pig)), pig.lastEstrusAt, pig.locationCode)
            require(heatRecordPreconditions(input, shown))
            val current = reads.context(lease, pig.id)
            require(heatRecordPreconditions(input, current))
            target?.let { id ->
                val batch = requireNotNull(reads.batch(lease, id))
                require(batch.farmId == lease.scope.farmId)
                require(if (draft.mode == HeatRecordMode.JOIN_BATCH) heatJoinCandidate(batch)
                    else batch.isDefaultBatch && batch.lineId == current.productionBatch?.lineId)
            }
            check(lease)
            val dependencies = rows.filter { pig.id in it.input.targetPigIds && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) }
                .map { it.record.id }.toSet()
            val saved = queue.enqueue(lease.scope, UUID.randomUUID().toString(), input, dependencies, System.currentTimeMillis())
            runCatching { onSaved(lease, saved) }
            HeatRecordResult(saved.record.operationId, saved.record.status, input)
        }
    }
    suspend fun cancel(lease: ScopeLease, pigId: String, operationId: String) = withContext(Dispatchers.IO) {
        mutex.withLock { check(lease); queue.cancelHeatRecord(lease.scope, operationId, pigId, System.currentTimeMillis()) }
    }
}

data class HeatRecordCallbacks(
    val context: suspend (String) -> HeatRecordContext,
    val batches: suspend (Int) -> BatchPage,
    val save: suspend (HeatRecordContext, HeatRecordDraft) -> HeatRecordResult,
    val load: suspend (String, String?) -> HeatRecordResult?,
    val cancel: suspend (String, String) -> Unit)
