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

class BatchMembershipFlowTest {
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(productionStatus="PREGNANT",breederProductionStatus="PREGNANT")
    private val origin=AuxiliaryFixture.batch.copy(isDefault=false)
    private val default=origin.copy(id="${origin.lineId}-default",serial="Default",isDefault=true,tasks=emptyList())
    private val destination=origin.copy(id="target",serial="Batch-000123",tasks=emptyList())
    private fun facts()=BatchMembershipContext(pig,origin,default)
    private fun input(leave:Boolean=false)=ChangeBatchMembershipInput(PigIdentityBaseline.from(pig),BatchMembershipTarget.from(if(leave)default else destination),if(leave)BatchMembershipAction.LEAVE else BatchMembershipAction.JOIN,origin.lineId,"2026-11-03T03:00:00Z")
    private fun after(value:ChangeBatchMembershipInput=input())=BatchMembershipContext(pig.copy(currentBatchId=value.target.id),if(value.action==BatchMembershipAction.LEAVE)default else destination,if(value.action==BatchMembershipAction.LEAVE)default else default)
    private fun context()=QueueContext(lease.scope,lease.revision,true,true)
    private fun sync(q:SqliteCommandQueue,gateway:BatchMembershipGateway,read:suspend(ScopeLease,String)->BatchMembershipContext,target:ProductionBatch=destination)=
        BatchMembershipSync(q,gateway,read,{},{context()},{_,_->target})
    @Test fun actionsConfirmBeforeSavingAndRemovalNamesDefaultDestination(){
        var result:BatchMembershipResult?=null
        val cb=BatchMembershipCallbacks({facts()},{offset->BatchPage(BatchRequest.active().copy(offset=offset),listOf(destination),false)},
            {_,target,removing->assertTrue(removing);assertEquals(default.id,target.id);BatchMembershipResult("op",CommandStatus.QUEUED,input(true)).also{result=it}}, {result},{_,_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,emptyList(),batchMembership=cb)}}
        compose.onNodeWithTag("production-batch").performClick()
        compose.onNodeWithTag("batch-membership-remove").performScrollTo().performClick()
        compose.onNodeWithTag("batch-membership-save").performScrollTo().performClick()
        compose.onNodeWithText(ctx.getString(R.string.bm_preserve)).assertExists();assertNull(result)
        compose.onNodeWithTag("batch-membership-confirm").performClick();compose.waitForIdle()
        assertEquals("PREGNANT",result!!.input.before.status)
        compose.onNodeWithTag("batch-membership-save").assertIsNotEnabled()
    }
    @Test fun payloadsPersistBothActionsAndPigDependencyWithStrictValues()=runBlocking{
        val name="membership-payload-${UUID.randomUUID()}"
        try{SqliteCommandQueue(ctx,name).use{q->
            val parent=q.enqueue(lease.scope,"parent",CheckEstrusInput("task",pig.id,EstrusStatus.IN_ESTRUS,null),emptySet(),1)
            for(leave in listOf(false,true))q.enqueue(lease.scope,"op-$leave",input(leave),setOf(parent.record.id),if(leave)3 else 2)
        }
            SqliteCommandQueue(ctx,name).use{q->
                assertEquals(listOf(input(),input(true)),q.list(lease.scope).filter{it.input is ChangeBatchMembershipInput}.map{it.input})
                assertTrue(q.list(lease.scope).filter{it.input is ChangeBatchMembershipInput}.all{it.record.dependsOn.size==1})
            }
            val encoded=CommandPayloadCodec.encode(input())
            assertTrue(runCatching{CommandPayloadCodec.decode(2,encoded.replace("\"default\":false","\"default\":\"false\""))}.isFailure)
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun offlineActionSaveUsesCachedFactsAndPreservesPigDependencies()=runBlocking{
        val db="membership-save-${UUID.randomUUID()}";val snapshots="membership-cache-${UUID.randomUUID()}";var offline=false
        try{SqliteSnapshotCache(ctx,snapshots).use{cache->
            val profiles=PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest):PigProfilePage{
                if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()
                return PigProfilePage(request,listOf(pig),null)
            }},cache,{})
            val remote=object:ProductionAuxiliaryRemote by AuxiliaryFixture.remote(){override suspend fun batch(lease:ScopeLease,id:String):ProductionBatch?{
                if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()
                return listOf(origin,default,destination).firstOrNull{it.id==id}
            }}
            val reads=BatchMembershipReads(profiles,ProductionAuxiliaryReads(remote,cache,{}))
            val shown=reads.context(lease,pig.id);reads.target(lease,destination.id);offline=true
            assertTrue(reads.context(lease,pig.id).cached)
            assertTrue(runCatching{reads.context(lease,pig.id,networkOnly=true)}.isFailure)
            SqliteCommandQueue(ctx,db).use{q->
                val parent=q.enqueue(lease.scope,"parent",CheckEstrusInput("task",pig.id,EstrusStatus.IN_ESTRUS,null),emptySet(),1)
                val actions=BatchMembershipActions(reads,q,{})
                val saved=actions.save(lease,shown,destination,false)
                assertEquals(CommandStatus.QUEUED,saved.status)
                assertEquals(setOf(parent.record.id),q.list(lease.scope).last().record.dependsOn)
                assertTrue(runCatching{actions.save(lease,shown,destination,false)}.isFailure)
            }
        }}finally{ctx.deleteDatabase(db);ctx.deleteDatabase(snapshots)}
    }
    @Test fun acceptedReplyRecoversAfterReopenWithoutReplayingOrLosingState()=runBlocking{
        val name="membership-accepted-${UUID.randomUUID()}";var sent=false;var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            sync(q,BatchMembershipGateway{calls++;sent=true;CommandOutcome.Success("ok")},{_,_->if(sent)throw com.sentri.nativeapp.network.ApiFailure.Network()else facts()}).sync(lease)
            assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
        }
            SqliteCommandQueue(ctx,name).use{q->
                sync(q,BatchMembershipGateway{error("No replay")},{_,_->after()}).sync(lease)
                assertEquals(1,calls);assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status)
                assertTrue(BatchMembershipReceipt.decode(requireNotNull(q.list(lease.scope).single().receipt)).confirmed)
            }
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun lostReplyIsNotProvedByLaterMatchingBatch()=runBlocking{
        val name="membership-lost-${UUID.randomUUID()}";var sent=false;var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val runner=sync(q,BatchMembershipGateway{calls++;sent=true;throw com.sentri.nativeapp.network.ApiFailure.Network()},{_,_->if(sent)after()else facts()})
            runner.sync(lease);runner.sync(lease);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNull(q.list(lease.scope).single().receipt)
            assertFalse(batchMembershipMatches(input(),after().copy(pig=after().pig.copy(productionStatus="LACTATING"))))
        }}finally{ctx.deleteDatabase(name)}
    }
    @Test fun changedTargetStopsSendAndDependentPigOperationPreventsCancellation()=runBlocking{
        val name="membership-conflict-${UUID.randomUUID()}"
        try{SqliteCommandQueue(ctx,name).use{q->val original=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            sync(q,BatchMembershipGateway{error("No mutation")},{_,_->facts()},destination.copy(status=ProductionBatchStatus.COMPLETED)).sync(lease)
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            val child=q.enqueue(lease.scope,"child",CheckEstrusInput("task",pig.id,EstrusStatus.IN_ESTRUS,null),setOf(original.record.id),2)
            assertTrue(runCatching{q.cancelBatchMembership(lease.scope,pig.id,"op",3)}.isFailure)
            q.cancel(lease.scope,child.record.id,4);q.cancelBatchMembership(lease.scope,pig.id,"op",5)
            assertEquals(CommandStatus.CANCELLED,q.list(lease.scope).first().record.status)
        }}finally{ctx.deleteDatabase(name)}
    }
}
