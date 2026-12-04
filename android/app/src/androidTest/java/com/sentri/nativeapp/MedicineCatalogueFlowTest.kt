package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.therapy.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Fixtures only; no login, catalogue mutation or treatment write. */
class MedicineCatalogueFlowTest {
    @get:Rule val compose = createComposeRule()
    @Test fun addMedicineAndBrandThenFindBothInToolbox() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        fun label(id: Int) = context.getString(id)
        val state = MedicineDirectoryState(medications = CachedResult(emptyList(), DataSource.NETWORK, 1))
        var directory by mutableStateOf(false)
        compose.setContent { SentriAppTheme {
            if (directory) MedicineDirectoryScreen(state, {}, {})
            else TreatmentDraftScreen(listOf(PigProfileFixture.pig.copy(lifecycle = "ACTIVE")), state, {}, { directory = true })
        } }
        compose.onNodeWithText(label(R.string.treatment_draft_medicine)).performClick()
        compose.onNodeWithTag("treatment-medicine-search").performTextInput("Cefquinome Review")
        compose.onNodeWithText(context.getString(R.string.med_add_named, "Cefquinome Review")).performClick()
        compose.onNodeWithContentDescription("${label(R.string.med_category)}: ${label(R.string.treatment_draft_select)}").performClick()
        compose.onNodeWithText(label(R.string.treatment_category_antibiotics_full)).performClick()
        compose.onNodeWithText(label(R.string.med_add_commit)).performClick()
        compose.onNodeWithText("Cefquinome Review").assertIsDisplayed()
        compose.onNodeWithText(label(R.string.med_brand)).performClick()
        compose.onNodeWithTag("treatment-medicine-search").performTextInput("Brand Review")
        compose.onNodeWithText(context.getString(R.string.med_add_named, "Brand Review")).performClick()
        compose.onNodeWithText(label(R.string.med_skip)).performClick()
        compose.onNodeWithText("Brand Review").assertIsDisplayed()
        compose.onNodeWithText(label(R.string.med_brand_pending)).assertIsDisplayed()
        compose.onNodeWithContentDescription(label(R.string.home_back)).performClick()
        compose.onNodeWithText(label(R.string.treatment_category_antibiotics_full)).performClick()
        compose.onNodeWithText("Cefquinome Review").performScrollTo().performClick()
        compose.onNodeWithText("Brand Review").assertIsDisplayed()
        screenshot("medicine-catalogue-detail.png")
        compose.onNodeWithText(label(R.string.med_delete)).performClick()
        compose.onNodeWithText(label(R.string.med_delete_body)).assertIsDisplayed()
        compose.onNodeWithText(label(R.string.med_delete)).performClick()
        compose.runOnIdle { assertFalse(state.preview.options(emptyList()).any { it.english == "Cefquinome Review" }) }
    }
    @Test fun catalogueStartsWithGroupedCategoriesAndProtectedMedicine() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val state = MedicineDirectoryState(medications = CachedResult(emptyList(), DataSource.NETWORK, 1))
        compose.setContent { SentriAppTheme { MedicineDirectoryScreen(state, {}, {}) } }
        screenshot("medicine-catalogue-categories.png")
        compose.onNodeWithText(context.getString(R.string.treatment_category_antibiotics_full)).performClick()
        val medicine = if (context.resources.configuration.locales[0].language == "zh") "阿莫西林" else "Amoxicillin"
        compose.onNodeWithText(medicine).performClick()
        compose.onNodeWithText(context.getString(R.string.med_delete)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.med_days)).assertIsDisplayed()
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
