package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.DataScope
import com.sentri.nativeapp.inspection.AbortionCause
import com.sentri.nativeapp.inspection.AbortionRecordReceipt
import com.sentri.nativeapp.inspection.RecordAbortionInput
import org.junit.Assert.*
import org.junit.Test

class FarrowingLocalLogTest {
    private val scope = DataScope("dev", "oauth", "user", "farm")
    private fun command(input: CommandInput, at: Long = 10, status: CommandStatus = CommandStatus.QUEUED,
        id: String = input.operationName) = QueuedCommand(CommandRecord(id, "op-$id", scope,
            input.operationName, createdAtMillis = at, status = status), input)
    private val death = FarrowingSowDeathInput("task", "sow", "baseline", FarrowingSowDeathCause.FOUND_DEAD, null)
    private val visit = FarrowingVisitInput("task", "sow", "baseline", FarrowingVisitDraft(3))
    private val abortion = RecordAbortionInput("sow", "2026-11-06T09:00:00Z", AbortionCause.FEED_ISSUE, "",
        "batch", "line-default", "line", setOf("task"), "PRODUCTION_SOW", "PREGNANT",
        null, null, "A1", "unit", "task")

    @Test fun includesSavedActionTypesButNotVisitsOrOtherTasks() {
        val actions = listOf<CommandInput>(death,
            FarrowingFinishInput("task", "sow", "baseline", 3, 3, FarrowingFinishDetails()),
            FarrowingMortalityInput("task", "sow", "baseline", 2, emptyList(), 1, PigletMortalityCause.CRUSHED),
            FarrowingPigletIdentityInput("task", "sow", "baseline", 2, null, "P001", null, null, null),
            FarrowingSowDispositionInput("task", "batch", "sow", "baseline", FarrowingSowDispositionKind.REMOVE_FROM_BATCH,
                FarrowingSowDispositionReason.ASSIGNMENT, null))
        val rows = actions.map(::command) + command(visit) + command(death.copy(taskId = "other"), id = "foreign")
        val log = farrowingLocalLog(rows, "task")
        assertEquals(setOf("sow"), log.keys)
        assertEquals(actions.toSet(), log.getValue("sow").map { it.input }.toSet())
    }

    @Test fun fosterAppearsForBothSowsAndPenMoveOnlyForSource() {
        val foster = FarrowingPigletDisposition("task", "sow", "base", 3, emptyList(), 2,
            FarrowingPigletDestination.Sow("recipient", "base2"))
        val move = foster.copy(destination = FarrowingPigletDestination.Pen("unit", 1, "P1"))
        val saved = command(foster, id = "foster")
        val logs = farrowingLocalLog(listOf(saved, saved, command(move, id = "move")), "task")
        assertEquals(2, logs.getValue("sow").size)
        assertEquals(1, logs.getValue("recipient").size)
        assertEquals(logs.getValue("sow").first().id, logs.getValue("recipient").single().id)
    }

    @Test fun withdrawnEventsKeepTheirDateAndStatusWithoutBecomingNewActions() {
        val rows = listOf(command(death, 12, CommandStatus.CANCELLED, "old"),
            command(death, 20, id = "new"))
        val log = farrowingLocalLog(rows, "task", mapOf("old" to 30)).getValue("sow")
        assertEquals(listOf(20L, 12L), log.map { it.at })
        assertEquals(CommandStatus.CANCELLED, log.last().status)
        assertEquals(30L, log.last().withdrawnAt)
    }

    @Test fun laterOrTiedSavedActionsBlockUndoButWithdrawnActionsDoNot() {
        val saved = PendingFarrowingVisit("visit", "queue-visit", 10, CommandStatus.QUEUED, visit)
        fun entries(at: Long, status: CommandStatus = CommandStatus.QUEUED) =
            farrowingLocalLog(listOf(command(death, at, status)), "task").getValue("sow")
        assertTrue(saved.beforeOtherActions(entries(9)))
        assertFalse(saved.beforeOtherActions(entries(10)))
        assertFalse(saved.beforeOtherActions(entries(11, CommandStatus.SYNCED)))
        assertTrue(saved.beforeOtherActions(entries(11, CommandStatus.CANCELLED)))
    }

    @Test fun abortionIsScopedByTaskAndBatchIncludingInspectionOrigin() {
        val local = command(abortion, id = "abortion")
        val inspection = command(abortion.copy(sourceFarrowingTaskId = null), id = "inspection")
        assertEquals(2, farrowingLocalLog(listOf(local, inspection), "task", batchId = "batch").getValue("sow").size)
        assertTrue(farrowingLocalLog(listOf(local, inspection), "task", batchId = "other-batch").isEmpty())
        assertTrue(farrowingLocalLog(listOf(local, inspection), "other-task", batchId = "batch").isEmpty())
        assertEquals(1, farrowingLocalLog(listOf(local, inspection), "task").getValue("sow").size)
    }

    @Test fun abortionCannotClaimSyncedWithoutAMatchingConfirmedReceipt() {
        val saved = command(abortion, status = CommandStatus.SYNCED, id = "abortion")
        val receipt = AbortionRecordReceipt(saved.record.operationId, abortion.pigId, abortion.abortionAt,
            abortion.targetBatchId, confirmed = true)
        fun status(value: AbortionRecordReceipt?) = farrowingAbortionLogStatus(saved.record.status, abortion,
            saved.record.operationId, value)
        assertEquals(CommandStatus.UNCERTAIN, status(null))
        assertEquals(CommandStatus.UNCERTAIN, farrowingLocalLog(listOf(saved.copy(receipt = "broken")), "task")
            .getValue("sow").single().status)
        assertEquals(CommandStatus.UNCERTAIN, status(receipt.copy(confirmed = false)))
        assertEquals(CommandStatus.UNCERTAIN, status(receipt.copy(pigId = "other")))
        assertEquals(CommandStatus.SYNCED, status(receipt))
    }
}
