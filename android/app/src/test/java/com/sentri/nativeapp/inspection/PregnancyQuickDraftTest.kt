package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.PregnancyStatus
import org.junit.Test
import org.junit.Assert.*

class PregnancyQuickDraftTest {
    @Test fun unclearRequiresPositiveIntervalAndCannotBeConfirmed() {
        assertFalse(PregnancyQuickDraft(PregnancyStatus.NOT_SURE).valid)
        assertFalse(PregnancyQuickDraft(PregnancyStatus.NOT_SURE,0).valid)
        assertTrue(PregnancyQuickDraft(PregnancyStatus.NOT_SURE,3).valid)
        assertFalse(PregnancyQuickDraft(PregnancyStatus.NOT_SURE,3,true).valid)
    }
    @Test fun clearResultDoesNotKeepARecheckInterval() {
        assertFalse(PregnancyQuickDraft(PregnancyStatus.PREGNANT,3).valid)
        val input=PregnancyQuickDraft(PregnancyStatus.NOT_PREGNANT).check("task","pig","unit","2026-10-31T10:00:00Z")
        assertEquals("CheckPregnancyPig",input.operationName)
        assertEquals(PregnancyStatus.NOT_PREGNANT,input.status)
        assertNull(input.reCheckDays)
    }
}
