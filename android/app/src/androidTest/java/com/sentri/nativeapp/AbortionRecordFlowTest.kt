package com.sentri.nativeapp

import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID

class AbortionRecordFlowTest {
    @get:Rule val compose = createComposeRule()
    private val androidContext get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val lease = PigProfileFixture.lease
    private val pig = PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",productionStatus="PREGNANT",breederProductionStatus="PREGNANT",semen=null)
    private val batch = AuxiliaryFixture.batch.copy(tasks=listOf(BatchTaskReference("task",ProductionTaskKind.PREGNANCY,ProductionTaskStatus.RUNNING,null)),isDefault=false)
    private val default = batch.copy(id="line-default",serial="Default",tasks=emptyList(),isDefault=true)
    private val facts get() = AbortionRecordContext(pig,batch,default)
    private fun input(pig:PigProfile=this.pig) = RecordAbortionInput(pig.id,"2026-11-01T04:00:00Z",AbortionCause.OTHER,"Observed cause",
        pig.currentBatchId,"line-default","line",setOf("task"),pig.role,"PREGNANT",pig.lastMatingAt,pig.lastFarrowingAt,pig.locationCode,pig.location?.unitId)
    private fun callbacks(saved:MutableList<AbortionRecordDraft>) = AbortionRecordCallbacks({facts},{_,draft->
        saved+=draft;AbortionRecordResult("local",CommandStatus.QUEUED,input().copy(cause=draft.cause,note=draft.note))
    },{_,_->null},{_,_->})
    @Test fun farrowingPageUsesTheSharedFormAndRejectsAnotherRoom() {
        val saved = mutableListOf<AbortionRecordDraft>()
        val row = FarrowingRoomRow(FarrowingPig(pig.id, pig.earTag, pig.earNotch, false,
            TaskPigLocation(pig.locationCode, pig.location?.unitId, null, null), null),
            FarrowingRoomStatus.AWAITING, null, 0, 0)
        var shownBatch by androidx.compose.runtime.mutableStateOf("unrelated-batch")
        compose.setContent {
            SentriAppTheme { FarrowingAbortionPage(row, "task", shownBatch, callbacks(saved), {}) }
        }
        compose.onNodeWithTag("abortion-cause").performClick()
        compose.onNodeWithTag("abortion-cause-FEED_ISSUE").performClick()
        compose.onNodeWithTag("production-abortion-save").assertIsNotEnabled()
        compose.runOnIdle { shownBatch = batch.id }
        compose.onNodeWithTag("production-abortion-save").performScrollTo().performClick()
        compose.runOnIdle { assertEquals(AbortionCause.FEED_ISSUE, saved.single().cause) }
        compose.onNodeWithText(androidContext.getString(R.string.arecord_queued)).assertIsDisplayed()
    }

    @Test fun roomAbortionCannotRaceLocalLitterRecordsAndRechecksRemoteLitterBeforeSend() = runBlocking {
        val name = "farrowing-abortion-${UUID.randomUUID()}"
        val scoped = input().copy(sourceFarrowingTaskId = "task")
        val visit = FarrowingVisitInput("task", pig.id, "baseline", FarrowingVisitDraft(1))
        val farrowingBatch = batch.copy(tasks = listOf(BatchTaskReference("task", ProductionTaskKind.FARROWING, ProductionTaskStatus.RUNNING, null)))
        try {
            SqliteCommandQueue(androidContext, name).use { queue ->
                val recorded = queue.enqueue(lease.scope, "visit", visit, emptySet(), 1)
                assertTrue(runCatching { queue.enqueue(lease.scope, "abort", scoped, emptySet(), 2) }.isFailure)
                queue.cancel(lease.scope, recorded.record.id, 3)
                queue.enqueue(lease.scope, "abort", scoped, emptySet(), 4)
                assertTrue(runCatching { queue.enqueue(lease.scope, "second-visit", visit, emptySet(), 5) }.isFailure)
                assertEquals(scoped, CommandPayloadCodec.decode(CommandPayloadCodec.VERSION, CommandPayloadCodec.encode(scoped)))
                var preflight = 0
                var sent = 0
                AbortionRecordSync(queue, AbortionRecordGateway { sent++; error("Unexpected send") },
                    read = { _, _ -> facts.copy(batch = farrowingBatch) }, after = { _, _ -> error("Unexpected readback") },
                    check = {}, context = { QueueContext(it.scope, it.revision, true, true) },
                    unopenedLitter = { _, command -> preflight++; assertEquals("task", command.sourceFarrowingTaskId); false }
                ).sync(lease)
                assertEquals(1, preflight)
                assertEquals(0, sent)
                assertEquals(CommandStatus.CONFLICTED, queue.list(lease.scope).single { it.record.operationId == "abort" }.record.status)
            }
        } finally { androidContext.deleteDatabase(name) }
    }

