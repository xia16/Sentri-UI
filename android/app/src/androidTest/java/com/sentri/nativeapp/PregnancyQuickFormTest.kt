package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.PregnancyStatus
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*

class PregnancyQuickFormTest {
    @get:Rule val compose=createComposeRule()
    private val context get()=InstrumentationRegistry.getInstrumentation().targetContext
    @Test fun unclearNeedsRecheckDaysAndSavesOnlyACheck() {
        val inputs=mutableListOf<PregnancyQuickDraft>()
        compose.setContent{SentriAppTheme{PregnancyQuickForm{inputs+=it;PregnancyQuickResult("operation",com.sentri.nativeapp.offline.CommandStatus.QUEUED)}}}
        compose.onNodeWithText(context.getString(R.string.pq_save)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.pq_unsure)).performClick()
        compose.onNodeWithText(context.getString(R.string.pq_save)).assertIsNotEnabled()
        compose.onNode(hasSetTextAction()).performTextInput("3")
        compose.onNodeWithText(context.getString(R.string.pq_save)).performClick()
        compose.waitForIdle()
        compose.runOnIdle { assertEquals(listOf(PregnancyQuickDraft(PregnancyStatus.NOT_SURE,3)),inputs) }
        compose.onNodeWithText(context.getString(R.string.pq_confirm)).assertDoesNotExist()
    }
    @Test fun negativeCannotConfirmUntilCheckedAndShowsConsequences() {
        val inputs=mutableListOf<PregnancyQuickDraft>()
        compose.setContent{SentriAppTheme{PregnancyQuickForm{inputs+=it;PregnancyQuickResult("operation",com.sentri.nativeapp.offline.CommandStatus.QUEUED)}}}
        compose.onNodeWithText(context.getString(R.string.pq_empty)).performClick()
        compose.onNodeWithText(context.getString(R.string.pq_confirm)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.pq_save)).performClick()
        compose.waitForIdle()
        compose.onNodeWithText(context.getString(R.string.pq_confirm)).performClick()
        compose.onNodeWithText(context.getString(R.string.pq_negative_warning)).assertIsDisplayed()
        compose.runOnIdle { assertEquals(1,inputs.size);assertFalse(inputs.single().confirm) }
    }
    @Test fun reopeningRestoresUnclearChoiceIntervalAndActualSyncState() {
        compose.setContent{SentriAppTheme{PregnancyQuickForm(onLoad={
            PregnancyQuickState(PregnancyQuickDraft(PregnancyStatus.NOT_SURE,3),false,
                PregnancyQuickResult("saved",com.sentri.nativeapp.offline.CommandStatus.SYNCED))
        }){error("Read-only restore test")}}}
        compose.onNodeWithText("3").assertExists()
        compose.onNodeWithText(context.getString(R.string.pq_synced)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.pq_confirm)).assertDoesNotExist()
    }
    @Test fun failedRecordCanBeReviewedWithoutClaimingAServerUndo() {
        var cancelled:String?=null
        compose.setContent{SentriAppTheme{PregnancyQuickForm(onLoad={
            PregnancyQuickState(PregnancyQuickDraft(PregnancyStatus.PREGNANT),false,
                PregnancyQuickResult("failed",com.sentri.nativeapp.offline.CommandStatus.FAILED))
        },onRecover={cancelled=it}){error("No save in review test")}}}
        compose.onNodeWithText(context.getString(R.string.pq_recover)).performClick()
        compose.onNodeWithText(context.getString(R.string.pq_recover_warning)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.pq_cancel_record)).performClick()
        compose.waitForIdle()
        compose.runOnIdle{assertEquals("failed",cancelled)}
        compose.onNodeWithText(context.getString(R.string.pq_save)).assertIsEnabled()
    }
}
