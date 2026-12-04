package com.sentri.nativeapp.home

import com.sentri.nativeapp.graphql.NativeCompleteProductionTaskMutation
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

internal val heatEndStatuses = setOf("RUNNING", "SCHEDULED")
internal data class HeatEndResult(val operationId: String, val status: CommandStatus, val removedCount: Int?)
internal data class HeatEndReview(val metadata: TaskMetadata, val task: EstrusTask, val pending: Int,
    val previous: HeatEndResult? = null) {
    val members get() = task.pigs.filterNot { it.disabled }.map { it.id }.toSet()
    val remaining get() = task.pigs.filter { !it.disabled && it.isInEstrus != true }.map { it.id }.toSet()
    val ready get() = metadata.status.name in heatEndStatuses && task.status in heatEndStatuses && pending == 0
}
internal fun heatEndBlocking(rows: List<QueuedCommand>, task: String, pigs: Set<String>, excluding: String? = null) =
    rows.count { it.record.operationId != excluding && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
        (it.input.taskId == task || it.input.targetPigIds.any(pigs::contains)) }

fun interface HeatEndGateway { suspend fun send(input: CompleteTaskInput, operationId: String): CommandOutcome }
class GraphqlHeatEndGateway(private val executor: GraphqlExecutor) : HeatEndGateway {
    override suspend fun send(input: CompleteTaskInput, operationId: String): CommandOutcome = when (
        executor.mutation(NativeCompleteProductionTaskMutation(input.graphql()), operationId).production.complete_task.status.rawValue) {
        "SUCCESS" -> CommandOutcome.Success("accepted")
        "FAILURE" -> CommandOutcome.Rejected("BACKEND_REFUSED")
        else -> CommandOutcome.Uncertain
    }
}

