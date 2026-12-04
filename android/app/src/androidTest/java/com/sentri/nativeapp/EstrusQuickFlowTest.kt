package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*
import java.util.UUID

class EstrusQuickFlowTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val lease = PigProfileFixture.lease
    private val at = "2026-10-31T03:00:00Z"
    private fun snapshot(status: EstrusStatus? = null, confirmed: Boolean = false) =
        EstrusTask("task", lease.scope.farmId, "batch", "RUNNING", listOf(EstrusPig("pig", "001", null, false,
            status, if (status == null) null else at, confirmed, if (confirmed) "2026-10-31T03:05:00Z" else null)))
    @Test fun twoOutcomesSaveSignsOrConfirmHeatWithOneAction() {
        val saved = mutableListOf<EstrusQuickDraft>()
        compose.setContent { SentriAppTheme { EstrusQuickForm { saved += it; EstrusQuickResult("op", CommandStatus.QUEUED) } } }
        compose.onNodeWithText(context.getString(R.string.ehq_not_in_heat)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.ehq_signs)).performClick()
        compose.onNodeWithText(context.getString(R.string.ht_save_observation)).performClick()
        compose.onNodeWithText(context.getString(R.string.ehq_in_heat)).performClick()
        compose.onNodeWithText(context.getString(R.string.ht_confirm_heat)).performClick()
        compose.runOnIdle { assertEquals(listOf(EstrusQuickDraft(EstrusStatus.SIGNS_OF_ESTRUS), EstrusQuickDraft(EstrusStatus.IN_ESTRUS, true)), saved) }
        compose.onNodeWithText(context.getString(R.string.ehq_confirm_warning)).assertDoesNotExist()
    }
    @Test fun offlineOrderAndLostConfirmationResponseNeverReplayTheWrite() = runBlocking {
        val q = SqliteCommandQueue(context, "estrus-test-${UUID.randomUUID()}.db")
        var remote = snapshot(); var online = false
        val sent = mutableListOf<String>()
        try {
            val check = q.enqueue(lease.scope, "check", CheckEstrusInput("task", "pig", EstrusStatus.IN_ESTRUS, at), emptySet(), 1)
            q.enqueue(lease.scope, "submit", SubmitEstrusInput("task", listOf("pig"), "2026-10-31T03:01:00Z"), setOf(check.record.id), 2)
            val sync = EstrusQuickSync(q, EstrusCommandGateway { command ->
                sent += command.input.operationName
                if (command.input is CheckEstrusInput) { remote = snapshot(EstrusStatus.IN_ESTRUS); CommandOutcome.Success("accepted") }
                else { remote = snapshot(EstrusStatus.IN_ESTRUS, true); throw java.io.IOException("lost response") }
            }, { _, _ -> remote }, {}, { QueueContext(lease.scope, lease.revision, true, online) })
            sync.sync(lease)
            assertTrue(sent.isEmpty())
            online = true; sync.sync(lease)
            assertEquals(listOf(CommandStatus.SYNCED, CommandStatus.UNCERTAIN), q.list(lease.scope).map { it.record.status })
            sync.sync(lease)
            assertTrue(q.list(lease.scope).all { it.record.status == CommandStatus.SYNCED })
            assertEquals(listOf("CheckEstrus", "SubmitEstrusStatus"), sent)
        } finally { val name = q.databaseName; q.close(); context.deleteDatabase(name) }
    }
    @Test fun changedObservationBlocksConfirmationAndAllowsCancellingLocalBranch() = runBlocking {
        val q = SqliteCommandQueue(context, "estrus-conflict-${UUID.randomUUID()}.db")
        var calls = 0
        try {
            val check = q.enqueue(lease.scope, "check", CheckEstrusInput("task", "pig", EstrusStatus.IN_ESTRUS, at), emptySet(), 1)
            q.enqueue(lease.scope, "submit", SubmitEstrusInput("task", listOf("pig"), "2026-10-31T03:01:00Z"), setOf(check.record.id), 2)
            val claimed = requireNotNull(q.claimOperations(QueueContext(lease.scope, lease.revision, true, true), 3, EstrusQuickSync.operations))
            q.finish(claimed, CommandOutcome.Success("read"), 4)
            EstrusQuickSync(q, EstrusCommandGateway { calls++; CommandOutcome.Success("accepted") },
                { _, _ -> snapshot(EstrusStatus.SIGNS_OF_ESTRUS) }, {}, { QueueContext(lease.scope, lease.revision, true, true) }).sync(lease)
            assertEquals(0, calls)
            assertEquals(CommandStatus.CONFLICTED, q.list(lease.scope).last().record.status)
            assertEquals(1, q.cancelEstrusBranch(lease.scope, "submit", "task", "pig", 5))
            assertEquals(CommandStatus.SYNCED, q.list(lease.scope).first().record.status)
        } finally { val name = q.databaseName; q.close(); context.deleteDatabase(name) }
    }
}
