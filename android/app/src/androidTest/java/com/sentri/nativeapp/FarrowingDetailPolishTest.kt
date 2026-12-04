package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Focused layout / draft checks; no authenticated account or backend writes. */
class FarrowingDetailPolishTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

    @Test fun sowDeathFooterAlignsAndConsequenceUsesTheDangerBanner() {
        compose.setContent { SentriAppTheme {
            FarrowingDeathSheet(FarrowingVisitDraft(), FarrowingLitterTotals(8), true, true, emptyList(), true,
                onBack = {}, onSowDeath = { _, _, _ -> }, onApply = { _, _ -> })
        } }
        compose.onNodeWithText(context.getString(R.string.fr_sow_death)).performClick()
        val hold = compose.onNodeWithTag("farrowing-sow-death-save")
        val back = compose.onNode(hasText(context.getString(R.string.fr_back)) and hasClickAction())
        val holdBounds = hold.fetchSemanticsNode().boundsInRoot
        val backBounds = back.fetchSemanticsNode().boundsInRoot
        assertEquals(backBounds.top, holdBounds.top, 1f)
        assertEquals(backBounds.bottom, holdBounds.bottom, 1f)
        compose.onNodeWithTag("farrowing-sow-death-consequence").performScrollTo().assertIsDisplayed()
        shot("sow-death")
        compose.onNodeWithText(context.getString(R.string.fr_sow_death_found)).performScrollTo().performClick()
        hold.assertIsEnabled()
        shot("sow-death-ready")
    }

    @Test fun finishedDeathFormKeepsStillbornAndMummifiedWithTheQuantityCap() {
        var saved: FarrowingDeaths? = null
        compose.setContent { SentriAppTheme {
            FarrowingDeathSheet(FarrowingVisitDraft(), FarrowingLitterTotals(2).finish(FarrowingFinishDetails()),
                true, true, emptyList(), true, onBack = {}, onKeep = { _, _ -> },
                onApply = { deaths, _ -> saved = deaths })
        } }
        fun increment(label: Int) = compose.onNodeWithContentDescription(
            context.getString(R.string.inspection_count_increase, context.getString(label)))
        increment(R.string.fr_dead_stillborn).performScrollTo().performClick()
        increment(R.string.fr_dead_mummified).performScrollTo().performClick()
        increment(R.string.fr_dead_crushed).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.fr_save)).performClick()
        compose.waitUntil { saved != null }
        assertEquals(FarrowingDeaths(stillborn = 1, mummified = 1), saved)
        shot("finished-piglet-deaths")
    }

    @Test fun fosterFilterUsesHorizontalUnitChipsAndLiveRangeResults() {
        val units = listOf("u7" to "Unit 7", "u8" to "Unit 8").map { (id, name) ->
            FarmUnit(id, "farm", name, name, id, "AnimalHousing", "section", "A", "分娩舍", "Farrowing", "Z", "生产区", "Production")
        }
        fun candidate(id: String, unit: String, days: Int, alive: Int) = FarrowingFosterCandidate(
            FarrowingRoomRow(FarrowingPig(id, id, null, false, TaskPigLocation("pen", unit, null, "A1"), null),
                FarrowingRoomStatus.DONE, null, 8, 0), days, alive)
        val rows = listOf(candidate("1", "u7", 0, 5), candidate("2", "u7", 3, 8), candidate("3", "u8", 1, 10))
        var applied: FarrowingFosterFilter? = null
        compose.setContent { SentriAppTheme {
            FarrowingFosterFilterSheet(FarrowingFosterFilter("u7"), "u7", rows, units, {}, { applied = it })
        } }
        compose.onNodeWithTag("farrowing-foster-days").assertIsDisplayed()
        compose.onNodeWithTag("farrowing-foster-alive").assertIsDisplayed()
        shot("filter-sows")
        compose.onNodeWithText("Unit 8").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_show, 1)).performClick()
        assertEquals("u8", applied?.unitId)
    }

    private fun shot(name: String) {
        compose.waitForIdle()
        Thread.sleep(200)
        val screenshot = InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()
        val dir = java.io.File(context.getExternalFilesDir(null), "farrowing-detail-polish").apply { mkdirs() }
        java.io.File(dir, "$name.png").outputStream().use { screenshot.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        screenshot.recycle()
    }
}
