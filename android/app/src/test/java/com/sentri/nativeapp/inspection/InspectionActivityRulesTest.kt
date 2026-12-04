package com.sentri.nativeapp.inspection

import org.junit.Test
import org.junit.Assert.*

class InspectionActivityRulesTest {
    @Test fun undatedEventsOnlyAppearWhenNoDateFilterIsActive() {
        val event=PenActivity("x","health","Condition",null,null)
        assertTrue(activityMatches(event,"all",null,null))
        assertFalse(activityMatches(event,"notes",null,null))
        assertFalse(activityMatches(event,"health",RecordDay.of(2026,10,1),RecordDay.of(2026,10,30)))
    }
    @Test fun dateRangeIncludesBothBoundaries() {
        val day=RecordDay.of(2026,10,30)
        val event=PenActivity("x","notes","Note",null,java.util.GregorianCalendar(2026,9,30).timeInMillis)
        assertTrue(activityMatches(event,"notes",day,day))
        assertFalse(activityMatches(event,"all",day.minusDays(1),day.minusDays(1)))
    }
    @Test fun invalidOrFutureBirthAndStageDatesNeverProduceNegativeAges() {
        val today=RecordDay.of(2026,10,30)
        assertNull(profileAgeDays("unknown",today))
        assertNull(profileAgeDays("2026-11-01",today))
        assertEquals(18L,profileAgeDays("2026-10-12",today))
    }
}
