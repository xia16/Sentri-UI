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

class PigIdentityFlowTest {
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(earTag="Original-Tag")
    private fun input()=EditPigIdentityInput(PigIdentityBaseline.from(pig),PigIdentityNumbers.from(pig).copy(tag="New-Tag:1"),"2026-11-02T02:00:00Z")
    private fun after()=PigIdentityContext(pig.copy(earTag=input().next.tag))
    private fun context()=QueueContext(lease.scope,lease.revision,true,true)
    @Test fun actionsFormRequiresChangedNumbersAndConfirmsRolePreservation(){
        var result:PigIdentityResult?=null;var facts=PigIdentityContext(pig)
        val callbacks=PigIdentityCallbacks({facts},{shown,next->
            val value=EditPigIdentityInput(PigIdentityBaseline.from(shown.pig),next,input().occurredAt)
            facts=PigIdentityContext(pig.copy(earTag=next.tag));PigIdentityResult("op",CommandStatus.SYNCED,value).also{result=it}
        },{result},{_,_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,emptyList(),pigIdentity=callbacks)}}
        compose.onNodeWithTag("production-identity").performClick()
        compose.onNodeWithTag("identity-save").assertIsNotEnabled()
        compose.onNodeWithTag("identity-field-0").performTextClearance()
        compose.onNodeWithText(ctx.getString(R.string.pi_no_clear)).assertExists()
        compose.onNodeWithTag("identity-save").assertIsNotEnabled()
        compose.onNodeWithTag("identity-field-0").performTextInput("New-Tag:1")
        compose.onNodeWithTag("identity-save").performScrollTo().performClick()
        compose.onNodeWithText(ctx.getString(R.string.pi_preserve)).assertExists()
        assertNull(result)
        compose.onNodeWithTag("identity-confirm").performClick()
        compose.waitForIdle();assertEquals("New-Tag:1",result!!.input.next.tag)
        assertEquals(pig.role,facts.pig.role);assertEquals(pig.currentBatchId,facts.pig.currentBatchId);assertEquals(pig.productionStatus,facts.pig.productionStatus)
    }
    @Test fun capturedNumbersFillOnlyTheirDraftFieldsUntilFinalConfirmation(){
        var result:PigIdentityResult?=null
        val callbacks=PigIdentityCallbacks({PigIdentityContext(pig)},{shown,next->
            PigIdentityResult("op",CommandStatus.QUEUED,EditPigIdentityInput(PigIdentityBaseline.from(shown.pig),next,input().occurredAt)).also{result=it}
        },{result},{_,_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,emptyList(),pigIdentity=callbacks)}}
        compose.onNodeWithTag("production-identity").performClick()
        val codes=listOf("000-Tag", "Notch:01", "000-EXT", "Breeder:02")
        codes.forEachIndexed{i,code->
            compose.onNodeWithTag("identity-scan-$i").performScrollTo().performClick()
            compose.onNodeWithTag("identity-capture-code").performTextInput(" $code ")
            compose.onNodeWithTag("identity-capture-capture").performClick()
            compose.onNodeWithTag("identity-field-$i").assertTextContains(code)
            assertNull(result)
        }
        compose.onNodeWithTag("identity-save").performScrollTo().performClick()
        assertNull(result)
        compose.onNodeWithTag("identity-confirm").performClick()
        compose.waitForIdle()
        assertEquals(codes,result!!.input.next.values())
        assertEquals(PigIdentityBaseline.from(pig),result!!.input.before)
        compose.onNodeWithTag("identity-scan-0").assertIsNotEnabled()
    }
    @Test fun cancellingCaptureKeepsOriginalNumberAndOversizedInputCannotContinue(){
        val callbacks=PigIdentityCallbacks({PigIdentityContext(pig)},{_,_->error("No save")},{null},{_,_->})
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,emptyList(),pigIdentity=callbacks)}}
        compose.onNodeWithTag("production-identity").performClick()
        compose.onNodeWithTag("identity-scan-0").performScrollTo().performClick()
        compose.onNodeWithTag("identity-capture-code").performTextInput("x".repeat(129))
        compose.onNodeWithTag("identity-capture-capture").assertIsNotEnabled()
        compose.onAllNodesWithContentDescription(ctx.getString(R.string.home_close)).onLast().performClick()
        compose.onNodeWithTag("identity-field-0").assertTextContains("Original-Tag")
        compose.onNodeWithTag("identity-save").assertIsNotEnabled()
    }
    @Test fun offlineSavePersistsOriginalNumbersTimeAndPigDependencies()=runBlocking{
        val name="identity-save-${UUID.randomUUID()}";val snapshots="identity-cache-${UUID.randomUUID()}";var offline=false
        try{SqliteSnapshotCache(ctx,snapshots).use{cache->
            val reads=PigIdentityReads(PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest):PigProfilePage{
                if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()
                return PigProfilePage(request,listOf(pig),null)
            }},cache,{}))
            val shown=reads.context(lease,pig.id);offline=true
            assertTrue(reads.context(lease,pig.id).cached)
            var expected:EditPigIdentityInput?=null
            SqliteCommandQueue(ctx,name).use{q->
                val parent=q.enqueue(lease.scope,"parent",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,null),emptySet(),1)
                val actions=PigIdentityActions(reads,q,{})
                val saved=actions.save(lease,shown,input().next);expected=saved.input
                assertEquals(setOf(parent.record.id),q.list(lease.scope).single{it.input is EditPigIdentityInput}.record.dependsOn)
                assertEquals(PigIdentityBaseline.from(pig),saved.input.before)
                assertTrue(runCatching{actions.save(lease,shown,input().next)}.isFailure)
            }
            SqliteCommandQueue(ctx,name).use{q->assertEquals(expected,q.list(lease.scope).single{it.input is EditPigIdentityInput}.input)}
        }}finally{ctx.deleteDatabase(name);ctx.deleteDatabase(snapshots)}
    }
    @Test fun knownAcceptanceSurvivesReopenAndOnlyReadsBack()=runBlocking{
        val name="identity-accept-${UUID.randomUUID()}";var sent=false;var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            PigIdentitySync(q,PigIdentityGateway{calls++;sent=true;CommandOutcome.Success("ok")},{_,_->if(sent)throw com.sentri.nativeapp.network.ApiFailure.Network()else PigIdentityContext(pig)},{},{context()},{_,_->true}).sync(lease)
            assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
        }
            SqliteCommandQueue(ctx,name).use{q->
                val sync=PigIdentitySync(q,PigIdentityGateway{error("No replay")},{_,_->after()},{},{context()},{_,_->error("No new probe")})
                sync.sync(lease);assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
                assertTrue(PigIdentityReceipt.decode(requireNotNull(q.list(lease.scope).single().receipt)).confirmed)
            }
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun lostReplyIsNotProvedByMatchingNumbersAndUnrelatedRoleChangesAreRejected()=runBlocking{
        val name="identity-lost-${UUID.randomUUID()}";var current=PigIdentityContext(pig);var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=PigIdentitySync(q,PigIdentityGateway{calls++;current=after();throw com.sentri.nativeapp.network.ApiFailure.Network()},{_,_->current},{},{context()},{_,_->true})
            sync.sync(lease);sync.sync(lease);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
            assertNull(q.list(lease.scope).single().receipt)
            assertFalse(pigIdentityMatches(input(),after().copy(pig=after().pig.copy(role="FATTENING"))))
            assertFalse(pigIdentityMatches(input(),after().copy(pig=after().pig.copy(currentBatchId="different"))))
        }}finally{ctx.deleteDatabase(name)}
    }
    @Test fun duplicateOrChangedBaselineRefusesSendAndDependentsPreventCancellation()=runBlocking{
        val name="identity-conflict-${UUID.randomUUID()}"
        try{SqliteCommandQueue(ctx,name).use{q->val original=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            PigIdentitySync(q,PigIdentityGateway{error("Must not send")},{_,_->PigIdentityContext(pig)},{},{context()},{_,_->false}).sync(lease)
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            val child=q.enqueue(lease.scope,"child",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,null),setOf(original.record.id),2)
            assertTrue(runCatching{q.cancelPigIdentity(lease.scope,pig.id,"op",3)}.isFailure)
            q.cancel(lease.scope,child.record.id,4);q.cancelPigIdentity(lease.scope,pig.id,"op",5)
            q.enqueue(lease.scope,"new",input(),emptySet(),6)
            PigIdentitySync(q,PigIdentityGateway{error("Must not send")},{_,_->PigIdentityContext(pig.copy(earTag="Changed elsewhere"))},{},{context()},{_,_->true}).sync(lease)
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single{it.record.operationId=="new"}.record.status)
        }}finally{ctx.deleteDatabase(name)}
    }
}
