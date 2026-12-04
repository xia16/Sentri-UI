package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeRecordEstrusBatchMutation
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

fun interface HeatRecordGateway { suspend fun send(command: QueuedCommand): CommandOutcome }
class GraphqlHeatRecordGateway(private val executor: GraphqlExecutor) : HeatRecordGateway {
    override suspend fun send(command: QueuedCommand): CommandOutcome {
        val input = command.input as RecordHeatInput
        val response = executor.mutation(NativeRecordEstrusBatchMutation(input.graphql()), command.record.operationId)
            .production.record_estrus_batch
        return when (response.status.rawValue) {
            "SUCCESS" -> CommandOutcome.Success("accepted")
            "FAILURE" -> CommandOutcome.Rejected("BACKEND_REFUSED")
            else -> CommandOutcome.Uncertain
        }
    }
}

/** A successful write must be read back with its occurrence time and actual batch, including record-only. */
class HeatRecordSync(private val queue: SqliteCommandQueue, private val gateway: HeatRecordGateway,
    private val read: suspend (ScopeLease, String) -> HeatRecordContext,
    private val batch: suspend (ScopeLease, String) -> ProductionBatch?,
    private val check: (ScopeLease) -> Unit, private val context: (ScopeLease) -> QueueContext?,
    private val now: () -> Long = System::currentTimeMillis) {
    private val mutex = Mutex()
    private val recovered = mutableSetOf<ScopeLease>()
    suspend fun sync(lease: ScopeLease) = withContext(Dispatchers.IO) { mutex.withLock {
        val ctx = context(lease) ?: return@withLock
        if (recovered.add(lease)) queue.recoverInterruptedOperations(lease.scope, now(), operations)
        if (!ctx.authenticated || !ctx.goodNetwork) return@withLock
        fun receipt(command: QueuedCommand) = CommandOutcome.Success(JSONObject().put("operationId", command.record.operationId)
            .put("operation", command.input.operationName).put("readConfirmed", true).toString())
        queue.list(lease.scope).filter { it.input is RecordHeatInput && it.record.status == CommandStatus.UNCERTAIN }.forEach { command ->
            try {
                val facts = read(lease, (command.input as RecordHeatInput).pigId); check(lease)
                if (heatRecordReflected(command.input, facts.pig)) queue.finish(command, receipt(command), now())
            } catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { /* Keep original intent. */ }
        }
        val dispatcher = CommandDispatcher(queue, object : CommandTransport {
            override suspend fun send(command: QueuedCommand): CommandOutcome {
                val input = command.input as RecordHeatInput
                val facts = try { read(lease, input.pigId).also { check(lease) } }
                    catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { return CommandOutcome.NotSent("READ_UNAVAILABLE") }
                if (heatRecordReflected(input, facts.pig)) return receipt(command)
                if (facts.pig.farmId != lease.scope.farmId || !heatRecordPreconditions(input, facts))
                    return CommandOutcome.Rejected("PIG_OR_BATCH_CHANGED", true)
                input.targetBatchId?.let { id ->
                    val target = try { batch(lease, id).also { check(lease) } }
                        catch (cancelled: CancellationException) { throw cancelled }
                        catch (_: Exception) { return CommandOutcome.NotSent("BATCH_READ_UNAVAILABLE") }
                    if (target == null || target.farmId != lease.scope.farmId ||
                        if (input.mode == HeatRecordMode.JOIN_BATCH) !heatJoinCandidate(target)
                        else !target.isDefaultBatch || target.lineId != facts.productionBatch?.lineId)
                        return CommandOutcome.Rejected("DESTINATION_CHANGED", true)
                }
                if (context(lease) != ctx) return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent = gateway.send(command)
                if (sent !is CommandOutcome.Success) return sent
                val after = read(lease, input.pigId); check(lease)
                return if (heatRecordReflected(input, after.pig)) receipt(command) else CommandOutcome.Uncertain
            }
        }, { context(lease) }, claim = { c, t -> queue.claimOperations(c, t, operations) }, now = now)
        while (dispatcher.drainOne()) check(lease)
    } }
    companion object { val operations = setOf("RecordEstrusBatch") }
}
