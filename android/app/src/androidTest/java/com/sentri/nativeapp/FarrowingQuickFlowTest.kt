package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.ui.Modifier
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

class FarrowingQuickFlowTest {
    @get:Rule val compose=createComposeRule()
    private val androidContext get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",semen=null)
    private val metadata=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.FARROWING,pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id,locationCode=pig.locationCode)))
    private fun counts(n:Int)=farrowingCounts(listOf(PigletCount(FarrowingPigletType.HEALTHY,n)))
    private fun row(n:Int=0)=FarrowingPig(pig.id,"001",null,false,TaskPigLocation(pig.locationCode,pig.location?.unitId,null,null),
        FarrowingResult(if(n==0)FarrowingStatus.NOT_FARROWING else FarrowingStatus.FARROWING,false,0,0,n,null,null,null,null,null,null,emptyList(),counts(n),emptyList()))
    private fun facts(row:FarrowingPig=row())=FarrowingQuickContext(metadata,FarrowingTask(metadata.id,lease.scope.farmId,"batch","RUNNING",listOf(row)),pig)
    private fun input(n:Int=2,finish:Boolean=false,previous:String?=null,baseline:FarrowingObservation=farrowingObservation(row()))=
        RecordFarrowingInput(metadata.id,pig.id,"batch",pig.role,pig.locationCode,pig.location?.unitId,"2026-11-01T08:00:00Z",counts(n),finish,baseline,previous)
    private fun updated(before:FarrowingQuickContext,input:RecordFarrowingInput):FarrowingQuickContext {
        val old=requireNotNull(before.row);val result=requireNotNull(old.result)
        val next=result.copy(status=if(input.completed)FarrowingStatus.COMPLETED else FarrowingStatus.FARROWING,counts=input.counts,
            noIdentityCount=farrowingTotal(input.counts),firstAt=result.firstAt?:input.occurredAt,lastAt=input.occurredAt,
            records=result.records+FarrowingRecord((result.records.maxOfOrNull{it.id}?:0)+1,farrowingTotal(input.counts),0,input.occurredAt,"operator"))
        return before.copy(task=before.task.copy(pigs=listOf(old.copy(result=next))))
    }
    private fun callback(local:MutableList<FarrowingQuickResult>,saved:MutableList<FarrowingQuickDraft>)=FarrowingQuickCallbacks({_,_->facts()},{_,draft->
        saved+=draft;FarrowingQuickResult("local-${saved.size}",CommandStatus.QUEUED,input(draft.counts.first().count,draft.completed)).also{local+=it}
    },{_,_->local.toList()},{_,_,_->})
    @Test fun actionsSaveCountsBeforeOfferingAnExplicitFinish() {
        val saved=mutableListOf<FarrowingQuickDraft>();val local=mutableListOf<FarrowingQuickResult>()
        compose.setContent { SentriAppTheme { InspectionProductionActions(pig,listOf(metadata),farrowingQuick=callback(local,saved)) } }
        compose.onNodeWithText(androidContext.getString(R.string.home_task_farrowing)).performClick()
        compose.onNodeWithTag("farrowing-save").assertIsNotEnabled()
        compose.onNodeWithTag("farrowing-finish").assertIsNotEnabled()
        compose.onNodeWithContentDescription(androidContext.getString(R.string.inspection_count_increase,androidContext.getString(R.string.fq_healthy))).performScrollTo().performClick()
        compose.onNodeWithTag("farrowing-save").performScrollTo().performClick()
        compose.waitForIdle()
        compose.onNodeWithTag("farrowing-finish").performScrollTo().performClick()
        compose.onNodeWithTag("farrowing-confirm-finish").performClick()
        compose.waitForIdle()
        compose.runOnIdle { assertEquals(2,saved.size);assertFalse(saved.first().completed);assertTrue(saved.last().completed);assertEquals(counts(1),saved.last().counts) }
    }
    @Test fun pigRecordCurrentTasksUsesTheSameFarrowingForm() {
        compose.setContent { SentriAppTheme { Column(Modifier.verticalScroll(rememberScrollState())) { InspectionPigRecord(pig,listOf(metadata),{},farrowingQuick=callback(mutableListOf(),mutableListOf())) } } }
        compose.onNodeWithText(androidContext.getString(R.string.home_task_farrowing)).performClick()
        compose.onNodeWithTag("farrowing-save").assertExists()
    }
    @Test fun offlineSnapshotsTwoThenFiveThenFinishStayOrderedAcrossReopen() = runBlocking {
        val name="farrowing-sequence-${UUID.randomUUID()}";val cacheName="farrowing-cache-${UUID.randomUUID()}"
        var remote=facts();var online=false;var calls=0
        try { SqliteSnapshotCache(androidContext,cacheName).use { cache ->
            val profiles=PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest)=PigProfilePage(request,listOf(pig),if(request.includeCount)1 else null)},cache,{})
            val catalog=TaskCatalogReads(object:TaskCatalogRemote by TaskCatalogFixture.remote(){override suspend fun metadata(lease:ScopeLease,id:String)=metadata},cache,{})
            val tasks=ProductionTaskReads(TaskRemote<FarrowingTask>{_,_->remote.task},cache,ProductionTaskCodecs.farrowing,{})
            val reads=FarrowingQuickReads(tasks,catalog,profiles)
            SqliteCommandQueue(androidContext,name).use { q ->
                val actions=FarrowingQuickActions(reads,q,{})
                val first=actions.save(lease,remote,FarrowingQuickDraft(counts(2)))
                val second=actions.save(lease,remote,FarrowingQuickDraft(counts(5)))
                val finish=actions.save(lease,remote,FarrowingQuickDraft(counts(5),true))
                assertEquals(first.operationId,second.input.previousOperation);assertEquals(second.operationId,finish.input.previousOperation)
                assertTrue(runCatching{actions.save(lease,remote,FarrowingQuickDraft(counts(6)))}.isFailure)
                q.list(lease.scope).forEach { assertEquals(it.input,CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,CommandPayloadCodec.encode(it.input))) }
            }
            SqliteCommandQueue(androidContext,name).use { q ->
                val gateway=FarrowingQuickGateway { command -> calls++;remote=updated(remote,command.input as RecordFarrowingInput);CommandOutcome.Success("ok") }
                val sync=FarrowingQuickSync(q,gateway,{_,_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,online)})
                sync.sync(lease);assertEquals(0,calls)
                online=true;sync.sync(lease)
                assertEquals(3,calls);assertEquals(5,farrowingTotal(requireNotNull(remote.row?.result).counts));assertEquals(FarrowingStatus.COMPLETED,remote.row?.result?.status)
                assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.SYNCED})
                sync.sync(lease);assertEquals(3,calls)
            }
        } } finally { androidContext.deleteDatabase(name);androidContext.deleteDatabase(cacheName) }
    }
    @Test fun acceptedWriteRecoversAfterDelayedProjectionWithoutSendingAgain() = runBlocking {
        val name="farrowing-accepted-${UUID.randomUUID()}";var remote=facts();var calls=0
        try {
            SqliteCommandQueue(androidContext,name).use { q ->
                q.enqueue(lease.scope,"op",input(),emptySet(),1)
                val sync=FarrowingQuickSync(q,FarrowingQuickGateway{calls++;CommandOutcome.Success("ok")},{_,_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,true)})
                sync.sync(lease)
                assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
            }
            remote=updated(remote,input())
            SqliteCommandQueue(androidContext,name).use { q ->
                FarrowingQuickSync(q,FarrowingQuickGateway{calls++;error("No replay")},{_,_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
            }
        } finally { androidContext.deleteDatabase(name) }
    }
    @Test fun lostSuccessResponseIsNotGuessedFromMatchingCounts() = runBlocking {
        val name="farrowing-lost-${UUID.randomUUID()}";var remote=facts();var calls=0
        try { SqliteCommandQueue(androidContext,name).use { q ->
            q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=FarrowingQuickSync(q,FarrowingQuickGateway{calls++;remote=updated(remote,input());throw ApiFailure.Network()},{_,_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease)
            assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNull(q.list(lease.scope).single().receipt)
        } } finally { androidContext.deleteDatabase(name) }
    }
    @Test fun changedCountsConflictBeforeSendingAndCancellationKeepsForeignDependents() = runBlocking {
        val name="farrowing-conflict-${UUID.randomUUID()}";var calls=0
        try { SqliteCommandQueue(androidContext,name).use { q ->
            val first=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            FarrowingQuickSync(q,FarrowingQuickGateway{calls++;CommandOutcome.Success("bad")},{_,_,_->facts(row(1))},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(0,calls);assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            val second=q.enqueue(lease.scope,"next",input(5,previous="op"),setOf(first.record.id),2)
            val foreign=q.enqueue(lease.scope,"foreign",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,"2026-11-02T00:00:00Z"),setOf(second.record.id),3)
            assertTrue(runCatching{q.cancelFarrowingBranch(lease.scope,"op",metadata.id,pig.id,4)}.isFailure)
            q.cancel(lease.scope,foreign.record.id,5)
            assertEquals(2,q.cancelFarrowingBranch(lease.scope,"op",metadata.id,pig.id,6))
            assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.CANCELLED})
        } } finally { androidContext.deleteDatabase(name) }
    }
}
