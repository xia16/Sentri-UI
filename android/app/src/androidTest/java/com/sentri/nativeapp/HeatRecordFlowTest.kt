package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*
import java.util.UUID

class HeatRecordFlowTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val lease = PigProfileFixture.lease
    private val at = "2026-10-31T03:00:00Z"
    private val previous = "2026-10-01T03:00:00Z"
    private val pig get() = PigProfileFixture.pig.copy(role = "PRODUCTION_SOW", sex = "FEMALE", lastEstrusAt = previous,
        breederProductionStatus = "NOT_IN_ESTRUS", productionStatus = "NOT_IN_ESTRUS", currentBatchId = null, batch = null)
    private fun batch(id: String = "target", taskStatus: ProductionTaskStatus = ProductionTaskStatus.RUNNING) =
        ProductionBatch(id, lease.scope.farmId, "SN-$id", ProductionBatchStatus.STARTED, "line", null,
            listOf(BatchTaskReference("mating-$id", ProductionTaskKind.MATING, taskStatus, null)))
    private fun facts(mode: HeatRecordMode): HeatRecordContext = when (mode) {
        HeatRecordMode.RECORD_ONLY -> HeatRecordContext(pig, null)
        HeatRecordMode.JOIN_BATCH -> HeatRecordContext(pig.copy(currentBatchId = "line-default"), batch("line-default"))
        HeatRecordMode.RETURN_TO_DEFAULT -> HeatRecordContext(pig.copy(currentBatchId = "origin", breederProductionStatus = "MATED"), batch("origin"))
    }
    private fun input(mode: HeatRecordMode, facts: HeatRecordContext = facts(mode)) = RecordHeatInput(facts.pig.id, at, mode,
        facts.pig.currentBatchId, when (mode) { HeatRecordMode.RECORD_ONLY -> null; HeatRecordMode.JOIN_BATCH -> "target"; else -> "line-default" },
        facts.pig.role, requireNotNull(heatProductionStatus(facts.pig)), facts.pig.lastEstrusAt, facts.pig.locationCode)
    private fun callbacks(facts: HeatRecordContext, saved: MutableList<HeatRecordDraft>) = HeatRecordCallbacks(
        context = { facts }, batches = { BatchPage(BatchRequest.active(), listOf(batch(), batch("finished", ProductionTaskStatus.COMPLETED), batch("line-default")), false) },
        save = { _, draft -> saved += draft; HeatRecordResult("saved", CommandStatus.QUEUED, input(draft.mode, facts)) },
        load = { _, _ -> null }, cancel = { _, _ -> })

    @Test fun recordOnlyExplicitlyDisablesTransferAndQueueCodecKeepsExpectedFacts() {
        HeatRecordMode.entries.forEach { mode ->
            val command = input(mode)
            assertEquals(command, CommandPayloadCodec.decode(CommandPayloadCodec.VERSION, CommandPayloadCodec.encode(command)))
            val row = requireNotNull(command.graphql().records.getOrNull()).single()
            assertEquals(Optional.Present(mode == HeatRecordMode.RETURN_TO_DEFAULT), row.transfer_to_default_batch)
            assertEquals(Optional.Present(if (mode == HeatRecordMode.JOIN_BATCH) "target" else null), row.next_batch_id)
        }
    }
    @Test fun unsupportedLegacyBranchesAreNotMistakenForSupportedTransfers() {
        val ordinary = facts(HeatRecordMode.RETURN_TO_DEFAULT)
        val finished = ordinary.copy(batch = batch("origin", ProductionTaskStatus.COMPLETED))
        assertTrue(finished.offersJoin); assertFalse(finished.supportsJoin)
        assertFalse(heatRecordPreconditions(input(HeatRecordMode.JOIN_BATCH, finished), finished))
        val alreadyInHeat = ordinary.copy(pig = ordinary.pig.copy(breederProductionStatus = "IN_ESTRUS"))
        assertTrue(alreadyInHeat.offersReturn); assertFalse(alreadyInHeat.supportsReturn)
        assertFalse(heatJoinCandidate(batch("line-default")))
        assertFalse(heatJoinCandidate(batch("finished", ProductionTaskStatus.COMPLETED)))
    }
    @Test fun entryOpensBatchPickerAndRecordsTheChosenDestination() {
        val saved = mutableListOf<HeatRecordDraft>(); val facts = HeatRecordContext(pig, null)
        compose.setContent { SentriAppTheme { InspectionProductionActions(pig, emptyList(), heatRecord = callbacks(facts, saved)) } }
        compose.onNodeWithTag("production-record-heat").performClick()
        compose.onNodeWithText(context.getString(R.string.hrecord_join)).performClick()
        compose.onNodeWithText(context.getString(R.string.hrecord_save_join)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.hrecord_choose_batch)).performClick()
        compose.onNodeWithText(context.getString(R.string.connected_batch, "SN-finished")).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.connected_batch, "SN-target")).performClick()
        compose.onNodeWithText(context.getString(R.string.hrecord_save_join)).performClick()
        compose.waitForIdle()
        compose.runOnIdle { assertEquals(listOf(HeatRecordDraft(HeatRecordMode.JOIN_BATCH, "target")), saved) }
    }
    @Test fun returnRequiresExplicitBatchImpactConfirmation() {
        val saved = mutableListOf<HeatRecordDraft>(); val facts = facts(HeatRecordMode.RETURN_TO_DEFAULT)
        compose.setContent { SentriAppTheme { HeatRecordForm(facts.pig, callbacks(facts, saved)) } }
        compose.onNodeWithText(context.getString(R.string.hrecord_return)).performClick()
        compose.onNodeWithText(context.getString(R.string.hrecord_save_return)).performClick()
        compose.onAllNodesWithText(context.getString(R.string.hrecord_return_warning)).onLast().assertIsDisplayed()
        compose.runOnIdle { assertTrue(saved.isEmpty()) }
        compose.onAllNodesWithText(context.getString(R.string.hrecord_save_return)).onLast().performClick()
        compose.waitForIdle()
        compose.runOnIdle { assertEquals(HeatRecordMode.RETURN_TO_DEFAULT, saved.single().mode) }
    }
    @Test fun everyModeRecoversLostResponseByOccurrenceTimeAndActualBatchWithoutResending() = runBlocking {
        for (mode in HeatRecordMode.entries) {
            val q = SqliteCommandQueue(context, "heat-record-${UUID.randomUUID()}.db")
            var remote = facts(mode); val intent = input(mode); var calls = 0; var online = false
            try {
                q.enqueue(lease.scope, "operation", intent, emptySet(), 1)
                val sync = HeatRecordSync(q, HeatRecordGateway {
                    calls++
                    val target = if (mode == HeatRecordMode.RECORD_ONLY) remote.batch else batch(requireNotNull(intent.targetBatchId))
                    remote = HeatRecordContext(remote.pig.copy(lastEstrusAt = at, currentBatchId = target?.id), target)
                    throw java.io.IOException("lost response")
                }, { _, _ -> remote }, { _, id -> batch(id) }, {}, { QueueContext(lease.scope, lease.revision, true, online) })
                sync.sync(lease); assertEquals(0, calls)
                online = true; sync.sync(lease)
                assertEquals(CommandStatus.UNCERTAIN, q.list(lease.scope).single().record.status)
                sync.sync(lease)
                assertEquals(CommandStatus.SYNCED, q.list(lease.scope).single().record.status)
                assertEquals(1, calls)
            } finally { val name = q.databaseName; q.close(); context.deleteDatabase(name) }
        }
    }
    @Test fun localCancellationKeepsHistoryAndRefusesDependentWork() {
        val q = SqliteCommandQueue(context, "heat-cancel-${UUID.randomUUID()}.db")
        try {
            val root = q.enqueue(lease.scope, "heat", input(HeatRecordMode.RECORD_ONLY), emptySet(), 1)
            val child = q.enqueue(lease.scope, "later", CheckEstrusInput("task", pig.id, EstrusStatus.IN_ESTRUS, at), setOf(root.record.id), 2)
            assertTrue(runCatching { q.cancelHeatRecord(lease.scope, "heat", pig.id, 3) }.isFailure)
            assertEquals(CommandStatus.QUEUED, q.list(lease.scope).first().record.status)
            q.cancel(lease.scope, child.record.id, 4)
            q.cancelHeatRecord(lease.scope, "heat", pig.id, 5)
            assertEquals(2, q.list(lease.scope).size)
            assertTrue(q.list(lease.scope).all { it.record.status == CommandStatus.CANCELLED })
        } finally { val name = q.databaseName; q.close(); context.deleteDatabase(name) }
    }
    @Test fun acceptedResponseWithoutDestinationChangeStaysUncertain() = runBlocking {
        val q = SqliteCommandQueue(context, "heat-membership-${UUID.randomUUID()}.db")
        var remote = facts(HeatRecordMode.JOIN_BATCH); val intent = input(HeatRecordMode.JOIN_BATCH); var calls = 0
        try {
            q.enqueue(lease.scope, "join", intent, emptySet(), 1)
            val sync = HeatRecordSync(q, HeatRecordGateway {
                calls++; remote = remote.copy(pig = remote.pig.copy(lastEstrusAt = at)); CommandOutcome.Success("accepted")
            }, { _, _ -> remote }, { _, id -> batch(id) }, {}, { QueueContext(lease.scope, lease.revision, true, true) })
            sync.sync(lease); sync.sync(lease)
            assertEquals(CommandStatus.UNCERTAIN, q.list(lease.scope).single().record.status)
            assertEquals(1, calls)
        } finally { val name = q.databaseName; q.close(); context.deleteDatabase(name) }
    }
}
