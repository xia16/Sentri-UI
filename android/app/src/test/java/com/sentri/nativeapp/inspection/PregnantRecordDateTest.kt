package com.sentri.nativeapp.inspection

import org.junit.Assert.*
import org.junit.Test

class PregnantRecordDateTest {
    private val at="2026-10-01T03:12:00Z"
    private fun input(day:String="2026-10-01",mating:String=at)=RecordPregnantInput("pig",mating,day,false,"2026-11-01T03:00:00Z",null,null,
        "PRODUCTION_SOW","NOT_IN_ESTRUS",null,null,null)
    @Test fun checkingTheExistingDayPreservesTheKnownTime() {
        val selected=pregnancyMatingAtForDay(pregnancyMatingDay(at),at)
        assertEquals(at,selected.first);assertFalse(selected.second)
        val changed=pregnancyMatingAtForDay("2026-10-03",at)
        assertEquals("2026-10-03",pregnancyMatingDay(changed.first));assertTrue(changed.second)
    }
    @Test fun invalidOrFutureDatesCannotBecomePregnancyAnchors() {
        assertTrue(runCatching{input(day="2026-02-31")}.isFailure)
        assertTrue(runCatching{input(day="2026-12-01",mating="2026-12-01T00:00:00Z")}.isFailure)
        assertTrue(runCatching{pregnancyMatingAtForDay("",null)}.isFailure)
    }
    @Test fun theExistingMatingTimestampIsExplicitlySentInsteadOfTheBackendDefault() {
        val command=input()
        val row=requireNotNull(command.graphql().records.getOrNull()).single()
        assertEquals(at,row.mating_at.getOrNull());assertNull(row.next_batch_id.getOrNull())
    }
}
