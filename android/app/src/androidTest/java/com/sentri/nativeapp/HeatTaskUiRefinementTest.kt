package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Necessary checks for changed routing/selection; no real backend writes. */
class HeatTaskUiRefinementTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val pigs = listOf(
        EstrusPig("p1", "000312", null, false, null, null, location = TaskPigLocation("Z-7-A1", "u7", "Unit 7", "A1")),
        EstrusPig("p2", "000318", null, false, EstrusStatus.SIGNS_OF_ESTRUS, null, location = TaskPigLocation("Z-7-A1", "u7", "Unit 7", "A1")),
        EstrusPig("p3", "000326", null, false, EstrusStatus.IN_ESTRUS, "2026-11-05T09:20:00Z", true, location = TaskPigLocation("Z-7-B1", "u7", "Unit 7", "B1")))
    private val facts = mapOf("p1" to HeatRowFacts(0, null), "p2" to HeatRowFacts(-1, "11/5 09:20"), "p3" to HeatRowFacts(null, "11/5 09:20"))
    private val task = TaskMetadata("task", "farm", ProductionTaskKind.ESTRUS, ProductionTaskStatus.RUNNING,
        null, null, null, null, null, null, TaskBatch("batch", "000034", null, null, emptyList()), null,
        emptyList(), emptyList(), emptyList(), emptyList())
    private fun shot(name: String) {
        compose.waitForIdle()
        Thread.sleep(200)
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val bitmap = instrumentation.uiAutomation.takeScreenshot()
        val directory = java.io.File(context.getExternalFilesDir(null), "heat-ui").apply { mkdirs() }
        java.io.File(directory, "$name.png").outputStream().use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        bitmap.recycle()
    }
    @Test fun filtersAreDraftUntilShowAndRespectActiveLens() {
        var applied: HeatFilter? = null
        compose.setContent { SentriAppTheme { HeatFilterSheet(HeatFilter(), pigs, "waiting", facts, {}, { applied = it }) } }
        compose.onNodeWithContentDescription(context.getString(R.string.ht_observation_filter) + ": " + context.getString(R.string.ht_all)).performClick()
        compose.onNodeWithText(context.getString(R.string.ht_signs)).performClick()
        assertNull(applied)
        shot("filter")
        compose.onNodeWithText(context.getString(R.string.inspection_filter_show_count, 1)).performClick()
        assertEquals(HeatFilter(observation = "signs"), applied)
    }
    @Test fun selectionKeepsOutsidePicksWhileSearchingAndExcludesConfirmed() {
        var selected by mutableStateOf(listOf("p1"))
        var next = false
        compose.setContent { SentriAppTheme { HeatTaskSelection(pigs, selected, facts, { selected = it }, {}, { next = true }) } }
        compose.onNodeWithText("000326").assertDoesNotExist()
        compose.onNodeWithText("000318").performClick()
        compose.onNode(hasSetTextAction()).performTextInput("000312")
        assertEquals(setOf("p1", "p2"), selected.toSet())
        compose.onNodeWithText(context.getString(R.string.ht_next_count, 2)).performClick()
        assertTrue(next)
    }
    @Test fun recordingHasTwoOutcomesAndFixedFooterWhileConfirmedIsReadOnly() {
        var confirmed by mutableStateOf(false)
        compose.setContent { SentriAppTheme { key(confirmed) {
            HeatPigSheet(if (confirmed) pigs[2] else pigs[0], facts[if (confirmed) "p3" else "p1"], !confirmed,
                null, task, {}, null)
        } } }
        compose.onNodeWithText(context.getString(R.string.ht_in_heat)).performClick()
        compose.onAllNodesWithText(context.getString(R.string.ht_confirm_heat), substring = false).onLast().assertIsDisplayed()
        shot("record-heat")
        compose.runOnIdle { confirmed = true }
        compose.onNodeWithText(context.getString(R.string.ht_confirmed)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.ht_signs)).assertDoesNotExist()
        shot("in-heat")
    }
    @Test fun registeredPenMapIncludesEmptyPensWithoutInventingTaskMembers() {
        val roster = HomeUnitPenRoster("u7", 3, 0, listOf(HomePenCount("A1", 1, 2), HomePenCount("B1", 2, 1)),
            listOf(HomeRegisteredPen(1, "A1", 1), HomeRegisteredPen(2, "B1", 2), HomeRegisteredPen(3, "C1", 3)))
        var chosen: String? = null
        compose.setContent { SentriAppTheme { HeatTaskPenMap(roster, pigs, pigs, null, false, {}, {}, { chosen = it }) } }
        compose.onNodeWithTag("heat-map-pen:C1").assertIsNotEnabled()
        shot("pen-map")
        compose.onNodeWithText("A1").performClick()
        assertEquals("A1", chosen)
    }
}
