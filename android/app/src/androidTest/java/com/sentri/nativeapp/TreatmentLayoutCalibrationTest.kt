package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.therapy.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Fixture only: real picker/route call chain without logging out or submitting a treatment. */
class TreatmentLayoutCalibrationTest {
    @get:Rule val compose = createComposeRule()
    @Test fun treatRoutePickersAndAlignedDosageKeepSelectionAndReturnToActions() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val pig = PigProfileFixture.pig.copy(lifecycle = "ACTIVE", role = "BREED", sex = "FEMALE")
        val unit = FarmUnit("u7", pig.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
        val directory = MedicineDirectoryState(medications = CachedResult(listOf(
            TherapyMedication("amox", pig.farmId, "阿莫西林", "Amoxicillin")), DataSource.NETWORK, 1))
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, InspectionWalkState(selectedPigs = mapOf(pig.id to pig)),
                onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                medicineDirectory = directory, enableActionVerification = true)
        } }
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        compose.onNodeWithTag("verify-action-TREAT").performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_title)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_brand)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_medicine)).performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_category_antibiotics)).performClick()
        val medicine = if (context.resources.configuration.locales[0].language == "zh") "阿莫西林" else "Amoxicillin"
        compose.onNodeWithText(medicine).performClick()
        compose.onNodeWithText(medicine).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_medicine)).performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_picker_recent)).assertIsDisplayed()
        compose.onNodeWithTag("treatment-recent-group").assertIsDisplayed()
        compose.onNodeWithTag("treatment-categories-group").assertIsDisplayed()
        compose.onNode(hasText(context.getString(R.string.treatment_picker_recent)) and
            hasAnyAncestor(hasTestTag("treatment-recent-group"))).assertDoesNotExist()
        screenshot("treatment-medicine-picker.png")
        compose.onNodeWithContentDescription(context.getString(R.string.home_close)).performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_method)).performClick()
        listOf(R.string.treatment_draft_method_injection, R.string.treatment_draft_method_oral,
            R.string.treatment_draft_method_topical, R.string.treatment_draft_method_feed,
            R.string.treatment_draft_method_water).forEach { compose.onNodeWithText(context.getString(it)).assertIsDisplayed() }
        screenshot("treatment-method-picker.png")
        compose.onNodeWithText(context.getString(R.string.treatment_draft_method_oral)).performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_method_oral)).assertIsDisplayed()
        compose.onNodeWithTag("treatment-dose-unit").performScrollTo().performClick()
        compose.onNodeWithText("mL").performClick()
        val dose = compose.onNodeWithText(context.getString(R.string.treatment_draft_dose)).fetchSemanticsNode().boundsInRoot
        val unitTitle = compose.onNodeWithText(context.getString(R.string.treatment_draft_unit)).fetchSemanticsNode().boundsInRoot
        assertEquals(dose.top, unitTitle.top, 1f)
        screenshot("treatment-record-page.png")
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_title)).assertDoesNotExist()
        compose.onNodeWithTag("verify-action-TREAT").assertIsDisplayed()
    }
    @Test fun missingSecondaryMedicinesAreSelectableButCannotBeSavedAsBackendEntries() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val pig = PigProfileFixture.pig.copy(lifecycle = "ACTIVE")
        val directory = MedicineDirectoryState(medications = CachedResult(emptyList(), DataSource.NETWORK, 1))
        compose.setContent { SentriAppTheme {
            TreatmentDraftScreen(listOf(pig), directory, {}, {}, onVerificationSave = { _, _, _ -> error("Unconnected medicine must not save") })
        } }
        compose.onNodeWithText(context.getString(R.string.treatment_draft_medicine)).performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_category_pain_full)).performClick()
        val zh = context.resources.configuration.locales[0].language == "zh"
        listOf(if (zh) "美洛昔康" else "Meloxicam", if (zh) "氟尼辛葡甲胺" else "Flunixin", if (zh) "酮洛芬" else "Ketoprofen")
            .forEach { compose.onNodeWithText(it).assertIsDisplayed() }
        screenshot("treatment-pain-category.png")
        compose.onNodeWithText(if (zh) "美洛昔康" else "Meloxicam").performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_medicine_pending)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_method)).performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_method_injection)).performClick()
        compose.onNodeWithTag("treatment-dose-unit").performScrollTo().performClick()
        compose.onNodeWithText("mL").performClick()
        compose.onNodeWithTag("treatment-shared-dose").performTextInput("1")
        compose.onNodeWithText(context.getString(R.string.inspection_verify_save)).assertIsNotEnabled()
    }
    private fun screenshot(name: String) {
        compose.waitForIdle()
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput(name, 0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
    }
}