    @Test fun otherRequiresNoteAndChoosingAnotherCauseFoldsItAway() {
        val saved=mutableListOf<AbortionRecordDraft>()
        compose.setContent { SentriAppTheme { InspectionProductionActions(pig,emptyList(),abortionRecord=callbacks(saved)) } }
        compose.onNodeWithText(androidContext.getString(R.string.inspection_production_abortion)).performClick()
        compose.onNodeWithTag("production-abortion-save").assertIsNotEnabled()
        compose.onNodeWithTag("abortion-cause").performClick()
        compose.onNodeWithTag("abortion-cause-OTHER").performClick()
        compose.onNodeWithTag("production-abortion-save").assertIsNotEnabled()
        compose.onNodeWithTag("abortion-note").performScrollTo().performTextInput("Observed cause")
        compose.onNodeWithTag("production-abortion-save").assertIsEnabled()
        compose.onNodeWithTag("abortion-cause").performClick()
        compose.onNodeWithTag("abortion-cause-VIRAL_INFECTION").performClick()
        compose.onNodeWithTag("abortion-note").assertDoesNotExist()
        compose.onNodeWithTag("production-abortion-save").performScrollTo().performClick()
        compose.waitForIdle()
        compose.runOnIdle { assertEquals(AbortionCause.VIRAL_INFECTION,saved.single().cause);assertEquals("",saved.single().note) }
        compose.onNodeWithText(androidContext.getString(R.string.arecord_queued)).assertExists()
    }
    @Test fun abortionOnlyAppliesBeforeFarrowingAndAfterMating() {
        assertTrue(canRecordAbortion(pig));assertTrue(canRecordAbortion(pig.copy(breederProductionStatus="MATED",productionStatus="MATED")))
        for(other in listOf(pig.copy(role="PRODUCTION_BOAR"),pig.copy(sex="MALE"),pig.copy(lifecycle="DEAD"),
            pig.copy(breederProductionStatus="IN_ESTRUS",productionStatus="IN_ESTRUS"),pig.copy(productionStatus="LACTATING"),
            pig.copy(lastFarrowingAt="2026-10-20T00:00:00Z"))) assertFalse(canRecordAbortion(other))
        assertTrue(runCatching{AbortionRecordDraft(AbortionCause.OTHER," ")}.isFailure)
        assertFalse(facts.copy(defaultBatch=null).exitReady)
        assertFalse(facts.copy(defaultBatch=default.copy(isDefault=false)).exitReady)
        assertTrue(AbortionRecordContext(pig.copy(currentBatchId=null,batch=null),null,null).exitReady)
    }
    @Test fun localSavePersistsCauseTimeAndDependenciesAndRestoresAfterReopen() = runBlocking {
        val qName="abortion-queue-${UUID.randomUUID()}";val cacheName="abortion-cache-${UUID.randomUUID()}"
        var current=pig
        try {
            SqliteSnapshotCache(androidContext,cacheName).use { cache ->
                val remote=object:PigProfileRemote {
                    override suspend fun page(lease:ScopeLease,request:PigProfileRequest)=PigProfilePage(request,listOf(current),if(request.includeCount)1 else null)
                }
                val batchRemote=object:ProductionAuxiliaryRemote by AuxiliaryFixture.remote() {
                    override suspend fun batch(lease:ScopeLease,id:String)=listOf(batch,default).firstOrNull{it.id==id}
                }
                val reads=AbortionRecordReads(PigProfileReads(remote,cache,{}),ProductionAuxiliaryReads(batchRemote,cache,{}),TaskCatalogReads(TaskCatalogFixture.remote(),cache,{}))
                var op=""
                SqliteCommandQueue(androidContext,qName).use { queue ->
                    val before=queue.enqueue(lease.scope,"before",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,"2026-10-31T00:00:00Z"),emptySet(),1)
                    val actions=AbortionRecordActions(reads,queue,{})
                    val result=actions.save(lease,facts,AbortionRecordDraft(AbortionCause.OTHER,"Observed cause"));op=result.operationId
                    assertEquals(CommandStatus.QUEUED,result.status)
                    assertEquals("Observed cause",result.input.note)
                    assertTrue(before.record.id in queue.list(lease.scope).last().record.dependsOn)
                    assertEquals(result.input,CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,CommandPayloadCodec.encode(result.input)))
                    assertTrue(runCatching{actions.save(lease,facts,AbortionRecordDraft(AbortionCause.FEED_ISSUE))}.isFailure)
                }
                SqliteCommandQueue(androidContext,qName).use { queue ->
                    val actions=AbortionRecordActions(reads,queue,{})
                    val restored=requireNotNull(actions.load(lease,pig.id,op))
                    assertEquals("Observed cause",restored.input.note);assertEquals(setOf("task"),restored.input.streamIds)
                    actions.cancel(lease,pig.id,op);assertNull(actions.load(lease,pig.id,null))
                    current=pig.copy(currentBatchId=null,batch=null)
                    assertTrue(runCatching{actions.save(lease,facts,AbortionRecordDraft(AbortionCause.FEED_ISSUE))}.isFailure)
                }
            }
        } finally { androidContext.deleteDatabase(qName);androidContext.deleteDatabase(cacheName) }
    }
    @Test fun cancellationRefusesDependentsAndInflightCommands() {
        val name="abortion-cancel-${UUID.randomUUID()}"
        try { SqliteCommandQueue(androidContext,name).use { queue ->
            val first=queue.enqueue(lease.scope,"abortion",input(),emptySet(),1)
            val child=queue.enqueue(lease.scope,"child",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,"2026-11-02T00:00:00Z"),setOf(first.record.id),2)
            assertTrue(runCatching{queue.cancelAbortionRecord(lease.scope,"abortion",pig.id,3)}.isFailure)
            queue.cancel(lease.scope,child.record.id,4)
            assertNotNull(queue.claimOperations(QueueContext(lease.scope,lease.revision,true,true),5,setOf("RecordAbortionBatch")))
            assertTrue(runCatching{queue.cancelAbortionRecord(lease.scope,"abortion",pig.id,6)}.isFailure)
        } } finally { androidContext.deleteDatabase(name) }
    }
    @Test fun readbackRequiresBothEmptyMembershipAndDepartureFromOldStreams() = runBlocking {
        val name="abortion-readback-${UUID.randomUUID()}"
        var disabled=false
        val after=pig.copy(currentBatchId="line-default",productionStatus="NOT_IN_ESTRUS",breederProductionStatus="NOT_IN_ESTRUS",batch=null)
        try { SqliteSnapshotCache(androidContext,name).use { cache ->
            val remote=object:PigProfileRemote { override suspend fun page(lease:ScopeLease,request:PigProfileRequest)=PigProfilePage(request,listOf(after),if(request.includeCount)1 else null) }
            val taskRemote=object:TaskCatalogRemote by TaskCatalogFixture.remote() {
                override suspend fun metadata(lease:ScopeLease,id:String)=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.PREGNANCY,pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(disabled=disabled)))
            }
            val reads=AbortionRecordReads(PigProfileReads(remote,cache,{}),ProductionAuxiliaryReads(AuxiliaryFixture.remote(),cache,{}),TaskCatalogReads(taskRemote,cache,{}))
            val old=reads.after(lease,input());assertFalse(abortionReflected(input(),old.pig,old.streamsLeft))
            disabled=true
            val updated=reads.after(lease,input());assertTrue(abortionReflected(input(),updated.pig,updated.streamsLeft))
            assertFalse(abortionReflected(input(),updated.pig.copy(currentBatchId="batch"),true))
        } } finally { androidContext.deleteDatabase(name) }
    }
    @Test fun confirmedEventKeepsCauseBacklogWithoutBlockingLaterPigWork()=runBlocking {
        val name="abortion-sync-${UUID.randomUUID()}";var calls=0
        val empty=pig.copy(currentBatchId="line-default",productionStatus="NOT_IN_ESTRUS",breederProductionStatus="NOT_IN_ESTRUS",batch=null)
        try{SqliteCommandQueue(androidContext,name).use{q->
            q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=AbortionRecordSync(q,AbortionRecordGateway{calls++;CommandOutcome.Success("accepted")},{_,_->facts},{_,_->AbortionReadback(empty,true)},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease)
            assertEquals(1,calls);assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status)
            val pending=AbortionCauseBacklog(q,{}).pending(lease).single()
            assertEquals("Observed cause",pending.note);assertEquals(AbortionCause.OTHER,pending.cause)
            q.enqueue(lease.scope,"later",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,"2026-11-02T00:00:00Z"),emptySet(),3)
            assertNotNull(q.claimOperations(QueueContext(lease.scope,lease.revision,true,true),System.currentTimeMillis(),setOf("CheckEstrus")))
        }}finally{androidContext.deleteDatabase(name)}
    }
    @Test fun abortionAcceptanceReopensAndWaitsForActualStreamDeparture()=runBlocking {
        val name="abortion-accepted-${UUID.randomUUID()}";var calls=0
        val empty=pig.copy(currentBatchId="line-default",productionStatus="NOT_IN_ESTRUS",breederProductionStatus="NOT_IN_ESTRUS",batch=null)
        try{
            SqliteCommandQueue(androidContext,name).use{q->
                q.enqueue(lease.scope,"op",input(),emptySet(),1)
                AbortionRecordSync(q,AbortionRecordGateway{calls++;CommandOutcome.Success("accepted")},{_,_->facts},{_,_->AbortionReadback(empty,false)},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
            }
            SqliteCommandQueue(androidContext,name).use{q->
                AbortionRecordSync(q,AbortionRecordGateway{calls++;error("No replay")},{_,_->facts},{_,_->AbortionReadback(empty,true)},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
                assertEquals("Observed cause",AbortionCauseBacklog(q,{}).pending(lease).single().note)
            }
        }finally{androidContext.deleteDatabase(name)}
    }
    @Test fun abortionLostResponseDoesNotInferSuccessFromAnEmptySow()=runBlocking {
        val name="abortion-lost-${UUID.randomUUID()}";var calls=0
        val empty=pig.copy(currentBatchId="line-default",productionStatus="NOT_IN_ESTRUS",batch=null)
        try{SqliteCommandQueue(androidContext,name).use{q->
            q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=AbortionRecordSync(q,AbortionRecordGateway{calls++;throw com.sentri.nativeapp.network.ApiFailure.Network()},{_,_->facts},{_,_->AbortionReadback(empty,true)},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease)
            assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNull(q.list(lease.scope).single().receipt)
        }}finally{androidContext.deleteDatabase(name)}
    }
    @Test fun emptySowStillHasTheLocalCauseHistoryDoor() {
        val empty=pig.copy(currentBatchId="line-default",productionStatus="NOT_IN_ESTRUS",breederProductionStatus="NOT_IN_ESTRUS",batch=null)
        val saved=AbortionRecordResult("op",CommandStatus.SYNCED,input())
        val callbacks=AbortionRecordCallbacks({AbortionRecordContext(empty,default,default)},{_,_->error("Read only")},{_,_->saved},{_,_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(empty,emptyList(),abortionRecord=callbacks)}}
        compose.onNodeWithTag("production-abortion").performClick()
        compose.onNodeWithText(androidContext.getString(R.string.arecord_event_synced)).assertExists()
        compose.onNodeWithTag("production-abortion-save").assertIsNotEnabled()
        compose.onNodeWithTag("abortion-note").assertTextContains("Observed cause")
    }

}
