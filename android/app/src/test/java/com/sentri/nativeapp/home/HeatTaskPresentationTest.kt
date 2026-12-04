package com.sentri.nativeapp.home

import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class HeatTaskPresentationTest {
    private val now = homeMillis("2026-11-04T04:00:00Z")!!
    private fun pig(status: EstrusStatus? = null) = EstrusPig("p", "TAG-1", "N-1", false, status, null)
    @Test fun forecastUsesEarlierOfHeatPlus21AndWeaningPlus5InFarmCalendar() {
        val p = pig().copy(lastEstrusAt = "2026-10-15T01:00:00Z", lastLactationAt = "2026-10-29T01:00:00Z")
        assertEquals(-1, heatExpectedDays(p, now, "Asia/Shanghai"))
        assertNull(heatExpectedDays(pig(), now, "Asia/Shanghai"))
        assertEquals(1, heatExpectedDays(p.copy(lastLactationAt = null), now, "Asia/Shanghai"))
    }
    @Test fun waitingIncludesUnmarkedAndSignsButNotObservedOrConfirmedHeat() {
        assertTrue(heatMatches(pig(), "waiting", "all", "", now, null))
        assertTrue(heatMatches(pig(EstrusStatus.SIGNS_OF_ESTRUS), "waiting", "signs", "tag", now, null))
        assertFalse(heatMatches(pig(EstrusStatus.IN_ESTRUS), "waiting", "all", "", now, null))
        assertFalse(heatMatches(pig().copy(isInEstrus = true), "waiting", "all", "", now, null))
        assertFalse(heatMatches(pig().copy(disabled = true), "all", "all", "", now, null))
    }
    @Test fun unknownDatesNeverBecomeDueAndSearchMatchesBothIdentityFields() {
        assertFalse(heatMatches(pig(), "all", "due", "", now, null))
        assertTrue(heatMatches(pig(), "all", "unknown", "n-1", now, null))
        assertFalse(heatMatches(pig(), "all", "all", "missing", now, null))
    }
}
