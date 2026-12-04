package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.offline.*
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*
import java.util.UUID

class PregnantRecordFlowTest {
    @get:Rule val compose=createComposeRule()
    private val context get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val mating="2026-10-01T03:12:00Z"
    private val pig=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",currentBatchId=null,batch=null,
        productionStatus="NOT_IN_ESTRUS",breederProductionStatus="NOT_IN_ESTRUS",lastMatingAt=mating,lastFarrowingAt=null,lastLactationAt=null)
    private fun batch(id:String="target",mated:Boolean=true,farrowed:Boolean=false)=ProductionBatch(id,lease.scope.farmId,"P-$id",ProductionBatchStatus.STARTED,"line",null,listOf(
        BatchTaskReference("mate-$id",ProductionTaskKind.MATING,if(mated)ProductionTaskStatus.COMPLETED else ProductionTaskStatus.RUNNING,null),
        BatchTaskReference("farrow-$id",ProductionTaskKind.FARROWING,if(farrowed)ProductionTaskStatus.COMPLETED else ProductionTaskStatus.RUNNING,null)))
    private fun input(pig:PigProfile=this.pig,target:String?=null)=RecordPregnantInput(pig.id,mating,pregnancyMatingDay(mating),false,
        "2026-11-01T03:00:00Z",pig.currentBatchId,target,pig.role,requireNotNull(heatProductionStatus(pig)),pig.lastMatingAt,pig.locationCode,pig.location?.unitId)
    private fun callbacks(facts:PregnantRecordContext,saved:MutableList<PregnantRecordDraft>)=PregnantRecordCallbacks(
        context={facts},batches={BatchPage(BatchRequest.active(),listOf(batch(),batch("mating-open",mated=false),batch("farrowing-done",farrowed=true)),false)},
        save={_,draft->saved+=draft;PregnantRecordResult("saved",CommandStatus.QUEUED,input(facts.pig,draft.batchId))},
        load={_,_->null},cancel={_,_->})
    @Test fun knownMatingDateNeedsConfirmationAndJoinUsesThePregnancyBatchFilter() {
        val saved=mutableListOf<PregnantRecordDraft>()
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,emptyList(),pregnantRecord=callbacks(PregnantRecordContext(pig,null),saved))}}
        compose.onNodeWithTag("production-record-pregnancy").performClick()
        compose.onNodeWithText(context.getString(R.string.pq_pregnant)).performClick()
        compose.onNodeWithText(context.getString(R.string.pregrecord_save)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.pregrecord_confirm_date)).performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.hrecord_join)).performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.pregrecord_save_join)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.hrecord_choose_batch)).performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.connected_batch,"P-mating-open")).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.connected_batch,"P-farrowing-done")).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.connected_batch,"P-target")).performClick()
        compose.onNodeWithText(context.getString(R.string.pregrecord_save_join)).performScrollTo().performClick()
        compose.waitForIdle()
        compose.runOnIdle{assertEquals("target",saved.single().batchId);assertEquals(mating,saved.single().matingAt)}
    }
    @Test fun missingDateAndUnsupportedOutcomesNeverSendTheTodayDefault() {
        val noDate=pig.copy(lastMatingAt=null);val saved=mutableListOf<PregnantRecordDraft>()
        compose.setContent{SentriAppTheme{PregnantRecordForm(noDate,callbacks(PregnantRecordContext(noDate,null),saved))}}
        compose.onNodeWithText(context.getString(R.string.pq_pregnant)).performClick()
        compose.onNodeWithText(context.getString(R.string.pregrecord_date_needed)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.pregrecord_save)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.pq_empty)).performClick()
        compose.onNodeWithText(context.getString(R.string.pregrecord_outcome_gap)).assertIsDisplayed()
        compose.runOnIdle{assertTrue(saved.isEmpty())}
    }
    @Test fun watchedSowUsesTheExistingPregnancyTaskForm() {
        val watched=pig.copy(currentBatchId="batch")
        val task=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.PREGNANCY,status=ProductionTaskStatus.RUNNING,
            batch=TaskCatalogFixture.metadata.batch.copy(id="batch"),pigs=listOf(TaskPigReference(pig.id,false,"001",null,pig.locationCode,null)))
        var savedTask:String?=null
        compose.setContent{SentriAppTheme{InspectionProductionActions(watched,listOf(task),
            onPregnancySave={metadata,_,_->savedTask=metadata.id;PregnancyQuickResult("check",CommandStatus.QUEUED)},
            pregnantRecord=PregnantRecordCallbacks({error("Ad-hoc read must not run")},{error("Ad-hoc list must not run")},{_,_->error("Ad-hoc write must not run")},{_,_->null},{_,_->}))}}
        compose.onNodeWithTag("production-record-pregnancy").performClick()
        compose.onNodeWithText(context.getString(R.string.pq_save)).assertExists()
        compose.onNodeWithText(context.getString(R.string.pq_pregnant)).performClick()
        compose.onNodeWithText(context.getString(R.string.pq_save)).performClick()
        compose.waitForIdle();compose.runOnIdle{assertEquals(task.id,savedTask)}
    }
    @Test fun recordOnlyAndJoinPersistDatesAndWaitForActualMembershipReadback()=runBlocking {
        for(target in listOf<String?>(null,"target")){
            val q=SqliteCommandQueue(context,"pregnant-write-${UUID.randomUUID()}.db");var remote=PregnantRecordContext(pig,null);var online=false;var calls=0
            try{
                val command=input(target=target)
                assertEquals(command,CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,CommandPayloadCodec.encode(command)))
                q.enqueue(lease.scope,"op",command,emptySet(),1)
                val sync=PregnantRecordSync(q,PregnantRecordGateway{
                    calls++;remote=PregnantRecordContext(pig.copy(productionStatus="PREGNANT",currentBatchId=target),target?.let{batch(it)});CommandOutcome.Success("accepted")
                },{_,_->remote},{_,id->batch(id)},{},{QueueContext(lease.scope,lease.revision,true,online)})
                sync.sync(lease);assertEquals(0,calls)
                online=true;sync.sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status)
                assertTrue(PregnantRecordReceipt.decode(requireNotNull(q.list(lease.scope).single().receipt)).confirmed)
                assertEquals(1,calls)
            }finally{val name=q.databaseName;q.close();context.deleteDatabase(name)}
        }
    }
    @Test fun acceptedResponseSurvivesReadFailureAndDatabaseReopen()=runBlocking {
        val name="pregnant-accepted-${UUID.randomUUID()}.db";var q=SqliteCommandQueue(context,name);var remote=PregnantRecordContext(pig,null);var fail=false;var calls=0
        try{
            q.enqueue(lease.scope,"op",input(),emptySet(),1)
            PregnantRecordSync(q,PregnantRecordGateway{calls++;remote=remote.copy(pig=pig.copy(productionStatus="PREGNANT"));fail=true;CommandOutcome.Success("accepted")},
                {_,_->if(fail)throw java.io.IOException("read unavailable")else remote},{_,_->null},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
            q.close();q=SqliteCommandQueue(context,name);fail=false
            PregnantRecordSync(q,PregnantRecordGateway{calls++;CommandOutcome.Uncertain},{_,_->remote},{_,_->null},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(1,calls);assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status)
        }finally{q.close();context.deleteDatabase(name)}
    }
    @Test fun anAlreadyMatchingSnapshotIsNotAReceiptForThisNewObservation()=runBlocking {
        val q=SqliteCommandQueue(context,"pregnant-existing-${UUID.randomUUID()}.db");val existing=pig.copy(productionStatus="PREGNANT",breederProductionStatus="PREGNANT");var calls=0
        try{
            q.enqueue(lease.scope,"op",input(existing),emptySet(),1)
            val sync=PregnantRecordSync(q,PregnantRecordGateway{calls++;throw java.io.IOException("success response lost")},
                {_,_->PregnantRecordContext(existing,null)},{_,_->null},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease)
            assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNull(q.list(lease.scope).single().receipt)
        }finally{val name=q.databaseName;q.close();context.deleteDatabase(name)}
    }
    @Test fun changedDestinationStopsBeforeMutationAndLocalCancellationKeepsHistory()=runBlocking {
        val q=SqliteCommandQueue(context,"pregnant-destination-${UUID.randomUUID()}.db");var calls=0
        try{
            q.enqueue(lease.scope,"op",input(target="target"),emptySet(),1)
            PregnantRecordSync(q,PregnantRecordGateway{calls++;CommandOutcome.Success("accepted")},{_,_->PregnantRecordContext(pig,null)},
                {_,id->batch(id,farrowed=true)},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(0,calls);assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            q.cancelPregnantRecord(lease.scope,"op",pig.id,4)
            assertEquals(1,q.list(lease.scope).size);assertEquals(CommandStatus.CANCELLED,q.list(lease.scope).single().record.status)
        }finally{val name=q.databaseName;q.close();context.deleteDatabase(name)}
    }
}
