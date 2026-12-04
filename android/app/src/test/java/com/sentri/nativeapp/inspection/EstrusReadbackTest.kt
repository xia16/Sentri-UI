package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class EstrusReadbackTest {
    private val at = "2026-10-31T03:00:00Z"
    private val check = CheckEstrusInput("task", "pig", EstrusStatus.IN_ESTRUS, at)
    private val submit = SubmitEstrusInput("task", listOf("pig"), "2026-10-31T03:01:00Z")
    private val row = EstrusPig("pig", null, null, false, EstrusStatus.IN_ESTRUS, at, true, "2026-10-31T03:05:00Z")
    private fun task(pig: EstrusPig) = EstrusTask("task", "farm", "batch", "RUNNING", listOf(pig))
    @Test fun confirmedHeatUsesTheOriginalObservationRatherThanServerEventTime() {
        assertTrue(estrusSubmitReflected(submit, task(row), listOf(check)))
        assertFalse(estrusSubmitReflected(submit, task(row.copy(checkAt = "2026-10-30T03:00:00Z")), listOf(check)))
        assertFalse(estrusSubmitReflected(submit, task(row.copy(isInEstrus = false)), listOf(check)))
    }
    @Test fun signsCannotBePromotedByTheConfirmationTransport() {
        assertFalse(EstrusQuickDraft(EstrusStatus.SIGNS_OF_ESTRUS, confirm = true).valid)
        assertFalse(estrusSubmitReflected(submit, task(row), listOf(check.copy(status = EstrusStatus.SIGNS_OF_ESTRUS))))
        assertFalse(estrusSubmitReflected(submit.copy(autoEstrus = true), task(row), listOf(check)))
    }
    @Test fun everyLegacyOutcomeCanBeRecordedButNeverImplicitlyConfirmed() {
        EstrusStatus.entries.forEach { status ->
            assertTrue(EstrusQuickDraft(status).valid)
            assertEquals(status, EstrusQuickDraft(status).check("task", "pig", at).status)
        }
        assertFalse(estrusCheckReflected(check, row.copy(checkStatus = EstrusStatus.SIGNS_OF_ESTRUS)))
    }
}
