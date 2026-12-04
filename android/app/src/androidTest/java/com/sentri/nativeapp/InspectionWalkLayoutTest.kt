package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowInsetsControllerCompat
import com.sentri.nativeapp.design.SentriTheme
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class InspectionWalkLayoutTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val unit = FarmUnit("unit", PigProfileFixture.scope.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
    private val pigs = (1..5).map { i -> PigProfileFixture.pig.copy(id = "walk-$i", earTag = "00030$i", earNotch = null,
        location = PigProfileFixture.pig.location!!.copy(unitId = unit.id, penLocation = if (i <= 3) "C1" else "C2",
            penNumber = if (i <= 3) 1 else 2)) }
    private fun state() = InspectionWalkState(PigProfileFixture.lease, unit,
        page = CachedResult(PigProfilePage(PigProfileRequest(PigFilter(pageSize = 100),
            order = PigProfileOrder.LOCATION_IDENTITY, unitId = unit.id), pigs, 5), DataSource.NETWORK, 1),
        completeRoster = CachedResult(UnitPigProfileRoster(unit.id, pigs, 5), DataSource.NETWORK, 1),
        latestCheckIn = CachedResult(UnitCheckInSummary("last", unit.farmId, unit.locationCode,
            "2026-10-27T01:41:00Z", "G.H"), DataSource.NETWORK, 1))

    @Test fun walkKeepsScanAvailableWithSelectionAndAllThreeViewsClickable() {
        var state by mutableStateOf(state())
        var opened: String? = null
        compose.setContent { SentriAppTheme { SafeWalkContent {
            InspectionWalkScreen(unit, state, onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                onPigSelection = { id -> val p = pigs.first { it.id == id }; state = state.copy(selectedPigs =
                    if (id in state.selectedPigs) state.selectedPigs - id else state.selectedPigs + (id to p)) },
                onPenOpen = { opened = it }, onLensSelected = { state = state.copy(lens = it) }, enableActionVerification = true)
        } } }
        compose.onNodeWithTag("walk-end").assertIsDisplayed()
        compose.onNodeWithTag("walk-activity").assertIsDisplayed()
        val segmentBounds = compose.onNodeWithTag("walk-segment").fetchSemanticsNode().boundsInRoot
        val filterBounds = compose.onNodeWithTag("walk-filter").fetchSemanticsNode().boundsInRoot
        assertEquals(segmentBounds.top, filterBounds.top, 1f)
        assertEquals(segmentBounds.bottom, filterBounds.bottom, 1f)
        assertEquals(filterBounds.height, filterBounds.width, 1f)
        compose.onNodeWithText(context.getString(R.string.connected_unit_maintenance_title)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.inspection_catalog_title)).assertDoesNotExist()
        compose.onNodeWithTag("walk-tools").assertIsDisplayed()
        compose.onNodeWithTag("walk-selection").assertDoesNotExist()
        val health = compose.onNodeWithContentDescription(context.getString(R.string.inspection_lens_health_count, 5)).fetchSemanticsNode().boundsInRoot
        val all = compose.onNodeWithContentDescription(context.getString(R.string.inspection_lens_all_count, 5)).fetchSemanticsNode().boundsInRoot
        assertTrue(health.left < all.left)
        compose.onNodeWithText(context.getString(R.string.inspection_lens_feed)).assertIsEnabled().performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_lens_feed)).assertIsSelected()
        compose.onNodeWithText(context.getString(R.string.inspection_feed_data_pending)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_lens_health)).performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_lens_health)).assertIsSelected()
        compose.onNodeWithText(context.getString(R.string.inspection_lens_all)).performClick()
        compose.onNodeWithTag("walk-pen-C1").performClick()
        assertEquals("C1", opened)
        screenshot("inspection-walk-default.png")
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_select_pig, "000301")).performClick()
        compose.onNodeWithTag("walk-tools").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_selected_one, 1)).assertIsDisplayed()
        screenshot("inspection-walk-selected.png")
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_scan_title)).performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_scan_title)).assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_selected_one, 1)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        compose.onNodeWithTag("verify-action-CONDITION").assertIsDisplayed()
    }

    @Test fun lightweightLogRetainsLocalReceiptHistoryAndRefresh() {
        val initial = state().copy(localCheckIn = LocalCheckInReceipt("pending", 1_780_000_000_000L, CommandStatus.QUEUED))
        var history = 0
        var refresh = 0
        compose.setContent { SentriAppTheme { SafeWalkContent {
            InspectionWalkScreen(unit, initial, onRefresh = { refresh++ }, onPrevious = {}, onNext = {},
                onCheckIn = {}, onBack = {}, onCheckInHistoryOpen = { history++ })
        } } }
        compose.onNodeWithTag("walk-log").performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_local_check_in_open)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_refresh)).performClick()
        assertEquals(1, refresh)
        compose.onNodeWithTag("walk-log").performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_check_in_history_open)).performClick()
        assertEquals(1, history)
    }

    @Test fun endWalkStaysInHeaderAndUsesExistingIndependentConfirmation() {
        var writes = 0
        compose.setContent { SentriAppTheme { SafeWalkContent {
            InspectionWalkScreen(unit, state(), onRefresh = {}, onPrevious = {}, onNext = {},
                onCheckIn = { writes++ }, onBack = {})
        } } }
        val end = compose.onNodeWithTag("walk-end").fetchSemanticsNode().boundsInRoot
        val segment = compose.onNodeWithTag("walk-segment").fetchSemanticsNode().boundsInRoot
        assertTrue(end.bottom <= segment.top)
        compose.onNodeWithTag("walk-end").performClick()
        assertEquals(0, writes)
        compose.onNodeWithText(context.getString(R.string.inspection_check_in)).performClick()
        assertEquals(1, writes)
    }

    @Composable private fun SafeWalkContent(content: @Composable () -> Unit) {
        val view = LocalView.current
        SideEffect {
            view.windowInsetsController?.setSystemBarsAppearance(
                android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS)
        }
        Surface(Modifier.fillMaxSize(), color = SentriTheme.colors.background) {
            Box(Modifier.fillMaxSize().safeDrawingPadding()) { content() }
        }
    }

    private fun screenshot(name: String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput(name, 0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
    }
}
