package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.therapy.TreatmentDraft
import org.junit.Assert.*
import org.junit.Test

class ResolveSelectionTest {
    private val a = VerifyPig("a","A",listOf(VerifyFinding("s:shared","Shared","monitor"),VerifyFinding("d:solo","Solo","hospital")))
    private val b = VerifyPig("b","B",listOf(VerifyFinding("s:shared","Shared","treat")))
    @Test fun resolveRequiresCommonOpenFindingAndExplicitOutcomeThenPreservesOthers() {
        val state = InspectionVerification().seed(listOf(a,b))
        val input = VerifyInput(InspectionVerifyAction.RESOLVE,listOf("a","b"),findingKey="s:shared")
        assertFalse(state.valid(input))
        assertFalse(state.valid(input.copy(outcome="recover",findingKey="d:solo")))
        for (outcome in listOf("recover","correction")) {
            val result = state.save(input.copy(outcome=outcome))
            assertEquals(listOf("d:solo"),result.pigs.getValue("a").findings.map { it.key })
            assertEquals("hospital",result.pigs.getValue("a").findings.single().care)
            assertTrue(result.pigs.getValue("b").findings.isEmpty())
            assertEquals(outcome,result.records.single().input.outcome)
            assertFalse(result.valid(input.copy(outcome=outcome)))
        }
        val stale = state.copy(pigs=state.pigs+("b" to b.copy(findings=emptyList())))
        assertFalse(stale.valid(input.copy(outcome="recover")))
        assertTrue(runCatching { stale.save(input.copy(outcome="recover")) }.isFailure)
        assertEquals(a,state.pigs.getValue("a"))
    }
    @Test fun treatmentDoesNotRequireAnyCommonOrKnownConditionsButNeedsActiveTargets() {
        val state = InspectionVerification().seed(listOf(a,b.copy(findings=emptyList(),healthKnown=false)))
        val draft = TreatmentDraft(listOf("a","b"),medicineId="medicine",method="Oral",unit="mL",sharedDose="2")
        val input = VerifyInput(InspectionVerifyAction.TREAT,draft.pigIds,treatment=draft)
        assertTrue(state.valid(input))
        assertEquals(a.findings,state.save(input).pigs.getValue("a").findings)
        assertFalse(state.copy(pigs=state.pigs+("b" to b.copy(active=false))).valid(input))
    }
}
