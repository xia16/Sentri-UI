package com.sentri.nativeapp
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID
import java.math.BigDecimal

class GrowingQuickFlowTest{
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(role="PIGLET",sex="FEMALE",semen=null)
    private val at="2026-11-02T02:00:00Z"
    private fun facts(stage:GrowingStage=GrowingStage.NURSERY):GrowingQuickContext{
        val loc=TaskPigLocation(pig.locationCode,pig.location?.unitId,null,pig.location?.penLocation)
        val rows=listOf(GrowingPig(pig.id,"00001",null,false,loc,PigletSex.FEMALE,BigDecimal("7.50"),GrowingPigResult(true,true,requireNotNull(pig.locationCode))),
            GrowingPig("other",null,null,false,loc,null,null,GrowingPigResult(false,false,requireNotNull(pig.locationCode))))
        val meta=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.valueOf(stage.name),pigs=rows.map{TaskPigReference(it.id,false,it.earTag,null,pig.locationCode,null)})
        return GrowingQuickContext(meta,GrowingTask(meta.id,lease.scope.farmId,"batch","RUNNING",stage,rows,emptyList()),pig)
    }
    private fun value()=GrowingAssessment(1,0,1,1,BigDecimal("12.5"),1)
    private fun input(stage:GrowingStage=GrowingStage.NURSERY)=RecordGrowingCheckInput(pig.id,facts(stage).baseline(),requireNotNull(pig.locationCode),pig.location?.unitId,value(),at,false)
    private fun after(stage:GrowingStage=GrowingStage.NURSERY)=facts(stage).let{it.copy(task=it.task.copy(locations=listOf(NurseryLocation(requireNotNull(pig.locationCode),at,null,"me",2,BigDecimal("12.5")))))}
    @Test fun actionsOpenPenFormRequireClassificationsAndConfirmWholePen(){
        var saved:GrowingQuickResult?=null
        val cb=GrowingQuickCallbacks({_,_->facts()},{_,v,confirmed->GrowingQuickResult("op",CommandStatus.QUEUED,input().copy(assessment=v,countConfirmed=confirmed)).also{saved=it}},{_,_->saved},{_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,listOf(facts().metadata),growingQuick=cb)}}
        compose.onNodeWithTag("production-task-${facts().task.id}").performClick()
        compose.onNodeWithTag("growing-save").assertIsNotEnabled()
        listOf("1","1","0","1","1","12.5").forEachIndexed{i,text->compose.onNodeWithTag("growing-field-$i").performScrollTo().performTextInput(text)}
        compose.onNodeWithTag("growing-save").performScrollTo().performClick();assertNull(saved)
        compose.onNodeWithTag("growing-confirm-save").performClick()
        compose.runOnIdle{assertEquals(setOf(pig.id,"other"),saved!!.input.targetPigIds);assertTrue(saved!!.input.command().identities!!.single{it.pigId==pig.id}.breeder);assertTrue(saved!!.input.countConfirmed)}
    }
    @Test fun bothStagesPreserveRosterFlagsAndLocationReportsAcrossReopen(){
        for(stage in GrowingStage.entries){val name="growing-restore-${UUID.randomUUID()}"
            try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(stage),emptySet(),1)}
                SqliteCommandQueue(ctx,name).use{q->val restored=q.list(lease.scope).single().input as RecordGrowingCheckInput
                    assertEquals(input(stage),restored);assertEquals(2,restored.command().identities!!.size);assertFalse(restored.command().identities!!.single{it.pigId=="other"}.breeder);assertTrue(restored.command().identities!!.single{it.pigId==pig.id}.breeder)
                    val snapshot=after(stage).task;assertEquals(snapshot,growingCodec(stage).decode(growingCodec(stage).encode(snapshot)))
                }
            }finally{ctx.deleteDatabase(name)}
        }
    }
    @Test fun confirmedPenReportRecoversAfterReopenForBothStages()=runBlocking{
        for(stage in GrowingStage.entries){val name="growing-accepted-${UUID.randomUUID()}";var sent=false;var calls=0
            try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(stage),emptySet(),1)
                GrowingQuickSync(q,GrowingQuickGateway{calls++;sent=true;CommandOutcome.Success("ok")},{_,_,_->if(sent)throw com.sentri.nativeapp.network.ApiFailure.Network()else facts(stage)},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
            }
                SqliteCommandQueue(ctx,name).use{q->GrowingQuickSync(q,GrowingQuickGateway{error("No replay")},{_,_,_->after(stage)},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                    assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
                }
            }finally{ctx.deleteDatabase(name)}
        }
    }
    @Test fun movedMemberBlocksSendingAndOtherPigDependencyProtectsCancellation()=runBlocking{
        val name="growing-conflict-${UUID.randomUUID()}"
        try{SqliteCommandQueue(ctx,name).use{q->val cmd=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val changed=facts().let{it.copy(task=it.task.copy(pigs=it.task.pigs.filter{p->p.id==pig.id}))}
            GrowingQuickSync(q,GrowingQuickGateway{error("No send")},{_,_,_->changed},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            val child=q.enqueue(lease.scope,"other-pig-op",CheckEstrusInput("estrus","other",EstrusStatus.IN_ESTRUS,null),setOf(cmd.record.id),2)
            assertTrue(runCatching{q.cancelGrowingRecord(lease.scope,"op",3)}.isFailure)
            q.cancel(lease.scope,child.record.id,4);q.cancelGrowingRecord(lease.scope,"op",5)
        }}finally{ctx.deleteDatabase(name)}
    }
    @Test fun lostReplyStaysUnknownAndReadbackUsesExactPenTimeAndTotal()=runBlocking{
        val name="growing-lost-${UUID.randomUUID()}";var current=facts();var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=GrowingQuickSync(q,GrowingQuickGateway{calls++;current=after();throw com.sentri.nativeapp.network.ApiFailure.Network()},{_,_,_->current},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
            assertTrue(growingReadback(input(),after()))
            assertFalse(growingReadback(input(),after().let{it.copy(task=it.task.copy(locations=listOf(it.task.locations.single().copy(totalCount=3))))}))
            assertTrue(runCatching{input().copy(assessment=value().copy(maleCount=3))}.isFailure)
            assertTrue(runCatching{input().copy(assessment=value().copy(healthyCount=2,maleCount=2))}.isFailure)
        }}finally{ctx.deleteDatabase(name)}
    }
}
