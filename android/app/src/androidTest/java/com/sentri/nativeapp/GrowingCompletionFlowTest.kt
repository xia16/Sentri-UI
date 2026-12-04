package com.sentri.nativeapp
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.math.BigDecimal
import java.util.UUID

class GrowingCompletionFlowTest{
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(role="PIGLET",sex="FEMALE",semen=null)
    private val at="2026-11-02T04:00:00Z"
    private fun task():GrowingTask{
        val loc=TaskPigLocation(pig.locationCode,pig.location?.unitId,"Unit 1","Pen 1")
        return GrowingTask("task",lease.scope.farmId,"batch","RUNNING",GrowingStage.NURSERY,listOf(
            GrowingPig(pig.id,pig.earTag,pig.earNotch,false,loc,PigletSex.FEMALE,null,GrowingPigResult(true,false,requireNotNull(pig.locationCode))),
            GrowingPig("other",null,"Other",false,TaskPigLocation("other-pen","other-unit","Unit 2","Pen 2"),PigletSex.MALE,null,GrowingPigResult(true,false,"other-pen"))),
            listOf(NurseryLocation(requireNotNull(pig.locationCode),at,null,null,1,BigDecimal.ZERO),NurseryLocation("other-pen",at,null,null,1,BigDecimal.ZERO)))
    }
    private fun facts(value:GrowingTask=task()):GrowingCompletionContext{
        val meta=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.valueOf(value.stage.name),pigs=value.pigs.map{TaskPigReference(it.id,it.disabled,it.earTag,it.earNotch,it.location.locationCode,null)})
        return GrowingCompletionContext(meta,value,false,true,0)
    }
    private fun input()=CompleteGrowingTaskInput(task(),facts().metadata.startedAt,at)
    private fun after()=facts(task().copy(status="COMPLETED")).let{it.copy(metadata=it.metadata.copy(status=ProductionTaskStatus.COMPLETED,endedAt=at))}
    private fun context()=QueueContext(lease.scope,lease.revision,true,true)
    @Test fun singlePigCheckOpensWholeTaskAndRequiresSeparateConfirmation(){
        var current=facts();var saved:GrowingCompletionResult?=null;var linked by mutableStateOf(listOf(current.metadata))
        val end=GrowingCompletionCallbacks({current},{shown->assertEquals(2,shown.pens.size);current=after();linked=emptyList();GrowingCompletionResult("op",CommandStatus.SYNCED,input()).also{saved=it}},{saved},{_,_->})
        val checks=GrowingQuickCallbacks({_,_->GrowingQuickContext(current.metadata,current.task,pig)},{_,_,_->error("Must not save a pen check")},{_,_->null},{_->},end)
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,linked,growingQuick=checks)}}
        compose.onNodeWithTag("production-task-task").performClick()
        compose.onNodeWithTag("growing-field-0").performScrollTo().performTextInput("99")
        compose.onNodeWithTag("growing-end-open").performScrollTo().performClick()
        compose.onNodeWithText(ctx.getString(R.string.ge_unsaved)).assertExists()
        compose.onNodeWithTag("growing-end-submit").assertDoesNotExist()
        compose.onNodeWithTag("growing-discard-before-end").performClick()
        compose.onNodeWithText(ctx.getString(R.string.ge_scope)).assertExists()
        compose.onNodeWithText("Unit 2 · Pen 2").assertExists()
        compose.onNodeWithTag("growing-end-submit").performScrollTo().performClick();assertNull(saved)
        compose.onNodeWithTag("growing-end-confirm").performClick();compose.waitForIdle()
        assertEquals(setOf(pig.id,"other"),saved!!.input.targetPigIds)
        compose.onNodeWithText(ctx.getString(R.string.ge_done)).assertExists()
    }
    @Test fun missingRemotePenReportCannotEnableEndEvenWhenCurrentPenWasChecked(){
        val current=facts(task().copy(locations=task().locations.take(1)))
        compose.setContent{SentriAppTheme{GrowingCompletionForm("task",GrowingCompletionCallbacks({current},{error("No ending")},{null},{_,_->}))}}
        compose.onNodeWithText(ctx.getString(R.string.ge_checked,1,2)).assertExists()
        compose.onNodeWithTag("growing-end-submit").assertIsNotEnabled()
    }
    @Test fun queuedEndingIsNeverSentByReconciliationAndAcceptanceRecoversReadOnly()=runBlocking{
        val name="growing-end-${UUID.randomUUID()}";var calls=0;var sent=false
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=GrowingCompletionSync(q,GrowingCompletionGateway{calls++;sent=true;CommandOutcome.Success("ok")},{_,_,_->facts()},{},{context()})
            sync.reconcile(lease);assertEquals(0,calls);assertEquals(CommandStatus.QUEUED,q.list(lease.scope).single().record.status)
            sync.sendConfirmed(lease,"op");assertTrue(sent);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
            assertNotNull(q.list(lease.scope).single().receipt)
        }
            SqliteCommandQueue(ctx,name).use{q->assertEquals(input(),q.list(lease.scope).single().input)
                GrowingCompletionSync(q,GrowingCompletionGateway{error("No replay")},{_,_,_->after()},{},{context()}).reconcile(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
            }
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun lostReplyCannotBeProvenByMatchingEndTime()=runBlocking{
        val name="growing-end-lost-${UUID.randomUUID()}";var current=facts();var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=GrowingCompletionSync(q,GrowingCompletionGateway{calls++;current=after();throw com.sentri.nativeapp.network.ApiFailure.Network()},{_,_,_->current},{},{context()})
            sync.sendConfirmed(lease,"op");sync.reconcile(lease);sync.sendConfirmed(lease,"op")
            assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNull(q.list(lease.scope).single().receipt)
        }}finally{ctx.deleteDatabase(name)}
    }
    @Test fun lateGlobalPigWriteExtendsBarrierAndMemberChangeRefusesSend()=runBlocking{
        val name="growing-end-barrier-${UUID.randomUUID()}";var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->val end=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val late=q.enqueue(lease.scope,"late",UpdatePigPropertyInput("other",remark="Changed"),emptySet(),2)
            val sync=GrowingCompletionSync(q,GrowingCompletionGateway{calls++;CommandOutcome.Success("ok")},{_,_,_->facts()},{},{context()})
            sync.sendConfirmed(lease,"op");sync.reconcile(lease);assertEquals(0,calls)
            assertEquals(setOf(late.record.id),q.list(lease.scope).single{it.record.id==end.record.id}.record.dependsOn)
            q.cancelGrowingCompletion(lease.scope,"task","op",3);q.cancel(lease.scope,late.record.id,4)
            q.enqueue(lease.scope,"new",input(),emptySet(),5)
            val moved=task().copy(pigs=task().pigs.map{if(it.id=="other")it.copy(location=it.location.copy(locationCode="moved"))else it})
            GrowingCompletionSync(q,GrowingCompletionGateway{error("Must refuse")},{_,_,_->facts(moved)},{},{context()}).sendConfirmed(lease,"new")
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single{it.record.operationId=="new"}.record.status)
        }}finally{ctx.deleteDatabase(name)}
    }
    @Test fun realReadsRequireNetworkAndAllRelatedLocalCommandsResolved()=runBlocking{
        val name="growing-end-read-${UUID.randomUUID()}";val cacheName="growing-end-cache-${UUID.randomUUID()}";var offline=false
        try{SqliteCommandQueue(ctx,name).use{q->SqliteSnapshotCache(ctx,cacheName).use{cache->
            val catalog=TaskCatalogReads(object:TaskCatalogRemote{
                override suspend fun metadata(lease:ScopeLease,id:String):TaskMetadata{if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network();return facts().metadata}
                override suspend fun page(lease:ScopeLease,request:TaskCatalogRequest)=error("No page needed")
            },cache,{})
            val remote=TaskRemote<GrowingTask>{_,_->if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()else task()}
            val nursery=ProductionTaskReads(remote,cache,StageTaskCodecs.nursery,{})
            val fattening=ProductionTaskReads(remote,cache,StageTaskCodecs.fattening,{})
            val reads=GrowingCompletionReads(nursery,fattening,catalog,q){context().copy(goodNetwork=!offline)}
            val actions=GrowingCompletionActions(reads,q,{})
            assertTrue(reads.context(lease,"task").ready)
            val finishing=facts(task().copy(stage=GrowingStage.FATTENING))
            assertTrue(finishing.ready)
            assertTrue(runCatching{actions.prepare(lease,finishing)}.isFailure)
            offline=true;val cached=reads.context(lease,"task");assertTrue(cached.cached);assertFalse(cached.ready)
            assertTrue(runCatching{actions.prepare(lease,cached)}.isFailure)
            offline=false;q.enqueue(lease.scope,"pending",UpdatePigPropertyInput("other",remark="Note"),emptySet(),1)
            assertEquals(1,reads.context(lease,"task").blocking)
            assertTrue(runCatching{actions.prepare(lease,reads.context(lease,"task"))}.isFailure)
        }}}finally{ctx.deleteDatabase(name);ctx.deleteDatabase(cacheName)}
    }
}
