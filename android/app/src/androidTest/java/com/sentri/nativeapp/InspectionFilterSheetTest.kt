package com.sentri.nativeapp

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class InspectionFilterSheetTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val unit = FarmUnit("unit", PigProfileFixture.scope.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
    private val sick = PigProfileFixture.pig.copy(id = "sick", earTag = "000301", breederProductionStatus = "MATED")
    private val healthy = sick.copy(id = "healthy", earTag = "000302", breederProductionStatus = "PREGNANT",
        health = sick.health!!.copy(diseases = emptyList(), symptoms = emptyList()))
    private val pigs = listOf(sick, healthy)
    private fun state() = InspectionWalkState(PigProfileFixture.lease, unit,
        page = CachedResult(PigProfilePage(PigProfileRequest(PigFilter(pageSize = 100),
            order = PigProfileOrder.LOCATION_IDENTITY, unitId = unit.id), pigs, 2), DataSource.NETWORK, 1),
        completeRoster = CachedResult(UnitPigProfileRoster(unit.id, pigs, 2), DataSource.NETWORK, 1))

    @Test fun backKeepsDraftWithoutApplyingAndShowAppliesBeforeClear() {
        var state by mutableStateOf(state())
        var applied = 0
        compose.setContent { SentriAppTheme { Surface { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            InspectionWalkScreen(unit, state, onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                onFilterApply = { stage, condition, batch, care -> applied++
                    state = state.copy(stageFilter = stage, conditionFilter = condition, batchFilter = batch, careFilter = care) })
        } } } }
        compose.onNodeWithTag("walk-filter").performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_batch)).assertDoesNotExist()
        compose.onNodeWithTag("filter-reset").assertDoesNotExist()
        screenshot("inspection-filter-default.png")
        compose.onNodeWithTag("filter-stage").performClick()
        compose.onNodeWithTag("filter-choice-MATED").performClick()
        assertEquals(0, applied)
        compose.onNodeWithText(context.getString(R.string.inspection_filter_show_one, 1)).assertIsDisplayed()
        screenshot("inspection-filter-active.png")
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        assertEquals(0, applied)
        assertNull(state.stageFilter)
        compose.onNodeWithTag("walk-filter").performClick()
        compose.onNodeWithText(context.getString(R.string.biz_production_mated)).assertIsDisplayed()
        compose.onNodeWithTag("filter-apply").performClick()
        assertEquals("MATED", state.stageFilter)
        assertEquals(1, applied)
        compose.onNodeWithText("000301").assertIsDisplayed()
        compose.onNodeWithText("000302").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_clear)).performClick()
        assertNull(state.stageFilter)
        compose.onNodeWithText("000302").assertIsDisplayed()
    }

    @Test fun resetChangesOnlyDraftAndCareDoesNotUseOldPigTriage() {
        var state by mutableStateOf(state())
        var applied = 0
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, state, onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                onFilterApply = { stage, condition, batch, care -> applied++
                    state = state.copy(stageFilter = stage, conditionFilter = condition, batchFilter = batch, careFilter = care) })
        } }
        compose.onNodeWithTag("walk-filter").performClick()
        compose.onNodeWithTag("filter-condition").performClick()
        compose.onNodeWithTag("filter-choice-d:d").performClick()
        compose.onNodeWithTag("filter-reset").performClick()
        assertEquals(0, applied)
        compose.onNodeWithText(context.getString(R.string.inspection_filter_any_condition)).assertIsDisplayed()
        compose.onNodeWithTag("filter-care").performClick()
        compose.onNodeWithTag("filter-choice-none").assertIsDisplayed()
        compose.onNodeWithTag("filter-choice-monitor").assertIsDisplayed()
        compose.onNodeWithTag("filter-choice-treat").performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_care_data_pending)).assertIsDisplayed()
        compose.onNodeWithTag("filter-apply").performClick()
        assertEquals("treat", state.careFilter)
        compose.onNodeWithText(context.getString(R.string.inspection_filter_care_data_pending)).assertIsDisplayed()
        compose.onNodeWithText("000301").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_empty)).assertDoesNotExist()
    }

    @Test fun emptyIntersectionCanBeAppliedAndCleared() {
        var state by mutableStateOf(state())
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, state, onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                onFilterApply = { stage, condition, batch, care ->
                    state = state.copy(stageFilter = stage, conditionFilter = condition, batchFilter = batch, careFilter = care) })
        } }
        compose.onNodeWithTag("walk-filter").performClick()
        compose.onNodeWithTag("filter-stage").performClick()
        compose.onNodeWithTag("filter-choice-PREGNANT").performClick()
        compose.onNodeWithTag("filter-condition").performClick()
        compose.onNodeWithTag("filter-choice-d:d").performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_show_count, 0)).assertIsEnabled()
        compose.onNodeWithTag("filter-apply").performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_empty)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_clear)).performClick()
        compose.onNodeWithText("000302").assertIsDisplayed()
    }

    @Test fun missingChoiceDoesNotMasqueradeAsAnyAndMustBeReset() {
        var draft by mutableStateOf(InspectionFilterDraft(stage = "REMOVED"))
        compose.setContent { SentriAppTheme {
            InspectionFilterSheet(draft, { draft = it }, state().completeRoster,
                loading = false, failed = false, lens = InspectionLens.ALL, batch = null,
                onRetry = {}, onDismiss = {}, onApply = {})
        } }
        compose.onNodeWithTag("filter-apply").assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_all_stages)).assertDoesNotExist()
        compose.onNodeWithTag("filter-reset").performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_filter_all_stages)).assertIsDisplayed()
        compose.onNodeWithTag("filter-apply").assertIsEnabled()
    }

    private fun screenshot(name: String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput(name, 0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
    }
}
