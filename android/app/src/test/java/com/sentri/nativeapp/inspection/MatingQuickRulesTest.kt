package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class MatingQuickRulesTest {
    private val at="2026-10-31T03:00:00Z"
    private fun row(count:Int=0,records:List<MatingRecord> = emptyList())=MatingPig("p",null,null,false,
        MatingSummary(count,at,null,null,null,null,null),records)
    private fun input()=RecordMatingInput("t","p","b","PRODUCTION_SOW",null,null,MatingSourceType.SEMEN,"semen",at,matingObservation(row()))
    @Test fun exactlyOneNewRecordMustMatchTheSelectedMaterial() {
        val before=matingObservation(row())
        val record=MatingRecord("2026-11-01T03:00:00Z",1,"semen",null,null,null)
        assertEquals(record,matingReadback(input(),before,row(1,listOf(record))))
        assertNull(matingReadback(input(),before,row(1,listOf(record.copy(with="other")))))
        assertNull(matingReadback(input(),before,row(2,listOf(record,record.copy(times=2)))))
    }
    @Test fun aKnownDonorDoesNotTurnSemenIntoNaturalMating() {
        val metadata=TaskMetadata("t","farm",ProductionTaskKind.MATING,ProductionTaskStatus.RUNNING,null,null,null,null,null,null,
            TaskBatch("b","31",null,null,emptyList()),null,emptyList(),listOf(
                MatingMaterial(1,"boar","semen",null,null,2,"001",null),
                MatingMaterial(2,"boar",null,null,null,null,"001",null),
                MatingMaterial(3,"boar","empty",null,null,0,"001",null)),emptyList(),emptyList())
        assertEquals(listOf(MatingSourceType.SEMEN,MatingSourceType.BOAR),plannedMatingSources(metadata).map{it.type})
        assertEquals(listOf("semen","boar"),plannedMatingSources(metadata).map{it.id})
    }
    @Test fun baselineComparisonUsesRealTimePointsAndKeepsPriorRecords() {
        val record=MatingRecord(at,1,"semen",null,null,null)
        assertEquals(matingObservation(row(1,listOf(record))),matingObservation(row(1,listOf(record.copy(at="2026-10-31T11:00:00.000+08:00")))))
        val before=matingObservation(row(1,listOf(record)))
        assertNull(matingReadback(input(),before,row(2,listOf(record.copy(times=2,at="2026-11-01T03:00:00Z")))))
    }
}
