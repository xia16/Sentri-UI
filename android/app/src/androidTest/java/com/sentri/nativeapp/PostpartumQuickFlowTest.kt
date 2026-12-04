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
import com.sentri.nativeapp.network.JsonValueAdapter
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID

class PostpartumQuickFlowTest {
    @get:Rule val compose=createComposeRule()
    private val androidContext get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",productionStatus="LACTATING",breederProductionStatus="LACTATING",semen=null)
    private val metadata=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.POSTPARTUM,pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id,locationCode=pig.locationCode)))
    private val at="2026-11-01T04:00:00Z"
    private val before=SowCheckResult(false,null,null,null,"2026-10-25T00:00:00Z",true,false,null,null)
    private fun facts(result:SowCheckResult=before,mother:PigProfile=pig):PostpartumQuickContext {
        val row=PostpartumPig(mother.id,mother.earTag,mother.earNotch,false,TaskPigLocation(mother.locationCode,mother.location?.unitId,null,null),result)
        return PostpartumQuickContext(metadata,PostpartumTask(metadata.id,lease.scope.farmId,"batch","RUNNING",listOf(row)),mother)
    }
    private fun input()=RecordPostpartumInput(metadata.id,pig.id,"batch",pig.role,pig.locationCode,pig.location?.unitId,at,
        PostpartumQuickDraft(postpartumDefaultAssessment().copy(mastitis=MastitisSeverity.MILD),"Observed",true,"Poor recovery"),postpartumBaseline(facts()))
    private fun status(assessment:SowAssessment)=JsonValueAdapter.validate(JSONObject()
        .put("activity_level",assessment.activity.name).put("backfat_thickness",assessment.backfat.name).put("body_condition_score",assessment.body.name)
        .put("feeding_situation",assessment.feeding.name).put("mastitis_severity",assessment.mastitis.name).put("milk_production_capacity",assessment.milk.name)
        .put("secretion_status",assessment.secretion.name).put("prolapse_type",assessment.prolapse?.name?:JSONObject.NULL)
        .put("prolapse_recurred",assessment.recurred?:JSONObject.NULL).put("prolapse_resolved",assessment.resolved?:JSONObject.NULL).toString())
    private fun after(input:RecordPostpartumInput=input())=facts(before.copy(checkedAt=input.occurredAt,assessment=status(input.draft.assessment),description=input.draft.description,
        obsoleted=input.draft.obsoleted,obsoletedReason=input.draft.reason,operatorId="me"))
    private fun callbacks(saved:MutableList<PostpartumQuickDraft>,value:PostpartumQuickContext=facts()):PostpartumQuickCallbacks {
        var record:PostpartumQuickResult?=null
        return PostpartumQuickCallbacks({_,_->value},{_,draft->
            saved+=draft;PostpartumQuickResult("saved",CommandStatus.QUEUED,input().copy(draft=draft)).also{record=it}},{_,_->record},{_,_,_->})
    }
    @Test fun actionsFormHasAllSevenFieldsAndCullReasonClearsWithTheRecommendation() {
        val saved=mutableListOf<PostpartumQuickDraft>()
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,listOf(metadata),postpartumQuick=callbacks(saved))}}
        compose.onNodeWithText(androidContext.getString(R.string.connected_postpartum)).performClick()
        listOf("body","mastitis","milk","secretion","feeding","activity","backfat").forEach{compose.onNodeWithTag("postpartum-$it").performScrollTo().assertExists()}
        compose.onNode(hasContentDescription(androidContext.getString(R.string.pp_recommend_cull)) and hasAnyAncestor(hasTestTag("postpartum-cull"))).performScrollTo().performClick()
        compose.onNodeWithTag("postpartum-reason").performScrollTo().performTextInput("Not retained")
        compose.onNode(hasContentDescription(androidContext.getString(R.string.pp_no_cull)) and hasAnyAncestor(hasTestTag("postpartum-cull"))).performScrollTo().performClick()
        compose.onNodeWithTag("postpartum-reason").assertDoesNotExist()
        compose.onNodeWithTag("postpartum-save").performScrollTo().performClick()
        compose.runOnIdle{assertEquals("",saved.single().reason);assertFalse(saved.single().obsoleted);assertEquals(postpartumDefaultAssessment(),saved.single().assessment)}
        compose.onNodeWithText(androidContext.getString(R.string.hrecord_queued)).assertExists()
    }
    @Test fun currentTasksUsesTheSameFormAndCompletedChecksRemainReadonly() {
        val checked=after();val saved=mutableListOf<PostpartumQuickDraft>()
        val stored=checked.row!!.result!!.copy(assessment=status(input().draft.assessment.copy(prolapse=ProlapseType.VAGINAL,recurred=true,resolved=false)))
        compose.setContent{SentriAppTheme{Column(Modifier.verticalScroll(rememberScrollState())){InspectionPigRecord(pig,listOf(metadata),{},postpartumQuick=callbacks(saved,facts(stored)))}}}
        compose.onNodeWithText(androidContext.getString(R.string.connected_postpartum)).performClick()
        compose.onNodeWithTag("postpartum-save").assertDoesNotExist()
        compose.onNodeWithText(androidContext.getString(R.string.pp_readonly)).performScrollTo().assertExists()
        compose.onNodeWithText(androidContext.getString(R.string.biz_prolapse_vaginal)).performScrollTo().assertExists()
        assertTrue(saved.isEmpty());assertFalse(checked.editable)
    }
    @Test fun offlineSaveKeepsAllFieldsOriginalTimeAndDependencyAfterDatabaseReopen()=runBlocking {
        val name="postpartum-queue-${UUID.randomUUID()}";val cacheName="postpartum-cache-${UUID.randomUUID()}"
        var offline=false;var current=facts()
        try{SqliteSnapshotCache(androidContext,cacheName).use{cache->
            val remote=TaskRemote<PostpartumTask>{_,_->if(offline)throw ApiFailure.Network() else current.task}
            val catalog=object:TaskCatalogRemote by TaskCatalogFixture.remote(){override suspend fun metadata(lease:ScopeLease,id:String)=if(offline)throw ApiFailure.Network() else metadata}
            val profiles=object:PigProfileRemote {override suspend fun page(lease:ScopeLease,request:PigProfileRequest)=if(offline)throw ApiFailure.Network()else PigProfilePage(request,listOf(current.pig),if(request.includeCount)1 else null)}
            val reads=PostpartumQuickReads(ProductionTaskReads(remote,cache,StageTaskCodecs.postpartum,{}),TaskCatalogReads(catalog,cache,{}),PigProfileReads(profiles,cache,{}))
            val shown=reads.context(lease,metadata.id,pig.id);offline=true
            var saved:PostpartumQuickResult?=null
            SqliteCommandQueue(androidContext,name).use{q->
                val parent=q.enqueue(lease.scope,"before",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,at),emptySet(),1)
                val actions=PostpartumQuickActions(reads,q,{})
                saved=actions.save(lease,shown,input().draft)
                assertTrue(parent.record.id in q.list(lease.scope).last().record.dependsOn)
                assertTrue(runCatching{actions.save(lease,shown,input().draft)}.isFailure)
                assertTrue(runCatching{reads.context(lease,metadata.id,pig.id,networkOnly=true)}.isFailure)
            }
            SqliteCommandQueue(androidContext,name).use{q->
                val restored=requireNotNull(PostpartumQuickActions(reads,q,{}).record(lease,metadata.id,pig.id))
                assertEquals(saved,restored);assertEquals(input().draft,restored.input.draft)
                assertEquals(restored.input,CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,CommandPayloadCodec.encode(restored.input)))
                assertEquals(at,input().command().checkedAt)
            }
        }}finally{androidContext.deleteDatabase(name);androidContext.deleteDatabase(cacheName)}
    }
    @Test fun acceptedAssessmentCanReadBackAfterReopenWithoutAnotherSubmission()=runBlocking {
        val name="postpartum-accepted-${UUID.randomUUID()}";var calls=0;var available=false
        try{
            SqliteCommandQueue(androidContext,name).use{q->
                q.enqueue(lease.scope,"op",input(),emptySet(),1)
                PostpartumQuickSync(q,PostpartumQuickGateway{calls++;available=true;CommandOutcome.Success("accepted")},{_,_,_->if(available)throw ApiFailure.Network() else facts()},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
            }
            SqliteCommandQueue(androidContext,name).use{q->
                val sync=PostpartumQuickSync(q,PostpartumQuickGateway{calls++;error("No replay")},{_,_,_->after()},{},{QueueContext(lease.scope,lease.revision,true,true)})
                sync.sync(lease);sync.sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
                assertTrue(PostpartumQuickReceipt.decode(q.list(lease.scope).single().receipt!!).confirmed)
            }
        }finally{androidContext.deleteDatabase(name)}
    }
    @Test fun lostAcknowledgementDoesNotInferSuccessFromAMatchingAssessment()=runBlocking {
        val name="postpartum-lost-${UUID.randomUUID()}";var calls=0;var current=facts()
        try{SqliteCommandQueue(androidContext,name).use{q->
            q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=PostpartumQuickSync(q,PostpartumQuickGateway{calls++;current=after();throw ApiFailure.Network()},{_,_,_->current},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease)
            assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNull(q.list(lease.scope).single().receipt);assertEquals(1,calls)
        }}finally{androidContext.deleteDatabase(name)}
    }
    @Test fun changedAssessmentCannotBeOverwrittenAndCancellationProtectsOtherWork()=runBlocking {
        val name="postpartum-conflict-${UUID.randomUUID()}";var calls=0
        try{SqliteCommandQueue(androidContext,name).use{q->
            val cmd=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            PostpartumQuickSync(q,PostpartumQuickGateway{calls++;CommandOutcome.Success("accepted")},{_,_,_->after()},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(0,calls);assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            val child=q.enqueue(lease.scope,"child",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,at),setOf(cmd.record.id),2)
            assertTrue(runCatching{q.cancelPostpartumBranch(lease.scope,"op",metadata.id,pig.id,3)}.isFailure)
            q.cancel(lease.scope,child.record.id,4);assertEquals(1,q.cancelPostpartumBranch(lease.scope,"op",metadata.id,pig.id,5))
        }}finally{androidContext.deleteDatabase(name)}
    }
    @Test fun readbackRequiresExactAssessmentAndTaskMembershipEligibility() {
        assertTrue(postpartumSameBaseline(postpartumBaseline(facts()),postpartumBaseline(facts()).copy(farrowingAt="2026-10-25T08:00:00+08:00")));assertTrue(facts().editable);assertFalse(facts(mother=pig.copy(lifecycle="DEAD")).editable)
        assertFalse(facts(before.copy(farrowed=false)).editable);assertFalse(facts(before.copy(farrowingAt=null)).editable)
        assertTrue(postpartumMatches(input(),after()));assertFalse(postpartumMatches(input(),after().copy(task=after().task.copy(pigs=listOf(after().row!!.copy(result=after().row!!.result!!.copy(checkedAt="2026-11-01T04:01:00Z")))))))
        val mismatch=input().draft.assessment.copy(mastitis=MastitisSeverity.SEVERE)
        assertFalse(postpartumMatches(input(),facts(after().row!!.result!!.copy(assessment=status(mismatch)))))
        assertNull(postpartumAssessment(JsonValueAdapter.validate("{\"mastitis_severity\":\"NEW\"}")))
        assertTrue(runCatching{input().copy(draft=input().draft.copy(assessment=mismatch.copy(prolapse=ProlapseType.NONE)))}.isFailure)
    }
}
