package com.sentri.nativeapp

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID
import java.math.BigDecimal

class WeaningQuickFlowTest {
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",productionStatus="LACTATING",lastLactationAt=null,semen=null)
    private val metadata=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.LACTATION,pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id)))
    private val before=LactationResult(SowCheckResult(false,null,null,null,"2026-10-25T00:00:00Z",true,false,null,null),1,1,1,2,BigDecimal("8.50"),
        listOf(LactationIdentity(IdentityPiglet(1,BigDecimal.ZERO,"00012",null,PigletSex.FEMALE),true)),listOf(PigletCount(FarrowingPigletType.HEALTHY,2)))
    private fun facts(result:LactationResult=before)=WeaningQuickContext(metadata,LactationTask(metadata.id,lease.scope.farmId,"batch","RUNNING",listOf(
        LactationPig(pig.id,pig.earTag,pig.earNotch,false,TaskPigLocation(pig.locationCode,pig.location?.unitId,null,null),result))),pig)
    private fun draft()=WeaningQuickDraft(farrowingCounts(before.counts),1,1,null,weaningIdentities(before))
    private fun input()=RecordWeaningCheckInput(metadata.id,pig.id,"batch",pig.role,pig.lifecycle,pig.locationCode,pig.location?.unitId,"2026-11-01T04:00:00Z",draft(),before)
    @Test fun actionsAndCountDifferenceRequireExplicitConfirmation() {
        var record:WeaningQuickResult?=null
        val callbacks=WeaningQuickCallbacks({_,_->facts().copy(task=facts().task.copy(pigs=listOf(facts().row!!.copy(result=before.copy(noIdentityCount=2)))))},{_,value->
            WeaningQuickResult("op",CommandStatus.QUEUED,input().copy(draft=value,baseline=before.copy(noIdentityCount=2))).also{record=it}},{_,_->record},{_,_,_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,listOf(metadata),weaningQuick=callbacks)}}
        compose.onNodeWithText(ctx.getString(R.string.wq_title)).performClick()
        compose.onNodeWithTag("weaning-save").performScrollTo().performClick()
        compose.onNodeWithTag("weaning-confirm-save").assertIsNotEnabled()
        compose.onNodeWithTag("weaning-count-ack").performClick()
        compose.onNodeWithTag("weaning-confirm-save").performClick()
        compose.runOnIdle{assertTrue(record!!.input.draft.countConfirmed);assertTrue(record!!.input.draft.identities.single().breeder);assertNull(record!!.input.draft.sow)}
        compose.onNodeWithText(ctx.getString(R.string.hrecord_queued)).assertExists()
    }
    @Test fun pigRecordOpensSharedFormAndPigletEditorPreservesExistingBreederAndZeroWeight() {
        val callbacks=WeaningQuickCallbacks({_,_->facts()},{_,_->error("Not saving")},{_,_->null},{_,_,_->})
        compose.setContent{SentriAppTheme{Column(Modifier.verticalScroll(rememberScrollState())){InspectionPigRecord(pig,listOf(metadata),{},weaningQuick=callbacks)}}}
        compose.onNodeWithText(ctx.getString(R.string.wq_title)).performClick()
        compose.onNodeWithTag("weaning-piglets").performClick()
        compose.onNodeWithTag("weaning-breeder-0").performScrollTo().assertIsSelected()
        compose.onNodeWithTag("weaning-piglets-apply").performScrollTo().assertIsEnabled().performClick()
        compose.onNodeWithTag("weaning-save").assertIsEnabled()
    }
    @Test fun draftValidationKeepsCountsSexIdentitiesAndAdjustmentIntentConsistent() {
        assertTrue(facts().eligible)
        assertTrue(facts().copy(pig=pig.copy(lifecycle="DEAD",currentBatchId=null)).eligible)
        assertTrue(facts().copy(pig=pig.copy(lastLactationAt="2026-10-26T00:00:00Z")).eligible)
        assertFalse(facts().copy(pig=pig.copy(productionStatus="NOT_IN_ESTRUS",breederProductionStatus="LACTATING")).eligible)
        assertTrue(runCatching{draft().copy(male=2)}.isFailure)
        assertTrue(runCatching{draft().copy(identities=listOf(weaningIdentities(before).single(),weaningIdentities(before).single()))}.isFailure)
        assertTrue(runCatching{input().copy(baseline=before.copy(noIdentityCount=3))}.isFailure)
        assertTrue(runCatching{input().copy(lifecycle="DEAD",draft=draft().copy(sow=PostpartumQuickDraft(postpartumDefaultAssessment())))}.isFailure)
        assertTrue(weaningReadback(input(),facts()))
        assertFalse(weaningReadback(input(),facts(before.copy(identities=listOf(before.identities.single().copy(breeder=false))))))
    }
    @Test fun realQueuePersistsSnapshotAndDependencyAndRejectsDuplicatePendingSave()=runBlocking {
        val name="weaning-queue-${UUID.randomUUID()}";val cacheName="weaning-cache-${UUID.randomUUID()}"
        try{SqliteSnapshotCache(ctx,cacheName).use{cache->
            val profiles=PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest)=PigProfilePage(request,listOf(pig),if(request.includeCount)1 else null)},cache,{})
            val catalog=TaskCatalogReads(object:TaskCatalogRemote by TaskCatalogFixture.remote(){override suspend fun metadata(lease:ScopeLease,id:String)=metadata},cache,{})
            val reads=WeaningQuickReads(ProductionTaskReads(TaskRemote<LactationTask>{_,_->facts().task},cache,StageTaskCodecs.lactation,{}),catalog,profiles)
            var saved:WeaningQuickResult?=null
            SqliteCommandQueue(ctx,name).use{q->
                val parent=q.enqueue(lease.scope,"before",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,null),emptySet(),1)
                val actions=WeaningQuickActions(reads,q,{})
                saved=actions.save(lease,facts(),draft());assertTrue(parent.record.id in q.list(lease.scope).last().record.dependsOn)
                assertTrue(runCatching{actions.save(lease,facts(),draft())}.isFailure)
            }
            SqliteCommandQueue(ctx,name).use{q->
                val actual=WeaningQuickActions(reads,q,{}).record(lease,metadata.id,pig.id)
                assertEquals(saved,actual);assertEquals(before,actual!!.input.baseline)
                assertEquals(actual.input,CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,CommandPayloadCodec.encode(actual.input)))
            }
        }}finally{ctx.deleteDatabase(name);ctx.deleteDatabase(cacheName)}
    }
    @Test fun acceptedReportWithoutSowAssessmentCanRecoverAfterDatabaseReopen()=runBlocking {
        val name="weaning-accepted-${UUID.randomUUID()}";var calls=0;var accepted=false
        try{
            SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
                WeaningQuickSync(q,WeaningQuickGateway{calls++;accepted=true;CommandOutcome.Success("ok")},{_,_,_->if(accepted)throw ApiFailure.Network()else facts()},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
            }
            SqliteCommandQueue(ctx,name).use{q->
                WeaningQuickSync(q,WeaningQuickGateway{error("No replay")},{_,_,_->facts()},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
            }
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun lostReplyRemainsUnknownAndChangedLitterNeverReachesMutation()=runBlocking {
        val name="weaning-lost-${UUID.randomUUID()}";var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=WeaningQuickSync(q,WeaningQuickGateway{calls++;throw ApiFailure.Network()},{_,_,_->facts()},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
        }}finally{ctx.deleteDatabase(name)}
        val conflict="weaning-conflict-${UUID.randomUUID()}"
        try{SqliteCommandQueue(ctx,conflict).use{q->val cmd=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            WeaningQuickSync(q,WeaningQuickGateway{error("Must not send")},{_,_,_->facts(before.copy(noIdentityCount=5))},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            q.enqueue(lease.scope,"child",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,null),setOf(cmd.record.id),2)
            assertTrue(runCatching{q.cancelWeaningBranch(lease.scope,"op",metadata.id,pig.id,3)}.isFailure)
        }}finally{ctx.deleteDatabase(conflict)}
    }
    @Test fun submittedCheckTimeStillAllowsEditingButActualWeaningBlocksSending()=runBlocking {
        val name="weaning-edit-${UUID.randomUUID()}";val cacheName="weaning-edit-cache-${UUID.randomUUID()}"
        var current=facts();var calls=0
        try{SqliteSnapshotCache(ctx,cacheName).use{cache->
            val profiles=PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest)=PigProfilePage(request,listOf(current.pig),if(request.includeCount)1 else null)},cache,{})
            val catalog=TaskCatalogReads(object:TaskCatalogRemote by TaskCatalogFixture.remote(){override suspend fun metadata(lease:ScopeLease,id:String)=metadata},cache,{})
            val reads=WeaningQuickReads(ProductionTaskReads(TaskRemote<LactationTask>{_,_->current.task},cache,StageTaskCodecs.lactation,{}),catalog,profiles)
            SqliteCommandQueue(ctx,name).use{q->
                val actions=WeaningQuickActions(reads,q,{})
                actions.save(lease,current,draft())
                val sync=WeaningQuickSync(q,WeaningQuickGateway{command->calls++;current=current.copy(pig=current.pig.copy(lastLactationAt=(command.input as RecordWeaningCheckInput).occurredAt));CommandOutcome.Success("accepted")},
                    {l,t,p->reads.context(l,t,p,networkOnly=true)},{},{QueueContext(lease.scope,lease.revision,true,true)})
                sync.sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status)
                val shown=reads.context(lease,metadata.id,pig.id)
                assertNotNull(shown.pig.lastLactationAt);assertTrue(shown.eligible)
                actions.save(lease,shown,draft())
                current=current.copy(pig=current.pig.copy(productionStatus="NOT_IN_ESTRUS",breederProductionStatus="LACTATING"))
                sync.sync(lease)
                assertEquals(1,calls);assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).last().record.status)
            }
        }}finally{ctx.deleteDatabase(name);ctx.deleteDatabase(cacheName)}
    }

}
