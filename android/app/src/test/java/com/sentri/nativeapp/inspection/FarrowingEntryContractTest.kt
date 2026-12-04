package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class FarrowingEntryContractTest {
    private val input=JoinFarrowingBatchInput("sow","farrowing","target",null,"PRODUCTION_SOW","MATED",null,null,"pen","unit",
        "2026-10-01T03:12:00Z","2026-10-01",false,"boar-id","2026-11-01T03:00:00Z")
    @Test fun supplementSendsTheSelectedBoarAndExplicitMatingDate() {
        val value=input.graphql();assertEquals("target",value.batch_id)
        val pig=requireNotNull(value.pigs.getOrNull()).single();assertEquals("sow",pig.pig_id);assertEquals("MATED",pig.production_status.getOrNull()?.rawValue)
        val extra=requireNotNull(pig.extra.getOrNull()?.mating_extra?.getOrNull())
        assertEquals(input.matingAt,extra.mating_at);assertEquals(1,extra.mating_times.getOrNull());assertEquals(listOf("boar-id"),extra.mating_with.getOrNull())
    }
    @Test fun aJoinedBirthRecordCannotInventAnUnobservedBaselineOrASecondParent() {
        val counts=farrowingCounts(listOf(PigletCount(FarrowingPigletType.HEALTHY,3)))
        val child=RecordFarrowingInput("farrowing","sow","target","PRODUCTION_SOW","pen","unit",input.recordedAt,counts,false,null,joinOperation="join")
        assertNull(child.baseline);assertEquals("join",child.joinOperation)
        assertTrue(runCatching{child.copy(joinOperation=null)}.isFailure)
        assertTrue(runCatching{child.copy(previousOperation="other")}.isFailure)
        assertTrue(runCatching{input.copy(matingAt="2026-12-01T00:00:00Z")}.isFailure)
    }
}
