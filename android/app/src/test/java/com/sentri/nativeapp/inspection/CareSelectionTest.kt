package com.sentri.nativeapp.inspection

import org.junit.Assert.*
import org.junit.Test

class CareSelectionTest {
    private val a = VerifyPig("a", "A", listOf(VerifyFinding("s:cough", "Cough", "monitor"), VerifyFinding("d:other", "Other", "hospital")))
    private val b = VerifyPig("b", "B", listOf(VerifyFinding("s:cough", "Cough", "treat"), VerifyFinding("s:other", "Other", "none")))
    @Test fun commonIdentityIsIntersectionAndDoesNotRequireEqualCare() {
        val common = commonOpenFindings(listOf(a, b))
        assertEquals(listOf("s:cough"), common.map { it.key })
        assertNull(common.single().care)
        assertEquals(2, commonOpenFindings(listOf(a)).size)
        assertEquals(FindingActionAvailability.NO_COMMON, findingActionAvailability(listOf(a, b.copy(findings = emptyList()))))
        assertEquals(FindingActionAvailability.UNKNOWN, findingActionAvailability(listOf(a, b.copy(healthKnown = false))))
        assertEquals(FindingActionAvailability.INACTIVE, findingActionAvailability(listOf(a.copy(active = false))))
        assertEquals(FindingActionAvailability.NO_FINDINGS, findingActionAvailability(listOf(a.copy(findings = emptyList()))))
    }
    @Test fun onlyCommonFindingChangesAndAlreadyEqualPigStaysUnchanged() {
        val state = InspectionVerification().seed(listOf(a,b))
        val input = VerifyInput(InspectionVerifyAction.CARE, listOf("a","b"), findingKey = "s:cough", care = "monitor")
        val result = state.save(input)
        assertEquals(listOf("b"), result.records.single().changedPigIds)
        assertEquals(listOf("a"), result.records.single().unchangedPigIds)
        assertEquals("hospital", result.pigs.getValue("a").findings.last().care)
        assertEquals("none", result.pigs.getValue("b").findings.last().care)
        assertFalse(result.valid(input))
        assertTrue(result.valid(input.copy(note = "Follow up")))
        assertFalse(state.valid(input.copy(findingKey = "d:other")))
        assertFalse(state.valid(input.copy(care = null)))
        val unknown = state.copy(pigs = state.pigs + ("b" to b.copy(healthKnown = false)))
        assertFalse(unknown.valid(input))
    }
}
