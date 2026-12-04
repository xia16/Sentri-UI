package com.sentri.nativeapp.inspection

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.*
import com.sentri.nativeapp.graphql.type.*
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

fun interface MatingQuickGateway { suspend fun send(command: QueuedCommand): CommandOutcome }
class GraphqlMatingQuickGateway(private val executor: GraphqlExecutor) : MatingQuickGateway {
    override suspend fun send(command: QueuedCommand): CommandOutcome {
        val input = command.input as RecordMatingInput
        val status = when (input.sourceType) {
            MatingSourceType.BOAR -> executor.mutation(NativeMateWithBoarMutation(ProductionMateWithBoarCommandStrawberryInput(
                task_id = input.taskId, mating_pig_id = input.pigId, boar_id = input.sourceId, auto_check_estrus = Optional.Present(input.confirmHeat))), command.record.operationId).production.mate_with_boar.status.rawValue
            MatingSourceType.SEMEN -> executor.mutation(NativeMateWithSemenMutation(ProductionMateWithSemenCommandStrawberryInput(
                task_id = input.taskId, mating_pig_id = input.pigId, semen_id = input.sourceId, auto_check_estrus = Optional.Present(input.confirmHeat))), command.record.operationId).production.mate_with_semen.status.rawValue
        }
        return when (status) { "SUCCESS" -> CommandOutcome.Success("accepted"); "FAILURE" -> CommandOutcome.Rejected("BACKEND_REFUSED"); else -> CommandOutcome.Uncertain }
    }
}
class MatingQuickSync(private val queue: SqliteCommandQueue, private val gateway: MatingQuickGateway,
    private val read: suspend (ScopeLease, String, String) -> MatingQuickContext,
    private val boar: suspend (ScopeLease, String) -> PigProfile?, private val check: (ScopeLease) -> Unit,
    private val context: (ScopeLease) -> QueueContext?, private val now: () -> Long = System::currentTimeMillis) {
    private val mutex = Mutex()
    private val recovered = mutableSetOf<ScopeLease>()
    private fun acceptance(command: QueuedCommand): MatingQuickReceipt? = command.receipt?.let { encoded ->
        runCatching { MatingQuickReceipt.decode(encoded).also { require(it.operationId == command.record.operationId) } }.getOrNull()
    }
    private fun confirmed(command: QueuedCommand, receipt: MatingQuickReceipt, facts: MatingQuickContext): CommandOutcome.Success? {
        val input = command.input as RecordMatingInput
        val row = facts.row ?: return null
        val match = matingReadback(input, receipt.before, row) ?: return null
        return CommandOutcome.Success(receipt.copy(after = matingObservation(row), serverAt = match.at).encode())
    }
    suspend fun sync(lease: ScopeLease) = withContext(Dispatchers.IO) { mutex.withLock {
        val ctx = context(lease) ?: return@withLock
        if (recovered.add(lease)) queue.recoverInterruptedOperations(lease.scope, now(), operations)
        if (!ctx.authenticated || !ctx.goodNetwork) return@withLock
        queue.list(lease.scope).filter { it.input is RecordMatingInput && it.record.status == CommandStatus.UNCERTAIN }.forEach { command ->
            // Without a known SUCCESS response there is no timestamp or server operation ID to attribute a row safely.
            val accepted = acceptance(command) ?: return@forEach
            val input = command.input as RecordMatingInput
            try {
                val facts = read(lease, input.taskId, input.pigId); check(lease)
                confirmed(command, accepted, facts)?.let { queue.finish(command, it, now()) }
            } catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { /* Preserve accepted intent. */ }
        }
        val dispatcher = CommandDispatcher(queue, object : CommandTransport {
            override suspend fun send(command: QueuedCommand): CommandOutcome {
                val input = command.input as RecordMatingInput
                val facts = try { read(lease, input.taskId, input.pigId).also { check(lease) } }
                    catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { return CommandOutcome.NotSent("READ_UNAVAILABLE") }
                if (!facts.eligible || facts.pig.farmId != lease.scope.farmId || facts.task.batchId != input.batchId ||
                    facts.pig.role != input.expectedRole || facts.pig.locationCode != input.locationCode || facts.pig.location?.unitId != input.unitId)
                    return CommandOutcome.Rejected("PIG_OR_TASK_CHANGED", true)
                val before = if (input.previousOperation == null) input.baseline else {
                    val parent = queue.list(lease.scope).singleOrNull { it.record.operationId == input.previousOperation && it.record.id in command.record.dependsOn }
                    val previousInput = parent?.input as? RecordMatingInput
                    if (parent?.record?.status != CommandStatus.SYNCED || previousInput?.taskId != input.taskId || previousInput.pigId != input.pigId)
                        return CommandOutcome.Rejected("PREVIOUS_MATING_UNCONFIRMED", true)
                    acceptance(parent)?.after ?: return CommandOutcome.Rejected("PREVIOUS_RECEIPT_MISSING", true)
                }
                if (matingObservation(requireNotNull(facts.row)) != before) return CommandOutcome.Rejected("MATING_HISTORY_CHANGED", true)
                if (facts.row?.summary?.estrusAt == null && !input.confirmHeat) return CommandOutcome.Rejected("HEAT_NOT_CONFIRMED", true)
                if (input.sourceType == MatingSourceType.SEMEN) {
                    if (facts.plannedSources.none { it.type == input.sourceType && it.id == input.sourceId }) return CommandOutcome.Rejected("SEMEN_PLAN_CHANGED", true)
                } else {
                    val selected = try { boar(lease, input.sourceId).also { check(lease) } }
                        catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { return CommandOutcome.NotSent("BOAR_READ_UNAVAILABLE") }
                    if (selected?.let { it.farmId == lease.scope.farmId && matingBoarEligible(it) } != true) return CommandOutcome.Rejected("BOAR_CHANGED", true)
                }
                if (context(lease) != ctx) return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent = gateway.send(command)
                if (sent !is CommandOutcome.Success) return sent
                val accepted = MatingQuickReceipt(command.record.operationId, before)
                queue.recordMatingAcceptance(command, accepted.encode(), now())
                val after = read(lease, input.taskId, input.pigId); check(lease)
                return confirmed(command, accepted, after) ?: CommandOutcome.Uncertain
            }
        }, { context(lease) }, claim = { c, t -> queue.claimOperations(c, t, operations) }, now = now)
        while (dispatcher.drainOne()) check(lease)
    } }
    companion object { val operations = setOf("RecordMating") }
}
