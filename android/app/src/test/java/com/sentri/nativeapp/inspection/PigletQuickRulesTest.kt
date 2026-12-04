package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test
import java.math.BigDecimal

class PigletQuickRulesTest {
    @Test fun procedureInfoCannotBeCompletedByATickAndOptionalWeightsStayOptional() {
        assertTrue(runCatching{PigletQuickDraft(PigletQuickKind.ITEMS,setOf(PigletHandlingItem.INFO_SUBMISSION))}.isFailure)
        assertTrue(runCatching{PigletQuickDraft(PigletQuickKind.ITEMS)}.isFailure)
        assertNull(pigletWeight(""));assertNull(pigletWeight("0"));assertEquals(BigDecimal("12.5"),pigletWeight("12,5"))
        assertNull(PigletQuickDraft(PigletQuickKind.INFO,female=2,male=1,identities=emptyList()).weight)
    }
    @Test fun identityValidationRejectsDuplicatesUnknownSexAndHiddenBreederChanges() {
        val id=IdentityPigletInput(null,"00012",null,false,PigletSex.MALE)
        assertTrue(runCatching{PigletQuickDraft(PigletQuickKind.INFO,female=0,male=2,identities=listOf(id,id))}.isFailure)
        assertTrue(runCatching{PigletQuickDraft(PigletQuickKind.INFO,female=0,male=2,identities=listOf(id.copy(sex=null)))}.isFailure)
        assertTrue(runCatching{PigletQuickDraft(PigletQuickKind.INFO,female=0,male=2,identities=listOf(id.copy(breeder=true)))}.isFailure)
        assertTrue(runCatching{PigletQuickDraft(PigletQuickKind.INFO,female=Int.MAX_VALUE,male=1,identities=emptyList())}.isFailure)
    }
    @Test fun ageUsesTheRealAnchorAndNeverInventsPlanWindows() {
        assertEquals(2,pigletAgeDays("2026-10-25T00:00:00Z",1793059200000L))
        assertNull(pigletAgeDays(null));assertNull(pigletAgeDays("2026-12-01T00:00:00Z",0L))
    }
}
