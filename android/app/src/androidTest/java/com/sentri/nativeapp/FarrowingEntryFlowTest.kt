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
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID

class FarrowingEntryFlowTest {
    @get:Rule val compose=createComposeRule()
    private val androidContext get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val mating="2026-10-01T03:12:00Z"
    private val at="2026-11-01T03:00:00Z"
    private val pig=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",semen=null,currentBatchId=null,batch=null,
        productionStatus="NOT_IN_ESTRUS",breederProductionStatus="NOT_IN_ESTRUS",lastMatingAt=mating)
    private val boar=PigProfileFixture.pig.copy(id="boar",earTag="Boar-12",semen=null,currentBatchId=null,batch=null)
    private val target=ProductionBatch("target",lease.scope.farmId,"F-001",ProductionBatchStatus.STARTED,"line",null,listOf(
        BatchTaskReference("mating",ProductionTaskKind.MATING,ProductionTaskStatus.COMPLETED,null),
        BatchTaskReference("farrowing",ProductionTaskKind.FARROWING,ProductionTaskStatus.PLANNED,null)),false)
    private val metadata=TaskCatalogFixture.metadata.copy(id="farrowing",kind=ProductionTaskKind.FARROWING,status=ProductionTaskStatus.PLANNED,
        batch=TaskCatalogFixture.metadata.batch.copy(id="target"),pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id,locationCode=pig.locationCode)))
    private fun counts(n:Int)=farrowingCounts(listOf(PigletCount(FarrowingPigletType.HEALTHY,n)))
    private fun join()=JoinFarrowingBatchInput(pig.id,"farrowing","target",null,pig.role,"NOT_IN_ESTRUS",pig.lastMatingAt,pig.lastFarrowingAt,
        pig.locationCode,pig.location?.unitId,mating,pregnancyMatingDay(mating),false,boar.id,at)
    private fun joined(n:Int=0):FarrowingQuickContext {
        val row=FarrowingPig(pig.id,"001",null,false,TaskPigLocation(pig.locationCode,pig.location?.unitId,null,null),
            FarrowingResult(if(n==0)FarrowingStatus.NOT_FARROWING else FarrowingStatus.FARROWING,false,0,0,n,null,null,mating,null,null,null,emptyList(),counts(n),emptyList()))
        return FarrowingQuickContext(metadata,FarrowingTask("farrowing",lease.scope.farmId,"target","PLANNED",listOf(row)),pig.copy(currentBatchId="target"))
    }
    private fun recorded(before:FarrowingQuickContext,input:RecordFarrowingInput):FarrowingQuickContext {
        val row=requireNotNull(before.row);val result=requireNotNull(row.result)
        return before.copy(metadata=before.metadata.copy(status=ProductionTaskStatus.RUNNING),task=before.task.copy(status="RUNNING",pigs=listOf(row.copy(result=result.copy(
            status=FarrowingStatus.FARROWING,counts=input.counts,noIdentityCount=farrowingTotal(input.counts),firstAt=input.occurredAt,lastAt=input.occurredAt,
            records=listOf(FarrowingRecord(1,farrowingTotal(input.counts),0,input.occurredAt,"operator")))))))
    }
    private fun quick(facts:()->FarrowingQuickContext)=FarrowingQuickCallbacks({_,_->facts()},{_,_->error("Not expected")},{_,_->emptyList()},{_,_,_->})
    private fun ui(saved:MutableList<FarrowingEntryDraft>)=FarrowingEntryCallbacks(
        context={FarrowingEntryContext(pig,null)},batches={BatchPage(BatchRequest.active(),listOf(target,target.copy(id="open-mating",serial="Open mating",tasks=target.tasks.map{if(it.kind==ProductionTaskKind.MATING)it.copy(status=ProductionTaskStatus.RUNNING)else it}),
            target.copy(id="ambiguous",serial="Ambiguous",tasks=target.tasks+target.tasks.last().copy(id="farrowing-2"))),false)},
        boars={PigProfilePage(PigProfileRequest(),listOf(boar),1)},findBoar={null},save={_,draft->saved+=draft;FarrowingEntryResult("join",CommandStatus.QUEUED,join(),"record",CommandStatus.QUEUED,draft.counts)},load={_,_->null},cancel={_,_->})
    @Test fun genericEntryRequiresBatchVerifiedDateBoarAndBirthCounts() {
        val saved=mutableListOf<FarrowingEntryDraft>()
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,emptyList(),farrowingQuick=quick{joined()},farrowingEntry=ui(saved))}}
        compose.onNodeWithTag("production-record-farrowing").performClick()
        compose.onNodeWithTag("farrowing-entry-save").assertIsNotEnabled()
        compose.onNodeWithTag("farrowing-entry-batch").performClick()
        compose.onNodeWithText(androidContext.getString(R.string.connected_batch,"Open mating")).assertDoesNotExist()
        compose.onNodeWithText(androidContext.getString(R.string.connected_batch,"Ambiguous")).assertDoesNotExist()
        compose.onNodeWithText(androidContext.getString(R.string.connected_batch,"F-001")).performClick()
        compose.onNodeWithText(androidContext.getString(R.string.pregrecord_confirm_date)).performScrollTo().performClick()
        compose.onNodeWithTag("farrowing-entry-boar").performScrollTo().performClick()
        compose.onNodeWithText("Boar-12").performClick()
        compose.onNodeWithContentDescription(androidContext.getString(R.string.inspection_count_increase,androidContext.getString(R.string.fq_healthy))).performScrollTo().performClick()
        compose.onNodeWithTag("farrowing-entry-save").performScrollTo().performClick()
        compose.waitForIdle()
        compose.runOnIdle{assertEquals("target",saved.single().batchId);assertEquals("boar",saved.single().boarId);assertEquals(mating,saved.single().matingAt);assertEquals(counts(1),saved.single().counts)}
    }
    @Test fun existingPlannedTaskOpensQuickFormWithoutJoiningAgain() {
        val callback=ui(mutableListOf()).copy(context={FarrowingEntryContext(joined().pig,target)})
        val shown=joined().pig.copy(productionStatus="LACTATING",breederProductionStatus="LACTATING",
            batch=PigProfileBatch("target","F-001","STARTED",null,listOf(PigBatchTask("farrowing","FARROWING","PLANNED"))))
        compose.setContent{SentriAppTheme{InspectionProductionActions(shown,emptyList(),farrowingQuick=quick{joined()},farrowingEntry=callback)}}
        compose.onNodeWithTag("production-record-farrowing").performClick()
        compose.onNodeWithTag("farrowing-save").assertExists()
        compose.onNodeWithTag("farrowing-entry-save").assertDoesNotExist()
        compose.onNodeWithContentDescription(androidContext.getString(R.string.inspection_count_increase,androidContext.getString(R.string.fq_healthy))).performScrollTo().performClick()
        compose.onNodeWithTag("farrowing-save").assertIsEnabled()
    }
    @Test fun bothIntentionsRollbackTogetherAndOldQuickPayloadsStillDecode() {
        val name="entry-atomic-${UUID.randomUUID()}"
        try{SqliteCommandQueue(androidContext,name).use{q->
            q.writableDatabase.execSQL("CREATE TRIGGER fail_entry BEFORE INSERT ON commands WHEN NEW.operation_id LIKE '%:record' BEGIN SELECT RAISE(ABORT,'test interruption'); END")
            assertTrue(runCatching{q.enqueueFarrowingEntry(lease.scope,"entry",join(),counts(3),emptySet(),1)}.isFailure)
            assertTrue(q.list(lease.scope).isEmpty())
            q.writableDatabase.execSQL("DROP TRIGGER fail_entry")
            val pair=q.enqueueFarrowingEntry(lease.scope,"entry",join(),counts(3),emptySet(),1)
            assertEquals(pair,q.enqueueFarrowingEntry(lease.scope,"entry",join(),counts(3),emptySet(),1))
            assertEquals(2,pair.size);assertTrue(pair.first().record.id in pair.last().record.dependsOn)
            pair.forEach{assertEquals(it.input,CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,CommandPayloadCodec.encode(it.input)))}
            val old=RecordFarrowingInput("farrowing",pig.id,"target",pig.role,pig.locationCode,pig.location?.unitId,at,counts(3),false,farrowingObservation(requireNotNull(joined().row)))
            val json=JSONObject(CommandPayloadCodec.encode(old));json.getJSONObject("input").remove("join")
            assertEquals(old,CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,json.toString()))
            assertEquals(2,q.cancelFarrowingEntry(lease.scope,pair.first().record.operationId,pig.id,2))
        }}finally{androidContext.deleteDatabase(name)}
    }
    @Test fun offlineJoinThenRecordReopensAndDoesNotRepeatTheJoin()=runBlocking{
        val name="entry-write-${UUID.randomUUID()}";var online=false;var joins=0;var records=0;var after=joined()
        try{
            SqliteCommandQueue(androidContext,name).use{it.enqueueFarrowingEntry(lease.scope,"entry",join(),counts(3),emptySet(),1)}
            SqliteCommandQueue(androidContext,name).use{q->
                val entry=entrySync(q,{joins++;CommandOutcome.Success("accepted")},{after},{online})
                val quick=FarrowingQuickSync(q,FarrowingQuickGateway{command->records++;after=recorded(after,command.input as RecordFarrowingInput);CommandOutcome.Success("accepted")},{_,_,_->after},{},{QueueContext(lease.scope,lease.revision,true,online)})
                quick.sync(lease);entry.sync(lease);assertEquals(0,joins);assertEquals(0,records)
                online=true;entry.sync(lease);quick.sync(lease)
                assertEquals(1,joins);assertEquals(1,records);assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.SYNCED})
                assertEquals(counts(3),after.row?.result?.counts)
                entry.sync(lease);quick.sync(lease);assertEquals(1,joins);assertEquals(1,records)
                assertTrue(runCatching{q.cancelFarrowingEntry(lease.scope,q.list(lease.scope).first().record.operationId,pig.id,5)}.isFailure)
            }
        }finally{androidContext.deleteDatabase(name)}
    }
    private fun entrySync(q:SqliteCommandQueue,send:suspend(QueuedCommand)->CommandOutcome,after:suspend()->FarrowingQuickContext,
        online:()->Boolean={true},target:ProductionBatch=this.target)=FarrowingEntrySync(q,FarrowingEntryGateway(send),{_,_->FarrowingEntryContext(pig,null)},
        {_,_->target},{_,_->boar},{_,_->after()},{},{QueueContext(lease.scope,lease.revision,true,online())})
    @Test fun acceptedJoinSurvivesProjectionDelayAndOnlyTheRecordCanBeCancelled()=runBlocking{
        val name="entry-accepted-${UUID.randomUUID()}";var joins=0
        try{
            SqliteCommandQueue(androidContext,name).use{q->
                q.enqueueFarrowingEntry(lease.scope,"entry",join(),counts(3),emptySet(),1)
                entrySync(q,{joins++;CommandOutcome.Success("accepted")},{throw ApiFailure.Network()}).sync(lease)
                assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).first().record.status);assertNotNull(q.list(lease.scope).first().receipt)
            }
            SqliteCommandQueue(androidContext,name).use{q->
                entrySync(q,{joins++;error("No replay")},{joined()}).sync(lease)
                val pair=q.list(lease.scope)
                assertEquals(1,joins);assertEquals(CommandStatus.SYNCED,pair.first().record.status)
                FarrowingQuickSync(q,FarrowingQuickGateway{CommandOutcome.Rejected("SIMULATED")},{_,_,_->joined()},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.FAILED,q.list(lease.scope).last().record.status)
                assertTrue(runCatching{q.cancelFarrowingEntry(lease.scope,pair.first().record.operationId,pig.id,5)}.isFailure)
                assertEquals(1,q.cancelFarrowingBranch(lease.scope,pair.last().record.operationId,"farrowing",pig.id,6))
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).first().record.status)
            }
        }finally{androidContext.deleteDatabase(name)}
    }
    @Test fun missingJoinResponseKeepsBirthRecordBlockedEvenWithMatchingMembership()=runBlocking{
        val name="entry-lost-${UUID.randomUUID()}";var joins=0;var records=0
        try{SqliteCommandQueue(androidContext,name).use{q->
            q.enqueueFarrowingEntry(lease.scope,"entry",join(),counts(3),emptySet(),1)
            val entry=entrySync(q,{joins++;throw ApiFailure.Network()},{joined()})
            val quick=FarrowingQuickSync(q,FarrowingQuickGateway{records++;error("Must wait")},{_,_,_->joined()},{},{QueueContext(lease.scope,lease.revision,true,true)})
            entry.sync(lease);quick.sync(lease);entry.sync(lease)
            assertEquals(1,joins);assertEquals(0,records);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).first().record.status)
            assertNull(q.list(lease.scope).first().receipt);assertEquals(CommandStatus.QUEUED,q.list(lease.scope).last().record.status)
        }}finally{androidContext.deleteDatabase(name)}
    }
    @Test fun changedDestinationAndBirthsEnteredByAnotherPersonNeverGetOverwritten()=runBlocking{
        for(changedBirths in listOf(false,true)){
            val name="entry-conflict-${UUID.randomUUID()}";var joins=0;var records=0
            try{SqliteCommandQueue(androidContext,name).use{q->
                q.enqueueFarrowingEntry(lease.scope,"entry",join(),counts(3),emptySet(),1)
                entrySync(q,{joins++;CommandOutcome.Success("accepted")},{joined(1)},target=if(changedBirths)target else target.copy(status=ProductionBatchStatus.COMPLETED)).sync(lease)
                FarrowingQuickSync(q,FarrowingQuickGateway{records++;error("Must not overwrite")},{_,_,_->joined(1)},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(0,records)
                val rows=q.list(lease.scope)
                assertEquals(if(changedBirths)1 else 0,joins)
                assertEquals(CommandStatus.CONFLICTED,if(changedBirths)rows.last().record.status else rows.first().record.status)
            }}finally{androidContext.deleteDatabase(name)}
        }
    }
    @Test fun actionValidatesFactsAndPublishesBothStepsWithPriorPigDependencies()=runBlocking{
        val name="entry-action-${UUID.randomUUID()}";val cacheName="entry-cache-${UUID.randomUUID()}"
        var current=pig
        try{SqliteSnapshotCache(androidContext,cacheName).use{cache->
            val profiles=PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest):PigProfilePage{
                val values=listOf(current,boar).filter{request.ids==null||it.id in requireNotNull(request.ids)}
                return PigProfilePage(request,values,if(request.includeCount)values.size else null)
            }},cache,{})
            val batches=ProductionAuxiliaryReads(object:ProductionAuxiliaryRemote by AuxiliaryFixture.remote(){override suspend fun batch(lease:ScopeLease,id:String)=target.takeIf{it.id==id}},cache,{})
            val catalog=TaskCatalogReads(TaskCatalogFixture.remote(),cache,{})
            val quick=FarrowingQuickReads(ProductionTaskReads(TaskRemote<FarrowingTask>{_,_->null},cache,ProductionTaskCodecs.farrowing,{}),catalog,profiles)
            val matingReads=MatingQuickReads(ProductionTaskReads(TaskRemote<MatingTask>{_,_->null},cache,ProductionTaskCodecs.mating,{}),catalog,profiles)
            val reads=FarrowingEntryReads(profiles,batches,quick,matingReads)
            SqliteCommandQueue(androidContext,name).use{q->
                val earlier=q.enqueue(lease.scope,"earlier",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,mating),emptySet(),1)
                val actions=FarrowingEntryActions(reads,q,{})
                val draft=FarrowingEntryDraft(target.id,mating,pregnancyMatingDay(mating),false,boar.id,counts(3))
                val saved=actions.save(lease,FarrowingEntryContext(pig,null),draft)
                assertEquals(3,q.list(lease.scope).size)
                assertTrue(earlier.record.id in q.list(lease.scope)[1].record.dependsOn)
                assertEquals(saved,actions.load(lease,pig.id,saved.joinOperationId))
                assertTrue(runCatching{actions.save(lease,FarrowingEntryContext(pig,null),draft)}.isFailure)
                actions.cancel(lease,pig.id,saved.joinOperationId)
                current=pig.copy(lifecycle="DEAD")
                assertTrue(runCatching{actions.save(lease,FarrowingEntryContext(pig,null),draft)}.isFailure)
            }
        }}finally{androidContext.deleteDatabase(name);androidContext.deleteDatabase(cacheName)}
    }
}
