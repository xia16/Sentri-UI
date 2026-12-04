package com.sentri.nativeapp.home

import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*

internal data class HeatLocalRecord(val status: EstrusStatus?, val confirmed: Boolean,
    val queueStatus: CommandStatus, val operationId: String)

/** Reuses the inspection command chain; the room never calls a mutation directly. */
class HeatTaskWorkflow(private val profiles: PigProfileReads, private val actions: EstrusQuickActions,
    private val sync: EstrusQuickSync, private val queue: SqliteCommandQueue, private val gate: ScopeGate) {
    internal suspend fun local(lease: ScopeLease, taskId: String): Map<String, HeatLocalRecord> = withContext(Dispatchers.IO) {
        gate.check(lease)
        heatTaskLocalRecords(queue.list(lease.scope), taskId)
    }

    suspend fun load(lease: ScopeLease, taskId: String, pigId: String) = actions.state(lease, taskId, pigId)
    suspend fun cancel(lease: ScopeLease, taskId: String, pigId: String, operationId: String) = actions.cancel(lease, taskId, pigId, operationId)
    suspend fun save(lease: ScopeLease, task: TaskMetadata, pigId: String, draft: EstrusQuickDraft): EstrusQuickResult {
        val profile = try { profiles.detail(lease, pigId, cacheOnly = true).value }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { profiles.detail(lease, pigId).value }
        val id = actions.save(lease, requireNotNull(profile), task, draft)
        try { sync.sync(lease) } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { /* The original command remains durable; no replay here. */ }
        val problem = actions.state(lease, task.id, pigId).result
        return problem?.takeIf { it.status in setOf(CommandStatus.FAILED, CommandStatus.CONFLICTED, CommandStatus.UNCERTAIN, CommandStatus.IN_FLIGHT) }
            ?: actions.result(lease, id)
    }
}

/** The two commands may have the same timestamp; UUID ordering must not erase confirmation intent. */
internal fun heatTaskLocalRecords(rows: List<QueuedCommand>, taskId: String): Map<String, HeatLocalRecord> {
    val active = rows.filter { it.input.taskId == taskId && it.input.operationName in EstrusQuickSync.operations &&
        it.record.status !in setOf(CommandStatus.CANCELLED, CommandStatus.SYNCED) }
    return active.flatMap { row -> row.input.targetPigIds.map { it to row } }.groupBy({ it.first }, { it.second }).mapValues { (_, records) ->
        val observation = records.filter { it.input is CheckEstrusInput }.maxWithOrNull(compareBy<QueuedCommand> { it.record.createdAtMillis }.thenBy { it.record.id })
        val confirmation = records.firstOrNull { it.input is SubmitEstrusInput }
        val problem = records.firstOrNull { it.record.status in setOf(CommandStatus.FAILED, CommandStatus.CONFLICTED, CommandStatus.UNCERTAIN) }
        val representative = problem ?: confirmation ?: requireNotNull(observation)
        HeatLocalRecord((observation?.input as? CheckEstrusInput)?.status ?: if (confirmation != null) EstrusStatus.IN_ESTRUS else null,
            confirmation != null, representative.record.status, representative.record.operationId)
    }
}
