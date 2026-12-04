package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.network.JsonValue
import com.sentri.nativeapp.offline.*
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*
import java.util.UUID

class MatingQuickFlowTest {
    @get:Rule val compose=createComposeRule()
    private val context get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val at="2026-10-31T03:00:00Z"
    private val sow=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",currentBatchId="batch",breederProductionStatus="IN_ESTRUS")
    private val material=MatingMaterial(1,"donor","semen-1",null,null,10,"001",null)
    private fun facts(count:Int=0,inHeat:Boolean=true,target:Int=3):MatingQuickContext {
        val records=(1..count).map{MatingRecord("2026-10-30T03:0${it}:00Z",it,"semen-1","user",null,material)}
        val row=MatingPig(sow.id,"001",null,false,MatingSummary(count,if(inHeat)at else null,null,records.firstOrNull()?.at,"semen-1",records.lastOrNull()?.at,if(count>0)"semen-1" else null),records,
            TaskPigLocation(sow.locationCode,sow.location?.unitId,null,null))
        val metadata=TaskCatalogFixture.metadata.copy(id="task",farmId=lease.scope.farmId,kind=ProductionTaskKind.MATING,status=ProductionTaskStatus.RUNNING,
            batch=TaskCatalogFixture.metadata.batch.copy(id="batch",profile=JsonValue("""{"estrus_detection":{"mating_times":$target,"mating_interval_hours":12}}""")),
            pigs=listOf(TaskPigReference(sow.id,false,"001",null,sow.locationCode,null)),matingMaterials=listOf(material,material.copy(id=2,semenId="semen-2")))
        return MatingQuickContext(metadata,MatingTask("task",lease.scope.farmId,"batch","RUNNING",listOf(row)),sow)
    }
    private fun input(facts:MatingQuickContext,previous:String?=null)=RecordMatingInput("task",sow.id,"batch",sow.role,sow.locationCode,sow.location?.unitId,
        MatingSourceType.SEMEN,"semen-1",at,matingObservation(requireNotNull(facts.row)),previous)
    private fun append(facts:MatingQuickContext,materialId:String="semen-1"):MatingQuickContext {
        val row=requireNotNull(facts.row);val count=row.records.size+1
        val record=MatingRecord("2026-11-01T03:0${count}:00Z",count,materialId,"user",null,material.copy(semenId=materialId))
        return facts.copy(task=facts.task.copy(pigs=listOf(row.copy(records=row.records+record,summary=requireNotNull(row.summary).copy(count=count,lastAt=record.at,lastWith=materialId)))))
    }
    private fun callbacks(facts:MatingQuickContext,saved:MutableList<MatingQuickDraft>,local:MutableList<MatingQuickResult> = mutableListOf())=MatingQuickCallbacks(
        context={_,_->facts},boars={offset->PigProfilePage(PigProfileRequest(PigFilter(pageSize=50),offset=offset),emptyList(),0)},findBoar={null},
        save={shown,draft->saved+=draft;val id="local-${saved.size}";val value=MatingQuickResult(id,CommandStatus.QUEUED,input(shown,local.lastOrNull()?.operationId).copy(sourceId=draft.source.id,confirmHeat=draft.confirmHeat));local+=value;value},
        records={_,_->local.toList()},cancel={_,_,_->})
    @Test fun extraMatingUsesTheSourcePickerAndTheExplicitExtraAction() {
        val current=facts(count=1,target=1);val saved=mutableListOf<MatingQuickDraft>()
        compose.setContent{SentriAppTheme{MatingQuickForm(sow,current.metadata,callbacks(current,saved))}}
        compose.onNodeWithText(context.getString(R.string.mq_extra)).performClick()
        compose.onNodeWithText("semen-1").performClick()
        compose.onNodeWithText(context.getString(R.string.mq_semen)).assertIsDisplayed()
        compose.onNodeWithText("semen-2").performClick()
        compose.onNodeWithText(context.getString(R.string.mq_save,"semen-2")).performClick()
        compose.waitForIdle()
        compose.runOnIdle{assertEquals("semen-2",saved.single().source.id);assertTrue(saved.single().extra)}
    }
    @Test fun unmarkedHeatMustBeExplicitlyConfirmedBeforeMating() {
        val current=facts(inHeat=false);val saved=mutableListOf<MatingQuickDraft>()
        compose.setContent{SentriAppTheme{MatingQuickForm(sow,current.metadata,callbacks(current,saved))}}
        compose.onNodeWithText(context.getString(R.string.mq_choose)).performClick()
        compose.onNodeWithText("semen-1").performClick()
        compose.onNodeWithText(context.getString(R.string.mq_save_heat)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.mq_confirm_heat)).performClick()
        compose.onNodeWithText(context.getString(R.string.mq_save_heat)).performClick()
        compose.waitForIdle()
        compose.runOnIdle{assertTrue(saved.single().confirmHeat)}
    }
    @Test fun twoOfflineMatingsStayAsTwoLocalEvents() {
        val current=facts();val saved=mutableListOf<MatingQuickDraft>();val local=mutableListOf<MatingQuickResult>()
        compose.setContent{SentriAppTheme{MatingQuickForm(sow,current.metadata,callbacks(current,saved,local))}}
        compose.onNodeWithText(context.getString(R.string.mq_choose)).performClick();compose.onNodeWithText("semen-1").performClick()
        compose.onNodeWithText(context.getString(R.string.mq_save,"semen-1")).performClick()
        compose.waitForIdle()
        compose.onNodeWithText(context.getString(R.string.mq_another)).performClick()
        compose.onNodeWithText(context.getString(R.string.mq_save,"semen-1")).performClick()
        compose.waitForIdle()
        compose.runOnIdle{assertEquals(2,local.size);assertEquals("local-1",local.last().input.previousOperation)}
    }
    @Test fun offlineChainUsesTheParentsServerObservationForTheNextMating()=runBlocking {
        val q=SqliteCommandQueue(context,"mating-chain-${UUID.randomUUID()}.db");var remote=facts();val sent=mutableListOf<String>();var online=false
        try{
            val first=q.enqueue(lease.scope,"one",input(remote),emptySet(),1)
            q.enqueue(lease.scope,"two",input(remote,"one"),setOf(first.record.id),2)
            val sync=MatingQuickSync(q,MatingQuickGateway{command->sent+=command.record.operationId;remote=append(remote);CommandOutcome.Success("accepted")},
                {_,_,_->remote},{_,_->null},{},{QueueContext(lease.scope,lease.revision,true,online)})
            sync.sync(lease);assertTrue(sent.isEmpty())
            online=true;sync.sync(lease)
            assertEquals(listOf("one","two"),sent)
            assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.SYNCED})
            val receipt=MatingQuickReceipt.decode(requireNotNull(q.list(lease.scope).last().receipt))
            assertEquals(2,receipt.after?.count)
        }finally{val name=q.databaseName;q.close();context.deleteDatabase(name)}
    }
    @Test fun acceptedWriteWithLaggingReadbackSurvivesRestartWithoutAnotherWrite()=runBlocking {
        val name="mating-accepted-${UUID.randomUUID()}.db";var q=SqliteCommandQueue(context,name);var remote=facts();var unavailable=false;var calls=0
        try{
            q.enqueue(lease.scope,"one",input(remote),emptySet(),1)
            MatingQuickSync(q,MatingQuickGateway{calls++;remote=append(remote);unavailable=true;CommandOutcome.Success("accepted")},
                {_,_,_->if(unavailable)throw java.io.IOException("projection unavailable") else remote},{_,_->null},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
            assertNotNull(q.list(lease.scope).single().receipt)
            q.close();q=SqliteCommandQueue(context,name);unavailable=false
            MatingQuickSync(q,MatingQuickGateway{calls++;CommandOutcome.Uncertain},{_,_,_->remote},{_,_->null},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(1,calls);assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status)
        }finally{q.close();context.deleteDatabase(name)}
    }
    @Test fun lostSuccessResponseIsNeverGuessedFromSomeoneElsesMatchingRecord()=runBlocking {
        val q=SqliteCommandQueue(context,"mating-unknown-${UUID.randomUUID()}.db");var remote=facts();var calls=0
        try{
            q.enqueue(lease.scope,"one",input(remote),emptySet(),1)
            val sync=MatingQuickSync(q,MatingQuickGateway{calls++;remote=append(remote);throw java.io.IOException("response lost")},
                {_,_,_->remote},{_,_->null},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease)
            assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
            assertNull(q.list(lease.scope).single().receipt)
            assertTrue(runCatching{q.cancelMatingBranch(lease.scope,"one","task",sow.id,3)}.isFailure)
        }finally{val name=q.databaseName;q.close();context.deleteDatabase(name)}
    }
    @Test fun changedHistoryBlocksTheChainAndLocalRecoveryCancelsBothIntents()=runBlocking {
        val q=SqliteCommandQueue(context,"mating-conflict-${UUID.randomUUID()}.db");val original=facts();var calls=0
        try{
            val root=q.enqueue(lease.scope,"one",input(original),emptySet(),1)
            q.enqueue(lease.scope,"two",input(original,"one"),setOf(root.record.id),2)
            MatingQuickSync(q,MatingQuickGateway{calls++;CommandOutcome.Uncertain},{_,_,_->append(original)},{_,_->null},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(0,calls);assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).first().record.status)
            assertEquals(2,q.cancelMatingBranch(lease.scope,"one","task",sow.id,4))
            assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.CANCELLED})
        }finally{val name=q.databaseName;q.close();context.deleteDatabase(name)}
    }
}
