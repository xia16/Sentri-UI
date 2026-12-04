package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.therapy.TreatmentDraft
import org.junit.Assert.*
import org.junit.Test

class InspectionVerificationTest {
    private val initial = InspectionVerification().seed(listOf(
        VerifyPig("a", "A", listOf(VerifyFinding("d:1", "Existing"))), VerifyPig("b", "B")))

    @Test fun careIsExplicitAndExistingRecordsStayUnchangedUntilEdited() {
        val add = VerifyInput(InspectionVerifyAction.CONDITION, listOf("a", "b"),
            findings = listOf(VerifyFinding("d:1", "Existing")))
        assertFalse(initial.valid(add))
        val added = initial.save(add.copy(care = "monitor"))
        assertNull(added.pigs.getValue("a").findings.single().care)
        assertEquals("monitor", added.pigs.getValue("b").findings.single().care)
        assertEquals(listOf("b"), added.records.single().changedPigIds)
        val edited = added.save(VerifyInput(InspectionVerifyAction.CARE, listOf("a", "b"),
            findingKey = "d:1", care = "treat"))
        assertTrue(edited.pigs.values.all { it.findings.single().care == "treat" })
        val resolved = edited.save(VerifyInput(InspectionVerifyAction.RESOLVE, listOf("a"),
            findingKey = "d:1", outcome = "correction"))
        assertTrue(resolved.pigs.getValue("a").findings.isEmpty())
        assertEquals("Existing", resolved.records.first().findingName)
        assertEquals(1, resolved.pigs.getValue("b").findings.size)
        assertTrue(initial.records.isEmpty())
        assertNull(initial.pigs.getValue("a").findings.single().care)
    }

    @Test fun invalidMeasurementDoesNotPartiallySaveAndTemperatureIsSinglePig() {
        val input = VerifyInput(InspectionVerifyAction.WEIGHT, listOf("a", "b"), readings = mapOf("a" to "100", "b" to "0"))
        assertFalse(initial.valid(input))
        assertTrue(runCatching { initial.save(input) }.isFailure)
        assertTrue(initial.pigs.values.all { it.readings.isEmpty() })
        assertFalse(initial.valid(input.copy(action = InspectionVerifyAction.TEMPERATURE,
            readings = mapOf("a" to "39", "b" to "39"))))
        val saved = initial.save(input.copy(readings = mapOf("a" to "100", "b" to "120")))
        assertEquals(2, saved.records.single().changedPigIds.size)
        assertEquals("120", saved.pigs.getValue("b").readings[InspectionVerifyAction.WEIGHT])
    }

    @Test fun feedReplacesTheAdjustmentAndRejectsInvalidDatesOrBounds() {
        val today = "2026-10-27"
        val state = initial.copy(feedPigs = mapOf("a" to FeedPig("a", "A", "2.4".toBigDecimal())))
        val input = VerifyInput(InspectionVerifyAction.FEED, listOf("a"), feedDraft = FeedEditDraft(mode = FeedEditMode.ADJUST, percent = "51"))
        assertFalse(state.valid(input, today))
        assertFalse(state.valid(input.copy(feedDraft = input.feedDraft!!.copy(percent = "10", until = "2026-10-26")), today))
        val saved = state.save(input.copy(feedDraft = input.feedDraft!!.copy(percent = "10")), today)
            .save(input.copy(feedDraft = input.feedDraft.copy(percent = "-5")), today)
        assertEquals("0.95", saved.feedPigs.getValue("a").factor.stripTrailingZeros().toPlainString())
        assertNull(saved.pigs.getValue("b").feedMode)
        assertFalse(state.valid(input.copy(feedDraft = input.feedDraft.copy(percent = "10", until = "2026-02-30")), today))
    }

    @Test fun treatmentNeedsValidDoseForEachSubjectAndCannotChangeTheOriginalSession() {
        val draft = TreatmentDraft(listOf("a", "b"), medicineId = "medicine", method = "method", unit = "ml", sharedDose = "2")
        val input = VerifyInput(InspectionVerifyAction.TREAT, draft.pigIds, treatment = draft)
        assertTrue(initial.valid(input))
        assertFalse(initial.valid(input.copy(treatment = draft.copy(ownDoses = mapOf("b" to "bad")))))
        val saved = initial.save(input)
        assertEquals(listOf("a", "b"), saved.records.single().changedPigIds)
        assertTrue(initial.records.isEmpty())
        assertTrue(InspectionVerification().records.isEmpty())
    }
}
