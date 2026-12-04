package com.sentri.nativeapp.farrowing

import java.math.BigDecimal
import org.junit.Assert.*
import org.junit.Test

class FarrowingFinishDraftTest {
    @Test fun blankWeightIsNotZeroAndCommaDecimalKeepsItsMeaning() {
        assertNull(FarrowingFinishDraft().details(8)?.litterWeightKg)
        assertEquals(BigDecimal.ZERO, FarrowingFinishDraft(weightText = "0").details(8)?.litterWeightKg)
        assertEquals(BigDecimal("12.5"), FarrowingFinishDraft(weightText = "12,5").details(8)?.litterWeightKg)
    }
    @Test fun incompleteInvalidAndOverpreciseTextStayDrafts() {
        listOf(".", "-1", "12.55", "1e3", "NaN").forEach { assertNull(FarrowingFinishDraft(weightText = it).details(8)) }
    }
    @Test fun unknownAliveAndOverlappingClassificationsCannotFinish() {
        assertNull(FarrowingFinishDraft().details(null))
        assertNull(FarrowingFinishDraft(weak = 5, deformed = 4).details(8))
        assertNull(FarrowingFinishDraft(weak = Int.MAX_VALUE, deformed = Int.MAX_VALUE).details(Int.MAX_VALUE))
        assertEquals(5, FarrowingFinishDraft(weak = 2, deformed = 1).details(8)?.healthy(8))
    }
    @Test fun assistanceDefaultsToNoOnlyForANewDraftAndIsPreservedWhenChosen() {
        assertFalse(FarrowingFinishDraft().assisted)
        assertTrue(FarrowingFinishDraft(assisted = true).details(8)!!.assisted)
    }
}
