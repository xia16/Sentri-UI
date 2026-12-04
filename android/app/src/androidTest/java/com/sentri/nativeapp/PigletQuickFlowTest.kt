package com.sentri.nativeapp

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.FarrowingPigletProcessing
import com.sentri.nativeapp.farrowing.FarrowingProcessingTarget
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.math.BigDecimal
import java.util.UUID

class PigletQuickFlowTest {
    @get:Rule val compose=createComposeRule()
    private val androidContext get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val at="2026-11-01T04:00:00Z"
    private val pig=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",semen=null)
    private val metadata=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.PIGLET_PROCESSING,pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id,locationCode=pig.locationCode)))
    private fun facts(n:Int=3,identities:List<IdentityPiglet> = emptyList(),mother:PigProfile=pig):PigletQuickContext {
        val row=PigletPig(mother.id,"001",null,false,TaskPigLocation(mother.locationCode,mother.location?.unitId,null,null),
            PigletResult(false,true,0,0,n-identities.size,0,0,1,"2026-10-25T00:00:00Z",null,null,identities,listOf(
                PigletTodo(PigletHandlingItem.IRON_SUPPLEMENT,1,"2026-10-27T00:00:00Z","other"),
                PigletTodo(PigletHandlingItem.TAIL_DOCKING,2,null,null),PigletTodo(PigletHandlingItem.INFO_SUBMISSION,3,null,null))))
        return PigletQuickContext(metadata,PigletTask(metadata.id,lease.scope.farmId,"batch","RUNNING",listOf(row)),mother)
    }
    private fun input(draft:PigletQuickDraft=PigletQuickDraft(PigletQuickKind.ITEMS,setOf(PigletHandlingItem.TAIL_DOCKING)),previous:String?=null)=
        RecordPigletQuickInput(metadata.id,pig.id,"batch",pig.role,pig.locationCode,pig.location?.unitId,at,draft,pigletObservation(requireNotNull(facts().row)),previous)
    private fun updated(before:PigletQuickContext,input:RecordPigletQuickInput):PigletQuickContext {
        val row=requireNotNull(before.row);val old=requireNotNull(row.result);val draft=input.draft
        val ids=if(draft.kind==PigletQuickKind.INFO)requireNotNull(draft.identities).mapIndexed{i,v->IdentityPiglet(i+1,v.birthWeight,v.earTag,v.earNotch,v.sex)}else old.identities
        val next=old.copy(totalWeight=draft.weight?:old.totalWeight,femaleCount=draft.female?:old.femaleCount,maleCount=draft.male?:old.maleCount,
            identities=ids,noIdentityCount=if(draft.kind==PigletQuickKind.INFO)requireNotNull(draft.female)+requireNotNull(draft.male)-ids.size else old.noIdentityCount,
            todo=old.todo.map{if(it.type in draft.items || draft.kind==PigletQuickKind.INFO&&it.type==PigletHandlingItem.INFO_SUBMISSION)it.copy(completedAt=input.occurredAt,operatorId="me")else it})
        return before.copy(task=before.task.copy(pigs=listOf(row.copy(result=next))))
    }
    private fun callback(saved:MutableList<PigletQuickDraft>)=PigletQuickCallbacks({_,_->facts()},{_,draft->saved+=draft;PigletQuickResult("saved",CommandStatus.QUEUED,input(draft))},{_,_->emptyList()},{_,_,_->})
    @Test fun onlyNewTicksAreSubmittedAndInfoCannotBeTickedAsCare() {
        val saved=mutableListOf<PigletQuickDraft>()
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,listOf(metadata),pigletQuick=callback(saved))}}
        compose.onNodeWithText(androidContext.getString(R.string.home_task_piglet)).performClick()
        compose.onNodeWithTag("piglet-item-IRON_SUPPLEMENT").assertDoesNotExist()
        compose.onNodeWithTag("piglet-item-TAIL_DOCKING").performScrollTo().performClick()
        compose.onNodeWithTag("piglet-items-save").performScrollTo().performClick()
        compose.waitForIdle();compose.runOnIdle{assertEquals(setOf(PigletHandlingItem.TAIL_DOCKING),saved.single().items)}
    }
    @Test fun farrowingProcessingUsesActualPlanAndSharedCareForm() {
        val saved = mutableListOf<PigletQuickDraft>()
        val target = FarrowingProcessingTarget(metadata.id, metadata.batch.id, pig.id)
        val callbacks = callback(saved).copy(context = { taskId, pigId ->
            assertEquals(target.taskId, taskId)
            assertEquals(target.pigId, pigId)
            facts()
        })
        compose.setContent { SentriAppTheme { FarrowingPigletProcessing(target, callbacks, {}) } }
        compose.onNodeWithText(androidContext.getString(R.string.fr_piglet_processing)).assertIsDisplayed()
        val docking = compose.onNodeWithTag("piglet-item-TAIL_DOCKING")
        compose.waitUntil(5_000) { docking.isDisplayed() }
        docking.performClick()
        compose.onNodeWithTag("piglet-items-save").performScrollTo().performClick()
        compose.runOnIdle { assertEquals(setOf(PigletHandlingItem.TAIL_DOCKING), saved.single().items) }
    }

    @Test fun identityFormKeepsLeadingZeroTagRequiresSexAndDoesNotMakeBlankWeightsZero() {
        var saved:PigletQuickDraft?=null
        compose.setContent{SentriAppTheme{Column(Modifier.verticalScroll(rememberScrollState())){PigletInfoEditor(facts(),true,false){saved=it}}}}
        compose.onNodeWithTag("piglet-info-save").assertIsNotEnabled()
        fun increase(label:Int){compose.onNodeWithContentDescription(androidContext.getString(R.string.inspection_count_increase,androidContext.getString(label))).performScrollTo().performClick()}
        increase(R.string.ph_male);increase(R.string.ph_female);increase(R.string.ph_female)
        compose.onNodeWithTag("piglet-add-id").performScrollTo().performClick()
        compose.onNodeWithTag("piglet-id-tag-0").performScrollTo().performTextInput("00012")
        compose.onNodeWithTag("piglet-info-save").assertIsNotEnabled()
        compose.onNode(hasContentDescription(androidContext.getString(R.string.ph_male)) and hasAnyAncestor(hasTestTag("piglet-id-sex-0"))).performScrollTo().performClick()
        compose.onNodeWithTag("piglet-info-save").performScrollTo().performClick()
        compose.runOnIdle{val result=requireNotNull(saved);assertEquals(1,result.male);assertEquals(2,result.female);assertNull(result.weight);assertEquals("00012",result.identities?.single()?.earTag);assertNull(result.identities?.single()?.birthWeight)}
    }
    @Test fun existingIdentitiesAreReadOnlyAndDeadSowLitterCanStillBeCaredFor() {
        val known=facts(3,listOf(IdentityPiglet(1,null,"001",null,PigletSex.FEMALE)))
        assertFalse(pigletDraftAllowed(PigletQuickDraft(PigletQuickKind.INFO,female=2,male=1,identities=emptyList()),known))
        val dead=pig.copy(lifecycle="DEAD",currentBatchId=null)
        assertTrue(facts(mother=dead).eligible)
        assertEquals(listOf(metadata),inspectionTasksForPig(dead,listOf(metadata,metadata.copy(id="pregnancy",kind=ProductionTaskKind.PREGNANCY))))
        compose.setContent{SentriAppTheme{Column(Modifier.verticalScroll(rememberScrollState())){PigletInfoEditor(known,true,false){error("Must not overwrite unknown flags")}}}}
        compose.onNodeWithTag("piglet-info-save").assertIsNotEnabled()
        compose.onNodeWithTag("piglet-add-id").assertDoesNotExist()
    }
    @Test fun pigRecordCurrentTaskOpensTheSharedPigletForm() {
        compose.setContent{SentriAppTheme{Column(Modifier.verticalScroll(rememberScrollState())){InspectionPigRecord(pig,listOf(metadata),{},pigletQuick=callback(mutableListOf()))}}}
        compose.onNodeWithText(androidContext.getString(R.string.home_task_piglet)).performClick()
        compose.onNodeWithTag("piglet-items-save").assertExists()
    }
    @Test fun mixedOfflineCareWeightAndInfoUseOrderedReceiptsAcrossReopen()=runBlocking {
        val name="piglet-sequence-${UUID.randomUUID()}";val cacheName="piglet-cache-${UUID.randomUUID()}";var remote=facts();var calls=0;var online=false
        try{SqliteSnapshotCache(androidContext,cacheName).use{cache->
            val profiles=PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest)=PigProfilePage(request,listOf(pig),if(request.includeCount)1 else null)},cache,{})
            val catalog=TaskCatalogReads(object:TaskCatalogRemote by TaskCatalogFixture.remote(){override suspend fun metadata(lease:ScopeLease,id:String)=metadata},cache,{})
            val reads=PigletQuickReads(ProductionTaskReads(TaskRemote<PigletTask>{_,_->remote.task},cache,ProductionTaskCodecs.piglet,{}),catalog,profiles)
            SqliteCommandQueue(androidContext,name).use{q->
                val actions=PigletQuickActions(reads,q,{})
                val a=actions.save(lease,remote,PigletQuickDraft(PigletQuickKind.ITEMS,setOf(PigletHandlingItem.TAIL_DOCKING)))
                val b=actions.save(lease,remote,PigletQuickDraft(PigletQuickKind.WEIGHT,weight=BigDecimal("12.5")))
                val c=actions.save(lease,remote,PigletQuickDraft(PigletQuickKind.INFO,female=2,male=1,identities=listOf(IdentityPigletInput(null,"00012",null,false,PigletSex.MALE))))
                assertEquals(a.operationId,b.input.previousOperation);assertEquals(b.operationId,c.input.previousOperation)
                assertTrue(runCatching{actions.save(lease,remote,a.input.draft)}.isFailure)
                q.list(lease.scope).forEach{assertEquals(it.input,CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,CommandPayloadCodec.encode(it.input)))}
            }
            SqliteCommandQueue(androidContext,name).use{q->
                val sync=PigletQuickSync(q,PigletQuickGateway{command->calls++;remote=updated(remote,command.input as RecordPigletQuickInput);CommandOutcome.Success("accepted")},{_,_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,online)})
                sync.sync(lease);assertEquals(0,calls);online=true;sync.sync(lease);sync.sync(lease)
                assertEquals(3,calls);assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.SYNCED})
                assertEquals(BigDecimal("12.5"),remote.row?.result?.totalWeight);assertEquals(3,remote.stock);assertEquals("00012",remote.row?.result?.identities?.single()?.earTag)
                assertEquals("2026-10-27T00:00:00Z",remote.row?.result?.todo?.first{it.type==PigletHandlingItem.IRON_SUPPLEMENT}?.completedAt)
            }
        }}finally{androidContext.deleteDatabase(name);androidContext.deleteDatabase(cacheName)}
    }
    @Test fun acceptedPigletRecordRecoversAfterProjectionDelayWithoutReplay()=runBlocking {
        val name="piglet-accepted-${UUID.randomUUID()}";var calls=0;var remote=facts()
        try{
            SqliteCommandQueue(androidContext,name).use{q->
                q.enqueue(lease.scope,"op",input(),emptySet(),1)
                PigletQuickSync(q,PigletQuickGateway{calls++;CommandOutcome.Success("accepted")},{_,_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
            }
            remote=updated(remote,input())
            SqliteCommandQueue(androidContext,name).use{q->
                PigletQuickSync(q,PigletQuickGateway{calls++;error("No replay")},{_,_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
            }
        }finally{androidContext.deleteDatabase(name)}
    }
    @Test fun lostPigletResponseIsNotGuessedFromTheMatchingItemDate()=runBlocking {
        val name="piglet-lost-${UUID.randomUUID()}";var calls=0;var remote=facts()
        try{SqliteCommandQueue(androidContext,name).use{q->
            q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=PigletQuickSync(q,PigletQuickGateway{calls++;remote=updated(remote,input());throw ApiFailure.Network()},{_,_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNull(q.list(lease.scope).single().receipt)
        }}finally{androidContext.deleteDatabase(name)}
    }
    @Test fun litterChangeBlocksSendAndCancellationKeepsForeignDependentWork()=runBlocking {
        val name="piglet-conflict-${UUID.randomUUID()}";var calls=0
        try{SqliteCommandQueue(androidContext,name).use{q->
            val root=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            PigletQuickSync(q,PigletQuickGateway{calls++;error("Must not send")},{_,_,_->facts(4)},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(0,calls);assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            val child=q.enqueue(lease.scope,"weight",input(PigletQuickDraft(PigletQuickKind.WEIGHT,weight=BigDecimal.TEN),"op"),setOf(root.record.id),2)
            val foreign=q.enqueue(lease.scope,"foreign",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,at),setOf(child.record.id),3)
            assertTrue(runCatching{q.cancelPigletBranch(lease.scope,"op",metadata.id,pig.id,4)}.isFailure)
            q.cancel(lease.scope,foreign.record.id,5);assertEquals(2,q.cancelPigletBranch(lease.scope,"op",metadata.id,pig.id,6))
        }}finally{androidContext.deleteDatabase(name)}
    }
    @Test fun alreadyUsedNewIdentityCannotReachTheMutation()=runBlocking {
        val name="piglet-code-used-${UUID.randomUUID()}";var calls=0
        val draft=PigletQuickDraft(PigletQuickKind.INFO,female=2,male=1,identities=listOf(IdentityPigletInput(null,"00012",null,false,PigletSex.MALE)))
        try{SqliteCommandQueue(androidContext,name).use{q->
            q.enqueue(lease.scope,"op",input(draft),emptySet(),1)
            PigletQuickSync(q,PigletQuickGateway{calls++;error("Must not overwrite another pig")},{_,_,_->facts()},{},{QueueContext(lease.scope,lease.revision,true,true)},
                identitiesAvailable={_,ids->assertEquals("00012",ids.single().earTag);false}).sync(lease)
            assertEquals(0,calls);assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
        }}finally{androidContext.deleteDatabase(name)}
    }

}
