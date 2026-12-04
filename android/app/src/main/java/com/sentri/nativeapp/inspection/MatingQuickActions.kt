package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class MatingQuickResult(val operationId: String, val status: CommandStatus, val input: RecordMatingInput)
class MatingQuickReads(private val tasks: ProductionTaskReads<MatingTask>, private val catalog: TaskCatalogReads, private val pigs: PigProfileReads) {
    suspend fun context(lease: ScopeLease, taskId: String, pigId: String, networkOnly: Boolean = false): MatingQuickContext {
        val task = tasks.task(lease, taskId)
        val metadata = catalog.metadata(lease, taskId)
        val pig = pigs.detail(lease, pigId)
        if (networkOnly) require(listOf(task.source, metadata.source, pig.source).all { it == DataSource.NETWORK })
        return MatingQuickContext(requireNotNull(metadata.value), requireNotNull(task.value), requireNotNull(pig.value), listOf(task.source,metadata.source,pig.source).any{it==DataSource.CACHE})
    }
    suspend fun boar(lease: ScopeLease, id: String, networkOnly: Boolean = false): PigProfile? =
        pigs.detail(lease, id).also { if (networkOnly) require(it.source == DataSource.NETWORK) }.value
    suspend fun boars(lease: ScopeLease, offset: Int): PigProfilePage = pigs.page(lease,
        PigProfileRequest(PigFilter(pageSize = 50), roles = setOf(PigRole.PRODUCTION_BOAR, PigRole.BREEDER_BOAR),
            lifecycles = setOf(PigLifecycle.ACTIVE), offset = offset)).value
}
class MatingQuickActions(private val reads: MatingQuickReads, private val queue: SqliteCommandQueue,
    private val check: (ScopeLease) -> Unit, private val onSaved: (ScopeLease, QueuedCommand) -> Unit = { _, _ -> }) {
    private val mutex = Mutex()
    suspend fun records(lease: ScopeLease, taskId: String, pigId: String): List<MatingQuickResult> = withContext(Dispatchers.IO) {
        check(lease)
        queue.list(lease.scope).filter { it.input is RecordMatingInput && it.input.taskId == taskId && it.input.pigId == pigId && it.record.status != CommandStatus.CANCELLED }
            .map { MatingQuickResult(it.record.operationId, it.record.status, it.input as RecordMatingInput) }
    }
    suspend fun cancel(lease: ScopeLease, taskId: String, pigId: String, id: String) = withContext(Dispatchers.IO) {
        mutex.withLock { check(lease); queue.cancelMatingBranch(lease.scope, id, taskId, pigId, System.currentTimeMillis()) }
    }
    suspend fun save(lease: ScopeLease, shown: MatingQuickContext, draft: MatingQuickDraft): MatingQuickResult = withContext(Dispatchers.IO) {
        mutex.withLock {
            check(lease)
            require(shown.metadata.farmId == lease.scope.farmId && shown.eligible)
            val all = queue.list(lease.scope)
            val previous = all.filter { it.input is RecordMatingInput && it.input.taskId == shown.task.id && it.input.pigId == shown.pig.id && it.record.status != CommandStatus.CANCELLED }
            require(previous.none { it.record.status in setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN, CommandStatus.FAILED, CommandStatus.CONFLICTED) })
            val pending = previous.filter { it.record.status == CommandStatus.QUEUED }
            val fresh = reads.context(lease, shown.task.id, shown.pig.id)
            check(lease)
            require(fresh.eligible && fresh.pig.role == shown.pig.role && fresh.pig.locationCode == shown.pig.locationCode &&
                matingObservation(requireNotNull(fresh.row)) == matingObservation(requireNotNull(shown.row)))
            val count = (fresh.row?.summary?.count ?: fresh.row?.records?.size ?: 0) + pending.size
            require(fresh.targetCount == null || count < requireNotNull(fresh.targetCount) || draft.extra)
            require(fresh.row?.summary?.estrusAt != null || pending.any { (it.input as RecordMatingInput).confirmHeat } || draft.confirmHeat)
            if (draft.source.type == MatingSourceType.BOAR) {
                require(reads.boar(lease, draft.source.id)?.let { it.farmId == lease.scope.farmId && matingBoarEligible(it) } == true)
            } else require(fresh.plannedSources.any { it.key == draft.source.key })
            check(lease)
            val now = System.currentTimeMillis()
            val at = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US)
                .apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }.format(java.util.Date(now))
            val parent = pending.lastOrNull()
            val input = RecordMatingInput(fresh.task.id, fresh.pig.id, fresh.task.batchId, fresh.pig.role, fresh.pig.locationCode,
                fresh.pig.location?.unitId, draft.source.type, draft.source.id, at, matingObservation(requireNotNull(fresh.row)),
                parent?.record?.operationId, draft.confirmHeat)
            val dependencies = all.filter { fresh.pig.id in it.input.targetPigIds && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) }.map { it.record.id }.toSet()
            val queueTime = maxOf(now, (previous.maxOfOrNull { it.record.createdAtMillis } ?: now - 1) + 1)
            val command = queue.enqueue(lease.scope, UUID.randomUUID().toString(), input, dependencies, queueTime)
            runCatching { onSaved(lease, command) }
            MatingQuickResult(command.record.operationId, command.record.status, input)
        }
    }
}
data class MatingQuickCallbacks(val context: suspend (String, String) -> MatingQuickContext,
    val boars: suspend (Int) -> PigProfilePage, val findBoar:suspend(String)->PigProfile?, val save: suspend (MatingQuickContext, MatingQuickDraft) -> MatingQuickResult,
    val records: suspend (String, String) -> List<MatingQuickResult>, val cancel: suspend (String, String, String) -> Unit)
