package com.sentri.nativeapp

import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.design.SentriButton
import com.sentri.nativeapp.inspection.*
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class InspectionConditionsPickerTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun cancelDiscardsDraftAndDoneAppliesAfterExitAnimation() {
        val open = mutableStateOf(false)
        var saved = emptyList<VerifyFinding>()
        val catalog = HealthReferenceCatalog(emptyList(), listOf(
            HealthSymptom("cough", "咳嗽", "Cough", "呼吸", "Breathing", "", "")))
        compose.setContent { SentriAppTheme {
            SentriButton("Open picker", { open.value = true })
            if (open.value) InspectionConditionsPicker(saved, catalog, false, {},
                onDismiss = { open.value = false }, onApply = { saved = it; open.value = false })
        } }
        val name = if (context.resources.configuration.locales[0].language == "zh") "咳嗽" else "Cough"
        val group = if (context.resources.configuration.locales[0].language == "zh") "呼吸" else "Breathing"
        compose.onNodeWithText("Open picker").performClick()
        compose.onNodeWithText(group).performClick()
        compose.onNodeWithText(name).performClick()
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.sentri_selected_count, 1)).assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.home_close)).performClick()
        compose.waitForIdle()
        assertEquals(emptyList<VerifyFinding>(), saved)
        compose.onNodeWithText("Open picker").performClick()
        compose.onNodeWithTag("verify-conditions-done").assertTextContains(context.getString(R.string.inspection_conditions_picker_done, 0))
        compose.onNodeWithText(group).performClick()
        compose.onNodeWithText(name).performClick()
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput("inspection-conditions-picker.png", 0).use {
                bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
            }
            bitmap.recycle()
        }
        compose.mainClock.autoAdvance = false
        compose.onNodeWithTag("verify-conditions-done").performClick()
        assertEquals(emptyList<VerifyFinding>(), saved)
        compose.mainClock.advanceTimeBy(300)
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        assertEquals(listOf("s:cough"), saved.map { it.key })
        compose.onNodeWithTag("verify-conditions-picker").assertDoesNotExist()
        compose.onNodeWithText("Open picker").performClick()
        compose.onNodeWithTag("verify-conditions-done").assertTextContains(context.getString(R.string.inspection_conditions_picker_done, 1))
    }
}