/** Completion is an explicit online act. Reopening/reconnecting may only read back an old attempt. */
class HeatTaskCompletion(private val catalog: suspend (ScopeLease, String) -> CachedResult<TaskMetadata?>,
    private val detail: suspend (ScopeLease, String) -> CachedResult<EstrusTask?>,
    private val queue: SqliteCommandQueue, private val gateway: HeatEndGateway,
    private val check: (ScopeLease) -> Unit, private val context: (ScopeLease) -> QueueContext?,
    private val now: () -> Long = System::currentTimeMillis) {
    private val mutex = Mutex()
    private val recovered = mutableSetOf<ScopeLease>()
    private fun ending(row: QueuedCommand) = (row.input as? CompleteTaskInput)?.kind == ProductionTaskKind.ESTRUS
    private suspend fun network(lease: ScopeLease, id: String): Pair<TaskMetadata, EstrusTask> {
        check(lease)
        require(context(lease)?.let { it.authenticated && it.goodNetwork && it.scope == lease.scope } == true)
        val metadata = catalog(lease, id); val task = detail(lease, id)
        check(lease)
        require(metadata.source == DataSource.NETWORK && task.source == DataSource.NETWORK)
        val m = requireNotNull(metadata.value); val t = requireNotNull(task.value)
        require(m.id == id && t.id == id && m.farmId == lease.scope.farmId && t.farmId == m.farmId &&
            m.kind == ProductionTaskKind.ESTRUS && m.batch.id == t.batchId && m.status.name == t.status)
        require(m.pigs.map { it.id to it.disabled }.toSet() == t.pigs.map { it.id to it.disabled }.toSet())
        return m to t
    }
    private fun record(row: QueuedCommand): HeatEndResult = HeatEndResult(row.record.operationId, row.record.status,
        (row.input as CompleteTaskInput).unconfirmedPigIds?.size)
    private fun matches(input: CompleteTaskInput, m: TaskMetadata): Boolean = m.status == ProductionTaskStatus.COMPLETED &&
        m.id == input.taskId && m.batch.id == input.batchId && m.kind == ProductionTaskKind.ESTRUS &&
        m.endedAt != null && input.endedAt != null && TimestampInstant.seconds(m.endedAt).compareTo(TimestampInstant.seconds(input.endedAt)) == 0
    private suspend fun reconcile(lease: ScopeLease, id: String) {
        if (recovered.add(lease)) queue.recoverHeatCompletions(lease.scope, now())
        queue.list(lease.scope).filter { ending(it) && it.input.taskId == id && it.record.status == CommandStatus.UNCERTAIN }.forEach { row ->
            val fresh = catalog(lease, id); check(lease)
            if (fresh.source == DataSource.NETWORK && fresh.value?.let { matches(row.input as CompleteTaskInput, it) } == true)
                queue.finish(row, CommandOutcome.Success("read-confirmed"), now())
        }
        // Never send an old queued ending on reconnect. A new review must get a new confirmation.
        queue.list(lease.scope).filter { ending(it) && it.input.taskId == id &&
            (it.record.status in setOf(CommandStatus.QUEUED, CommandStatus.FAILED, CommandStatus.CONFLICTED)) }.forEach {
            runCatching { queue.cancelUnsentHeatCompletion(lease.scope, id, it.record.operationId, now()) }
        }
    }
    internal suspend fun review(lease: ScopeLease, id: String): HeatEndReview = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease); reconcile(lease, id)
        val (m, t) = network(lease, id)
        val rows = queue.list(lease.scope)
        val previous = rows.lastOrNull { ending(it) && it.input.taskId == id && it.record.status != CommandStatus.CANCELLED }?.let(::record)
        HeatEndReview(m, t, heatEndBlocking(rows, id, t.pigs.filterNot { it.disabled }.map { it.id }.toSet()), previous)
    } }
    internal suspend fun finish(lease: ScopeLease, approved: HeatEndReview): HeatEndResult = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease); require(approved.ready)
        val id = approved.task.id
        val (m, t) = network(lease, id)
        require(m.status.name in heatEndStatuses && t == approved.task && m.batch.id == approved.metadata.batch.id)
        require(heatEndBlocking(queue.list(lease.scope), id, t.pigs.filterNot { it.disabled }.map { it.id }.toSet()) == 0)
        val millis = now()
        val at = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US)
            .apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }.format(java.util.Date(millis))
        val input = CompleteTaskInput(id, m.batch.id, ProductionTaskKind.ESTRUS, at, approved.members, approved.remaining)
        val saved = queue.enqueue(lease.scope, UUID.randomUUID().toString(), input, emptySet(), millis)
        val expectedContext = context(lease)
        val dispatcher = CommandDispatcher(queue, object : CommandTransport {
            override suspend fun send(command: QueuedCommand): CommandOutcome {
                val fresh = try { network(lease, id) }
                    catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { return CommandOutcome.Rejected("ENDING_NOT_SENT") }
                if (fresh.first.status.name !in heatEndStatuses || fresh.second != approved.task ||
                    heatEndBlocking(queue.list(lease.scope), id, t.pigs.filterNot { it.disabled }.map { it.id }.toSet(), saved.record.operationId) != 0)
                    return CommandOutcome.Rejected("TASK_CHANGED", true)
                if (context(lease) != expectedContext) return CommandOutcome.Rejected("ENDING_NOT_SENT")
                val response = gateway.send(input, command.record.operationId)
                if (response !is CommandOutcome.Success) return response
                val after = catalog(lease, id); check(lease)
                return if (after.source == DataSource.NETWORK && after.value?.let { matches(input, it) } == true)
                    CommandOutcome.Success("read-confirmed") else CommandOutcome.Uncertain
            }
        }, { context(lease) }, claim = { c, time -> queue.claimSpecificOperation(c, time, input.operationName, saved.record.operationId) }, now = now)
        dispatcher.drainOne()
        var result = queue.list(lease.scope).single { it.record.operationId == saved.record.operationId }
        if (result.record.status == CommandStatus.QUEUED) {
            queue.cancelUnsentHeatCompletion(lease.scope, id, result.record.operationId, now())
            result = queue.list(lease.scope).single { it.record.operationId == saved.record.operationId }
        }
        record(result)
    } }
}
