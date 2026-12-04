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

class BreederRoleFlowTest{
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(role="PIGLET",sex="FEMALE",earTag="Pig-1",semen=null)
    private val flags=listOf(BreederTaskFlag("nursery",ProductionTaskKind.NURSERY,"batch",false,false),BreederTaskFlag("fattening",ProductionTaskKind.FATTENING,"batch",false,false)).sortedBy{it.id}
    private val at="2026-11-02T03:00:00Z"
    private fun input(value:PigProfile=pig,newSex:PigletSex?=null)=ChangeBreederRoleInput(PigIdentityBaseline.from(value),value.sex,requireNotNull(breederAction(value.role)),newSex,flags,at)
    private fun context()=QueueContext(lease.scope,lease.revision,true,true)
    private fun facts(value:PigProfile=pig)=BreederRoleContext(value,flags)
    private fun after()=BreederRoleContext(pig.copy(role="BREEDER_GILT"),flags.map{it.copy(breeder=true)})
    @Test fun markRequiresExplicitMissingSexAndShowsRoleTransitionBeforeSave(){
        val unknown=pig.copy(sex=null);var saved:BreederRoleResult?=null;var current=facts(unknown)
        val cb=BreederRoleCallbacks({current},{shown,sex->BreederRoleResult("op",CommandStatus.QUEUED,input(shown.pig,sex)).also{saved=it}},{saved},{_,_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(unknown,emptyList(),breederRole=cb)}}
        compose.onNodeWithTag("production-breeder").performClick()
        compose.onNodeWithTag("breeder-save").assertIsNotEnabled()
        compose.onNodeWithTag("breeder-sex-FEMALE").performClick()
        compose.onNodeWithTag("breeder-save").performScrollTo().performClick();assertNull(saved)
        compose.onNodeWithText(ctx.getString(R.string.br_confirm_sex,ctx.getString(R.string.ph_female))).assertExists()
        compose.onNodeWithTag("breeder-confirm").performClick()
        compose.waitForIdle();assertEquals(PigletSex.FEMALE,saved!!.input.newSex);assertEquals("BREEDER_GILT",saved!!.input.expectedRole)
    }
    @Test fun existingBreederCanCancelAndMissingIdentityCannotMark(){
        val breeder=pig.copy(role="BREEDER_GILT");var saved:BreederRoleResult?=null
        val cb=BreederRoleCallbacks({facts(breeder)},{shown,sex->BreederRoleResult("op",CommandStatus.QUEUED,input(shown.pig,sex)).also{saved=it}},{saved},{_,_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(breeder,emptyList(),breederRole=cb)}}
        compose.onNodeWithTag("production-breeder").assertExists().performClick()
        compose.onNodeWithTag("breeder-save").performScrollTo().performClick()
        compose.onNodeWithText(ctx.getString(R.string.br_confirm_cancel,ctx.getString(R.string.biz_role_breeder_gilt),ctx.getString(R.string.biz_role_fattening))).assertExists()
        assertNull(saved);compose.onNodeWithTag("breeder-confirm").performClick();compose.waitForIdle()
        assertEquals(BreederRoleAction.CANCEL_TO_FATTENING,saved!!.input.action)
        assertEquals("FATTENING",saved!!.input.expectedRole)
        assertTrue(runCatching{input(pig.copy(earTag=null,earNotch=null))}.isFailure)
    }
    @Test fun offlineIdentityThenRoleUsesRealDependencyAndReadsAllGrowingTaskFlags()=runBlocking{
        val name="breeder-chain-${UUID.randomUUID()}";val cacheName="breeder-snap-${UUID.randomUUID()}"
        var current=pig.copy(earTag=null,earNotch=null);var offline=false
        try{SqliteCommandQueue(ctx,name).use{q->SqliteSnapshotCache(ctx,cacheName).use{cache->
            val profileReads=PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest):PigProfilePage{
                if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()
                return PigProfilePage(request,listOf(current),null)
            }},cache,{})
            val meta=flags.map{f->TaskCatalogFixture.metadata.copy(id=f.id,kind=f.kind,status=ProductionTaskStatus.PLANNED,pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id)),batch=TaskCatalogFixture.metadata.batch.copy(tasks=emptyList()))}
            val requests=mutableListOf<Int>()
            val catalog=TaskCatalogReads(object:TaskCatalogRemote{
                override suspend fun metadata(lease:ScopeLease,id:String)=meta.singleOrNull{it.id==id}
                override suspend fun page(lease:ScopeLease,request:TaskCatalogRequest):TaskCatalogPage{
                    if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()
                    requests+=request.offset;assertTrue(ProductionTaskStatus.PLANNED in request.statuses)
                    return TaskCatalogPage(request,meta.drop(request.offset).take(1),meta.size)
                }
            },cache,{})
            fun task(stage:GrowingStage,id:String)=GrowingTask(id,pig.farmId,"batch","PLANNED",stage,listOf(GrowingPig(pig.id,current.earTag,current.earNotch,false,TaskPigLocation(pig.locationCode,pig.location?.unitId,null,null),PigletSex.FEMALE,null,GrowingPigResult(true,false,requireNotNull(pig.locationCode)))),emptyList())
            val nursery=ProductionTaskReads(TaskRemote<GrowingTask>{_,id->if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()else task(GrowingStage.NURSERY,id)},cache,StageTaskCodecs.nursery,{})
            val fattening=ProductionTaskReads(TaskRemote<GrowingTask>{_,id->if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()else task(GrowingStage.FATTENING,id)},cache,StageTaskCodecs.fattening,{})
            val reads=BreederRoleReads(profileReads,catalog,nursery,fattening,q)
            reads.context(lease,pig.id);assertEquals(listOf(0,1),requests)
            val identity=EditPigIdentityInput(PigIdentityBaseline.from(current),PigIdentityNumbers.from(current).copy(tag="New-ID"),at)
            val parent=q.enqueue(lease.scope,"identity",identity,emptySet(),1)
            offline=true;val shown=reads.context(lease,pig.id);assertTrue(shown.cached);assertEquals("New-ID",shown.effectivePig.earTag)
            val saved=BreederRoleActions(reads,q,{}).save(lease,shown,null)
            val child=q.list(lease.scope).single{it.record.operationId==saved.operationId}
            assertEquals(setOf(parent.record.id),child.record.dependsOn);assertNull(q.claimOperations(context(),2,BreederRoleSync.operations))
            assertTrue(runCatching{q.cancelPigIdentity(lease.scope,pig.id,"identity",3)}.isFailure)
            current=current.copy(earTag="New-ID");offline=false
            // Before send the server still has the original identity; update it only at the fake gateway.
            current=current.copy(earTag=null)
            val realIdentitySync=PigIdentitySync(q,PigIdentityGateway{current=current.copy(earTag="New-ID");CommandOutcome.Success("ok")},{_,_->PigIdentityContext(current)},{},{context()},{_,_->true})
            realIdentitySync.sync(lease)
            var sent=false
            BreederRoleSync(q,BreederRoleGateway{sent=true;current=current.copy(role="BREEDER_GILT");CommandOutcome.Success("ok")},{_,_->BreederRoleContext(current,if(sent)flags.map{it.copy(breeder=true)}else flags)},{},{context()}).sync(lease)
            assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single{it.record.operationId==saved.operationId}.record.status)
            val actions=BreederRoleActions(reads,q,{})
            assertEquals(listOf(saved.operationId),actions.completed(lease,requireNotNull(pig.location?.unitId),setOf(pig.id)).map{it.operationId})
            assertTrue(actions.completed(lease,"other-unit",setOf(pig.id)).isEmpty())
            assertTrue(actions.completed(lease,requireNotNull(pig.location?.unitId),setOf("other-pig")).isEmpty())
        }}}finally{ctx.deleteDatabase(name);ctx.deleteDatabase(cacheName)}
    }
    @Test fun acceptedRoleWaitsForBothTaskFlagsAndRecoversWithoutReplay()=runBlocking{
        val name="breeder-recover-${UUID.randomUUID()}";var calls=0;var sent=false
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            BreederRoleSync(q,BreederRoleGateway{calls++;sent=true;CommandOutcome.Success("ok")},{_,_->if(sent)after().copy(flags=flags)else facts()},{},{context()}).sync(lease)
            assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
        }
            SqliteCommandQueue(ctx,name).use{q->BreederRoleSync(q,BreederRoleGateway{error("No replay")},{_,_->after()},{},{context()}).sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
            }
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun lostReplyCannotBeProvenByMatchingRoleAndChangedFlagsRefuseSend()=runBlocking{
        val name="breeder-lost-${UUID.randomUUID()}";var current=facts().copy(flags=emptyList());var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input().copy(flags=emptyList()),emptySet(),1)
            val sync=BreederRoleSync(q,BreederRoleGateway{calls++;current=after().copy(flags=emptyList());throw com.sentri.nativeapp.network.ApiFailure.Network()},{_,_->current},{},{context()})
            sync.sync(lease);sync.sync(lease);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNull(q.list(lease.scope).single().receipt)
            q.enqueue(lease.scope,"other",input(pig.copy(id="different")),emptySet(),2)
            BreederRoleSync(q,BreederRoleGateway{error("Changed flags must not send")},{_,id->facts(pig.copy(id=id)).copy(flags=emptyList())},{},{context()}).sync(lease)
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single{it.record.operationId=="other"}.record.status)
        }}finally{ctx.deleteDatabase(name)}
    }
}
