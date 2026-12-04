package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test
import java.math.BigDecimal

class GrowingCompletionRulesTest{
    private val start="2026-11-01T00:00:00Z"
    private fun task():GrowingTask{
        val pigs=listOf(GrowingPig("pig","Tag",null,false,TaskPigLocation("pen1","unit1","Unit 1","Pen 1"),PigletSex.FEMALE,null,GrowingPigResult(true,false,"pen1")),
            GrowingPig("other",null,"Notch",false,TaskPigLocation("pen2","unit2","Unit 2","Pen 2"),PigletSex.MALE,null,GrowingPigResult(true,true,"pen2")))
        return GrowingTask("task","farm","batch","RUNNING",GrowingStage.NURSERY,pigs,listOf(NurseryLocation("pen1",start,null,null,1,BigDecimal.ZERO)))
    }
    private fun context(value:GrowingTask):GrowingCompletionContext{
        val meta=TaskMetadata(value.id,value.farmId,ProductionTaskKind.NURSERY,ProductionTaskStatus.RUNNING,start,null,null,null,null,null,TaskBatch("batch","Full SN",null,null,emptyList()),null,
            value.pigs.map{TaskPigReference(it.id,it.disabled,it.earTag,it.earNotch,it.location.locationCode,null)},emptyList(),emptyList(),emptyList())
        return GrowingCompletionContext(meta,value,false,true,0)
    }
    @Test fun reportRowsDoNotStandInForAllTaskPensAcrossUnits(){
        val one=context(task());assertEquals(2,one.pens.size);assertEquals(1,one.checked);assertFalse(one.ready)
        val noReports=context(task().copy(locations=emptyList()));assertEquals(2,noReports.pens.size);assertEquals(0,noReports.checked);assertFalse(noReports.ready)
        val all=context(task().copy(locations=task().locations+NurseryLocation("pen2",start,null,null,1,BigDecimal.ZERO)));assertTrue(all.ready)
        assertFalse(all.copy(cached=true).ready);assertFalse(all.copy(online=false).ready);assertFalse(all.copy(blocking=1).ready)
    }
    @Test fun missingOrMovedMembersCannotDisappearFromTheReadinessDenominator(){
        val source=task();val missing=source.copy(pigs=source.pigs.map{if(it.id=="other")it.copy(location=it.location.copy(locationCode=null))else it})
        assertFalse(context(missing).membersValid)
        val moved=source.copy(pigs=source.pigs.map{if(it.id=="other")it.copy(location=it.location.copy(locationCode="new-pen"))else it})
        assertFalse(context(moved).membersValid)
        val disabled=source.copy(pigs=source.pigs.map{if(it.id=="other")it.copy(disabled=true)else it})
        assertTrue(context(disabled).ready)
        assertFalse(context(source.copy(pigs=emptyList())).ready)
    }
    @Test fun scheduledTaskIsNotSilentlySkippedAndCompletionPreservesTypeAndTime(){
        val full=task().copy(locations=task().locations+NurseryLocation("pen2",start,null,null,1,BigDecimal.ZERO))
        assertFalse(context(full).copy(metadata=context(full).metadata.copy(status=ProductionTaskStatus.SCHEDULED)).ready)
        assertTrue(runCatching{CompleteGrowingTaskInput(full.copy(status="SCHEDULED"),start,"2026-11-02T00:00:00Z")}.isFailure)
        assertTrue(runCatching{CompleteGrowingTaskInput(full,start,"2026-10-31T00:00:00Z")}.isFailure)
        val input=CompleteGrowingTaskInput(full,start,"2026-11-02T00:00:00Z")
        assertEquals(setOf("pig","other"),input.targetPigIds);assertEquals(ProductionTaskKind.NURSERY,input.command().kind)
        assertEquals(input.endedAt,input.command().endedAt)
    }
}
