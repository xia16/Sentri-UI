package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class CareSelectionFlowTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    @Test fun noCommonOrUnknownCareIsDisabledAndEditIsAbsent() {
        var subjects by mutableStateOf(listOf(VerifyPig("a","A",listOf(VerifyFinding("d:1","A condition"))), VerifyPig("b","B")))
        var clicked = false
        compose.setContent { SentriAppTheme { VerificationActionMenu({ clicked = true }, subjects) } }
        compose.onNodeWithTag("verify-action-EDIT").assertDoesNotExist()
        compose.onNodeWithTag("verify-action-CARE").assertIsNotEnabled()
        compose.onNodeWithTag("verify-action-RESOLVE").assertIsNotEnabled()
        compose.onNodeWithTag("verify-action-TREAT").assertIsEnabled()
        compose.onNodeWithText(context.getString(R.string.inspection_care_no_common)).assertIsDisplayed()
        compose.runOnIdle { assertFalse(clicked); subjects = listOf(subjects.first(), subjects.last().copy(healthKnown = false)) }
        compose.onNodeWithText(context.getString(R.string.inspection_care_unknown)).assertIsDisplayed()
        compose.onNodeWithTag("verify-action-CARE").assertIsNotEnabled()
        compose.onNodeWithTag("verify-action-RESOLVE").assertIsNotEnabled()
        compose.onNodeWithTag("verify-action-TREAT").assertIsEnabled()
    }
    @Test fun sharedConditionAutoSelectsAndOnlyChangedPigsAreSaved() {
        val subjects = listOf(VerifyPig("a","A",listOf(VerifyFinding("s:cough","Shared cough","monitor"),VerifyFinding("s:solo","Only A","none"))),
            VerifyPig("b","B",listOf(VerifyFinding("s:cough","Shared cough","treat"),VerifyFinding("d:solo","Only B","hospital"))))
        val state = InspectionVerification().seed(subjects)
        val pigs = subjects.map { PigProfileFixture.pig.copy(id = it.id, lifecycle = "ACTIVE") }
        var result: InspectionVerification? = null
        compose.setContent { SentriAppTheme {
            InspectionVerificationForm(InspectionVerifyAction.CARE, pigs, state, null, false, {}, null, {}, {}, {}, { result = state.save(it) })
        } }
        compose.onNodeWithText("Shared cough").assertExists()
        compose.onNodeWithText("Only A").assertDoesNotExist()
        compose.onNodeWithText("Only B").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.inspection_care_mixed)).performScrollTo().assertIsDisplayed()
        compose.onNodeWithTag("verify-save").performScrollTo().assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.inspection_verify_monitor)).performScrollTo().performClick()
        compose.onNodeWithTag("verify-save").performScrollTo().assertTextContains(context.getString(R.string.inspection_care_save_count,1)).performClick()
        compose.runOnIdle { assertEquals(listOf("b"), result!!.records.single().changedPigIds) }
    }
    @Test fun resolveAutoSelectsCommonConditionRequiresOutcomeAndKeepsOtherConditions() {
        val subjects = listOf(VerifyPig("a","A",listOf(VerifyFinding("s:cough","Shared cough","monitor"),VerifyFinding("s:solo","Only A","none"))),
            VerifyPig("b","B",listOf(VerifyFinding("s:cough","Shared cough","treat"))))
        val state = InspectionVerification().seed(subjects)
        val pigs = subjects.map { PigProfileFixture.pig.copy(id = it.id, lifecycle = "ACTIVE") }
        var result: InspectionVerification? = null
        compose.setContent { SentriAppTheme {
            InspectionVerificationForm(InspectionVerifyAction.RESOLVE, pigs, state, null, false, {}, null, {}, {}, {}, { result = state.save(it) })
        } }
        compose.onNodeWithText("Shared cough").assertExists()
        compose.onNodeWithText("Only A").assertDoesNotExist()
        compose.onNodeWithTag("verify-save").performScrollTo().assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.inspection_verify_recover)).performScrollTo().performClick()
        compose.onNodeWithTag("verify-save").performScrollTo().performClick()
        compose.runOnIdle {
            assertEquals(listOf("a","b"), result!!.records.single().changedPigIds)
            assertEquals(listOf("s:solo"), result!!.pigs.getValue("a").findings.map { it.key })
            assertTrue(result!!.pigs.getValue("b").findings.isEmpty())
        }
    }

}
