package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class EstrusQuickResult(val operationId: String, val status: CommandStatus)
data class EstrusQuickState(val draft: EstrusQuickDraft?, val confirmed: Boolean, val result: EstrusQuickResult?)
data class EstrusQuickDraft(val status: EstrusStatus, val confirm: Boolean = false) {
    val valid get() = !confirm || status == EstrusStatus.IN_ESTRUS
    fun check(taskId: String, pigId: String, at: String): CheckEstrusInput {
        require(!confirm)
        return CheckEstrusInput(taskId, pigId, status, at)
    }
}

/** Task observations and confirmed heat are separate; ad-hoc RecordEstrusBatch is a different operation. */
class EstrusQuickActions(private val reads: ProductionTaskReads<EstrusTask>, private val queue: SqliteCommandQueue,
    private val gate: ScopeGate, private val onSaved: (ScopeLease, QueuedCommand) -> Unit = { _, _ -> }) {
    private val mutex = Mutex()
    suspend fun state(lease: ScopeLease, taskId: String, pigId: String): EstrusQuickState = withContext(Dispatchers.IO) {
        gate.check(lease)
        val rows = queue.list(lease.scope).filter { it.input.taskId == taskId && pigId in it.input.targetPigIds &&
            it.input.operationName in EstrusQuickSync.operations && it.record.status != CommandStatus.CANCELLED }
        val latest = rows.filter { it.input is CheckEstrusInput }.maxWithOrNull(compareBy<QueuedCommand> { it.record.createdAtMillis }.thenBy { it.record.id })
        val submit = rows.lastOrNull { it.input is SubmitEstrusInput }
        val problem = rows.firstOrNull { it.record.status in reviewStatuses }
        val snapshot = try { reads.task(lease, taskId, cacheOnly = true).value }
            catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled } catch (_: Exception) { null }
        val pig = snapshot?.pigs?.singleOrNull { it.id == pigId }
        val input = latest?.input as? CheckEstrusInput
        EstrusQuickState((input?.status ?: pig?.checkStatus)?.let { EstrusQuickDraft(it) },
            submit != null || pig?.isInEstrus == true,
            (problem ?: submit ?: latest)?.let { EstrusQuickResult(it.record.operationId, it.record.status) })
    }
    suspend fun result(lease: ScopeLease, id: String): EstrusQuickResult = withContext(Dispatchers.IO) {
        gate.check(lease)
        queue.list(lease.scope).single { it.record.operationId == id }.let { EstrusQuickResult(id, it.record.status) }
    }
    suspend fun cancel(lease: ScopeLease, taskId: String, pigId: String, id: String) = withContext(Dispatchers.IO) {
        mutex.withLock { gate.check(lease); queue.cancelEstrusBranch(lease.scope, id, taskId, pigId, System.currentTimeMillis()) }
    }
    suspend fun save(lease: ScopeLease, pig: PigProfile, task: TaskMetadata, draft: EstrusQuickDraft): String = withContext(Dispatchers.IO) {
        mutex.withLock {
            gate.check(lease)
            require(draft.valid && task.kind == ProductionTaskKind.ESTRUS && task.farmId == lease.scope.farmId)
            require(pig.farmId == task.farmId && pig.lifecycle == "ACTIVE" && pig.currentBatchId == task.batch.id)
            val snapshot = reads.task(lease, task.id).value ?: error("Missing task")
            gate.check(lease)
            require(snapshot.status in setOf("RUNNING", "SCHEDULED") && snapshot.batchId == task.batch.id)
            val target = snapshot.pigs.single { it.id == pig.id }
            require(!target.disabled && target.isInEstrus != true && target.location?.unitId == pig.location?.unitId &&
                target.location?.locationCode == pig.locationCode)
            val rows = queue.list(lease.scope).filter { it.input.taskId == task.id && pig.id in it.input.targetPigIds &&
                it.input.operationName in EstrusQuickSync.operations && it.record.status != CommandStatus.CANCELLED }
            require(rows.none { it.record.status in reviewStatuses })
            val submit = rows.lastOrNull { it.input is SubmitEstrusInput }
            if (submit != null) { require(draft.confirm); return@withLock submit.record.operationId }
            val latest = rows.filter { it.input is CheckEstrusInput }.maxWithOrNull(compareBy<QueuedCommand> { it.record.createdAtMillis }.thenBy { it.record.id })
            val check = latest?.input as? CheckEstrusInput
            val now = System.currentTimeMillis()
            val at = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US)
                .apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }.format(java.util.Date(now))
            val input: CommandInput
            val dependencies: Set<String>
            if (draft.confirm) {
                if (check?.status != EstrusStatus.IN_ESTRUS || check.checkAt == null) {
                    val commands = queue.enqueueConfirmedEstrus(lease.scope,
                        CheckEstrusInput(task.id, pig.id, EstrusStatus.IN_ESTRUS,
                            if (latest == null && target.checkStatus == EstrusStatus.IN_ESTRUS) target.checkAt ?: at else at),
                        SubmitEstrusInput(task.id, listOf(pig.id), at, autoEstrus = false),
                        rows.filter { it.record.status != CommandStatus.SYNCED }.map { it.record.id }.toSet(), now)
                    commands.forEach { runCatching { onSaved(lease, it) } }
                    return@withLock commands.last().record.operationId
                }
                dependencies = setOf(requireNotNull(latest).record.id)
                input = SubmitEstrusInput(task.id, listOf(pig.id), at, autoEstrus = false)
            } else {
                if (latest?.record?.status == CommandStatus.QUEUED && check?.status == draft.status) return@withLock latest.record.operationId
                input = draft.check(task.id, pig.id, at)
                // A corrected observation must follow any earlier observations, even if the clock moved backwards.
                dependencies = rows.filter { it.record.status != CommandStatus.SYNCED }.map { it.record.id }.toSet()
            }
            val saved = queue.enqueue(lease.scope, UUID.randomUUID().toString(), input, dependencies, now)
            runCatching { onSaved(lease, saved) }
            saved.record.operationId
        }
    }
    private companion object {
        val reviewStatuses = setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN, CommandStatus.FAILED, CommandStatus.CONFLICTED)
    }
}
