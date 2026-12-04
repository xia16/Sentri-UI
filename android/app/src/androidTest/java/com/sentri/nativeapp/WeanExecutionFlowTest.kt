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
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID
import java.math.BigDecimal

class WeanExecutionFlowTest {
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",productionStatus="LACTATING",lastLactationAt=null,semen=null)
    private val meta=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.LACTATION,pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id)),
        batch=TaskCatalogFixture.metadata.batch.copy(tasks=listOf(RelatedProductionTask("farrow",ProductionTaskKind.FARROWING,ProductionTaskStatus.COMPLETED))))
    private val before=LactationResult(SowCheckResult(false,null,null,null,"2026-10-25T00:00:00Z",true,false,null,null),1,1,2,2,BigDecimal("8.5"),emptyList(),listOf(PigletCount(FarrowingPigletType.HEALTHY,2)))
    private fun facts()=WeaningQuickContext(meta,LactationTask(meta.id,lease.scope.farmId,"batch","RUNNING",listOf(LactationPig(pig.id,pig.earTag,pig.earNotch,false,TaskPigLocation(pig.locationCode,pig.location?.unitId,null,null),before))),pig)
    private fun draft()=WeaningQuickDraft(farrowingCounts(before.counts),1,1,null,emptyList())
    private fun input()=RecordWeaningCheckInput(meta.id,pig.id,"batch",pig.role,pig.lifecycle,pig.locationCode,pig.location?.unitId,"2026-11-02T01:00:00Z",draft(),before,execute=true,expectedDefaultBatch="${requireNotNull(meta.batch.line).id}-default")
    private fun after()=facts().copy(pig=pig.copy(productionStatus="NOT_IN_ESTRUS",lastLactationAt=input().occurredAt,currentBatchId=input().expectedDefaultBatch))
    @Test fun executionRequiresRunningAndConfirmationWhileCheckSaveStaysSeparate(){
        assertTrue(facts().executionReady)
        assertFalse(facts().copy(task=facts().task.copy(status="SCHEDULED")).executionReady)
        assertFalse(facts().copy(metadata=meta.copy(status=ProductionTaskStatus.SCHEDULED)).executionReady)
        assertFalse(facts().copy(metadata=meta.copy(batch=meta.batch.copy(tasks=listOf(RelatedProductionTask("farrow",ProductionTaskKind.FARROWING,ProductionTaskStatus.RUNNING))))).executionReady)
        var record:WeaningQuickResult?=null;var calls=0
        val cb=WeaningQuickCallbacks({_,_->facts()},{_,_->error("Must not save check")},{_,_->null},{_,_,_->},
            {_,value->calls++;WeaningQuickResult("op",CommandStatus.QUEUED,input().copy(draft=value)).also{record=it}},{_,_->record})
        compose.setContent{SentriAppTheme{Column(Modifier.verticalScroll(rememberScrollState())){WeaningQuickForm(pig,meta,cb)}}}
        compose.onNodeWithTag("wean-execution-open").performScrollTo().performClick()
        compose.onAllNodesWithTag("weaning-save").onLast().performScrollTo().performClick()
        assertEquals(0,calls)
        compose.onNodeWithTag("wean-execution-confirm").performClick()
        compose.runOnIdle{assertEquals(1,calls);assertTrue(record!!.input.execute)}
    }
    @Test fun payloadSeparatesExecutionAndPreservesOldCheckCompatibility(){
        val text=CommandPayloadCodec.encode(input())
        assertEquals(input(),CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,text))
        val old=org.json.JSONObject(CommandPayloadCodec.encode(input().copy(execute=false,expectedDefaultBatch=null)))
        old.getJSONObject("input").remove("execute")
        assertFalse((CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,old.toString()) as RecordWeaningCheckInput).execute)
        assertTrue(weanExecutionReadback(input(),after()))
        assertFalse(weanExecutionReadback(input(),facts().copy(pig=pig.copy(lastLactationAt=input().occurredAt))))
        assertFalse(weanExecutionReadback(input(),after().copy(pig=after().pig.copy(lastLactationAt=null))))
    }
    @Test fun acceptedExecutionCanRecoverWithoutResendingAndCheckReceiptCannotConfirmIt()=runBlocking{
        val name="wean-execute-${UUID.randomUUID()}";var sent=false;var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            WeaningQuickSync(q,WeaningQuickGateway{calls++;sent=true;CommandOutcome.Success("accepted")},{_,_,_->if(sent)throw com.sentri.nativeapp.network.ApiFailure.Network()else facts()},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
        }
            SqliteCommandQueue(ctx,name).use{q->WeaningQuickSync(q,WeaningQuickGateway{error("No replay")},{_,_,_->after()},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
            }
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun taskNotRunningAtSendIsConflictAndLostReplyIsNotRetried()=runBlocking{
        val name="wean-gate-${UUID.randomUUID()}"
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            WeaningQuickSync(q,WeaningQuickGateway{error("No send")},{_,_,_->facts().copy(task=facts().task.copy(status="SCHEDULED"))},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
        }}finally{ctx.deleteDatabase(name)}
        val lost="wean-lost-${UUID.randomUUID()}";var calls=0;var current=facts()
        try{SqliteCommandQueue(ctx,lost).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=WeaningQuickSync(q,WeaningQuickGateway{calls++;current=after();throw com.sentri.nativeapp.network.ApiFailure.Network()},{_,_,_->current},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
        }}finally{ctx.deleteDatabase(lost)}
    }
}
