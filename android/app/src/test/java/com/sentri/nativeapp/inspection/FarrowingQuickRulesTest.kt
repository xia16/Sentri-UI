package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class FarrowingQuickRulesTest {
    private val at="2026-11-01T08:00:00Z"
    private fun counts(n:Int)=farrowingCounts(listOf(PigletCount(FarrowingPigletType.HEALTHY,n)))
    private fun row(n:Int=2,status:FarrowingStatus=FarrowingStatus.FARROWING,records:List<FarrowingRecord> = emptyList()) = FarrowingPig("sow","001",null,false,TaskPigLocation("pen","unit",null,null),
        FarrowingResult(status,false,0,0,n,null,null,null,null,null,null,emptyList(),counts(n),records))
    private val before get()=farrowingObservation(row())
    private fun input(n:Int=5,finish:Boolean=false)=RecordFarrowingInput("task","sow","batch","PRODUCTION_SOW","pen","unit",at,counts(n),finish,before)
    private fun after(finish:Boolean=false)=row(5,if(finish)FarrowingStatus.COMPLETED else FarrowingStatus.FARROWING,
        listOf(FarrowingRecord(1,5,0,at,"operator"))).let { it.copy(result=it.result?.copy(firstAt=at,lastAt=at)) }
    @Test fun legacySnapshotsRemainReadableForReviewWithoutCreatingLedgerDeltas() {
        val value = input()
        assertEquals(5, value.counts.single { it.type == FarrowingPigletType.HEALTHY }.count)
        assertEquals(at, value.occurredAt)
        assertTrue(farrowingCountsIncrease(counts(2), counts(5)))
        assertFalse(farrowingCountsIncrease(counts(5), counts(2)))
    }
    @Test fun aZeroOrOverflowedSnapshotCannotSilentlyCompleteFarrowing() {
        assertTrue(runCatching{input(n=0)}.isFailure)
        assertTrue(runCatching{FarrowingQuickDraft(farrowingCounts(listOf(PigletCount(FarrowingPigletType.HEALTHY,Int.MAX_VALUE),PigletCount(FarrowingPigletType.WEAK,1))))}.isFailure)
        assertTrue(runCatching{FarrowingQuickDraft(List(6){PigletCount(FarrowingPigletType.HEALTHY,1)})}.isFailure)
    }
    @Test fun readbackNeedsTheNewTimestampedRecordAndCorrectFinalState() {
        assertTrue(farrowingReadback(input(),before,after()))
        assertFalse(farrowingReadback(input(),before,row(5)))
        assertFalse(farrowingReadback(input(),before,after().let { it.copy(result=it.result?.copy(records=listOf(FarrowingRecord(1,5,0,"2026-10-01T00:00:00Z",null)))) }))
        assertFalse(farrowingReadback(input(finish=true),before,after()))
        assertTrue(farrowingReadback(input(finish=true),before,after(finish=true)))
    }
}
