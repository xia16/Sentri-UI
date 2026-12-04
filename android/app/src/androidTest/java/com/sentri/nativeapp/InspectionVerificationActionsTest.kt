package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.FarmUnit
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*

class InspectionVerificationActionsTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val pig = PigProfileFixture.pig.copy(lifecycle = "ACTIVE", role = "BREED", sex = "FEMALE")
    private val second = pig.copy(id = "verify-second", earTag = "VERIFY-B", health = pig.health?.copy(diseases = emptyList(), symptoms = emptyList()))
    private val unit = FarmUnit("unit", pig.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")

    @Test fun availableActionsOpenAndCareResolveNeedCommonFindings() {
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, InspectionWalkState(selectedPigs = mapOf(pig.id to pig, second.id to second)),
                onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {}, enableActionVerification = true)
        } }
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput("inspection-verification-actions.png", 0).use {
                bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
            }
            bitmap.recycle()
        }
        compose.onNodeWithTag("verify-action-EDIT").assertDoesNotExist()
        compose.onNodeWithTag("verify-action-CARE").assertIsNotEnabled()
        compose.onNodeWithTag("verify-action-RESOLVE").assertIsNotEnabled()
        val actions = listOf("CONDITION", "NOTE", "TRANSFER", "MEASURE", "FEED")
        actions.forEach { action ->
            compose.onNodeWithTag("verify-action-$action").performScrollTo().performClick()
            if (action == "FEED") compose.onNodeWithTag("feed-pig-card").assertExists()
            compose.onNodeWithText(context.getString(R.string.inspection_verify_notice)).assertDoesNotExist()
            compose.onNodeWithContentDescription(context.getString(if (action == "FEED") R.string.home_back else R.string.home_close)).performClick()
        }
        compose.onNodeWithTag("verify-action-TREAT").performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_targets, 2)).assertExists()
        compose.onNodeWithText(context.getString(R.string.inspection_verify_save)).assertIsNotEnabled()
    }

    @Test fun healthSaveNeedsCareAndItsNewFindingCanBeResolvedInTheSameSession() {
        var checkIns = 0
        val loadedPig = pig.copy(health = pig.health!!.copy(symptoms = pig.health!!.symptoms.filter { it.detail != null }))
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, InspectionWalkState(selectedPigs = mapOf(loadedPig.id to loadedPig)),
                onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = { checkIns++ }, onBack = {}, enableActionVerification = true)
        } }
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        compose.onNodeWithTag("verify-action-CONDITION").performClick()
        compose.onNodeWithTag("verify-conditions-open").performScrollTo().performClick()
        compose.onNodeWithTag("verify-custom-condition").assertIsDisplayed().performTextInput("Verification symptom")
        compose.onNodeWithText(context.getString(R.string.inspection_verify_add_custom)).assertIsDisplayed().performClick()
        compose.onNodeWithTag("verify-conditions-done").performClick()
        compose.onNodeWithTag("verify-save").performScrollTo().assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.inspection_verify_monitor)).performScrollTo().performClick()
        compose.onNodeWithTag("verify-save").performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_verify_saved)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        compose.onNodeWithTag("verify-action-RESOLVE").performScrollTo().performClick()
        compose.onNodeWithText("Verification symptom").performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_verify_recover)).performScrollTo().performClick()
        compose.onNodeWithTag("verify-save").performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_verify_saved)).assertIsDisplayed()
        assertEquals(0, checkIns)
        assertTrue(pig.health!!.diseases.none { it.detail?.nameEn == "Verification symptom" })
    }
}
