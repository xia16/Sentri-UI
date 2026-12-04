package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*
import java.util.UUID

class ReEstrusQuickFlowTest {
    @get:Rule val compose=createComposeRule()
    private val context get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val at="2026-10-31T03:00:00Z"
    private val submitted="2026-10-31T03:01:00Z"
    private fun snapshot(status:ReEstrusStatus?=null,confirmed:Boolean=false)=ReEstrusTask("task",lease.scope.farmId,"batch","RUNNING",listOf(
        ReEstrusPig("pig","001",null,confirmed&&status==ReEstrusStatus.RE_ESTRUS,TaskPigLocation("U-C1","unit","U","C1"),
            status?.let{ReEstrusResult(it,if(confirmed&&it==ReEstrusStatus.RE_ESTRUS)submitted else at,confirmed&&it==ReEstrusStatus.RE_ESTRUS,
                if(confirmed&&it==ReEstrusStatus.RE_ESTRUS)submitted else null,null,null,if(confirmed)submitted else null,null)})))
    @Test fun signsCanBeConfirmedAndThenAnotherObservationCanBeRecorded() {
        val inputs=mutableListOf<ReEstrusQuickDraft>()
        compose.setContent{SentriAppTheme{ReEstrusQuickForm(onLoad={ReEstrusQuickState(ReEstrusQuickDraft(ReEstrusStatus.SIGNS_OF_RE_ESTRUS),true,
            ReEstrusQuickResult("done",CommandStatus.SYNCED))}){inputs+=it;ReEstrusQuickResult("new",CommandStatus.QUEUED)}}}
        compose.onNodeWithText(context.getString(R.string.rhq_not_returned)).assertExists()
        compose.onNodeWithText(context.getString(R.string.rhq_returned)).assertExists()
        compose.onNodeWithText(context.getString(R.string.rhq_another)).performClick()
        compose.onNodeWithText(context.getString(R.string.rhq_save)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.rhq_not_returned)).performClick()
        compose.onNodeWithText(context.getString(R.string.rhq_save)).performClick()
        compose.waitForIdle()
        compose.runOnIdle{assertEquals(listOf(ReEstrusQuickDraft(ReEstrusStatus.NOT_RE_ESTRUS)),inputs)}
    }
    @Test fun returnedRequiresSavedCheckAndExplicitBatchConsequence() {
        compose.setContent{SentriAppTheme{ReEstrusQuickForm{ReEstrusQuickResult("saved",CommandStatus.QUEUED)}}}
        compose.onNodeWithText(context.getString(R.string.rhq_returned)).performClick()
        compose.onNodeWithText(context.getString(R.string.rhq_confirm)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.rhq_save)).performClick()
        compose.waitForIdle()
        compose.onNodeWithText(context.getString(R.string.rhq_confirm)).performClick()
        compose.onNodeWithText(context.getString(R.string.rhq_negative_warning)).assertIsDisplayed()
    }
    @Test fun acceptedReturnWithLostResponseIsConfirmedWithoutResendingAfterTimeRewrite()=runBlocking {
        val q=SqliteCommandQueue(context,"return-heat-${UUID.randomUUID()}.db")
        var remote=snapshot();val sent=mutableListOf<String>()
        try {
            val check=q.enqueue(lease.scope,"check",CheckReEstrusInput("task","pig",ReEstrusStatus.RE_ESTRUS,at,"U"),emptySet(),1)
            q.enqueue(lease.scope,"submit",SubmitReEstrusInput("task",listOf("pig"),submitted,"U"),setOf(check.record.id),2)
            val sync=ReEstrusQuickSync(q,ReEstrusCommandGateway { command ->
                sent+=command.input.operationName
                if(command.input is CheckReEstrusInput){remote=snapshot(ReEstrusStatus.RE_ESTRUS);CommandOutcome.Success("accepted")}
                else {remote=snapshot(ReEstrusStatus.RE_ESTRUS,true);throw java.io.IOException("lost response")}
            },{_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease)
            assertEquals(listOf(CommandStatus.SYNCED,CommandStatus.UNCERTAIN),q.list(lease.scope).map{it.record.status})
            sync.sync(lease)
            assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.SYNCED})
            assertEquals(listOf("CheckReEstrusPig","SubmitReEstrusStatus"),sent)
        }finally{val name=q.databaseName;q.close();context.deleteDatabase(name)}
    }
}
