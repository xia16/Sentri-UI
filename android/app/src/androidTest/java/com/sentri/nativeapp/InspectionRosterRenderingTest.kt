package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import com.sentri.nativeapp.design.SentriPageRoute
import com.sentri.nativeapp.design.SentriButton
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class InspectionRosterRenderingTest {
    @get:Rule val compose = createComposeRule()
    @Test fun aPenWith163PigsRendersEveryRowAndScrollsWithoutPaging() {
        val unit = FarmUnit("large-unit", PigProfileFixture.scope.farmId, "单元", "Unit", "Z-S-U", "AnimalHousing")
        val pigs = (1..163).map { i -> PigProfileFixture.pig.copy(id = "pig-$i", earTag = "PIG-$i", earNotch = null,
            location = PigProfileFixture.pig.location!!.copy(unitId = unit.id, penLocation = "C1", penNumber = 1)) }
        var nextPages = 0
        val state = InspectionWalkState(unit = unit, lease = PigProfileFixture.lease,
            completeRoster = CachedResult(UnitPigProfileRoster(unit.id, pigs, 163), DataSource.NETWORK, 1))
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, state, {}, {}, { nextPages++ }, {}, {})
        } }
        val created = compose.onAllNodes(hasText("PIG-", substring = true)).fetchSemanticsNodes().size
        assertEquals("Every pig row should already be rendered", 163, created)
        compose.onNodeWithText("PIG-163").performScrollTo()
        compose.onNodeWithText("PIG-163").assertIsDisplayed()
        compose.runOnIdle { assertEquals(0, nextPages) }
    }
    @Test fun entrySelectsAllAndShowsAllThreeZeroCounts() {
        val context = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().targetContext
        val unit = FarmUnit("empty", PigProfileFixture.scope.farmId, "单元", "Unit", "Z-S-U", "AnimalHousing")
        compose.setContent { SentriAppTheme { InspectionWalkScreen(unit, InspectionWalkState(unit = unit), {}, {}, {}, {}, {}) } }
        compose.onNodeWithText(context.getString(R.string.inspection_lens_all)).assertIsSelected()
        compose.onAllNodesWithText("0").assertCountEquals(3)
    }


    @Test fun slideShowsHeaderAndTabsBeforeCreatingTheCompleteRosterWithoutSpinner() {
        val unit = FarmUnit("large-unit", PigProfileFixture.scope.farmId, "单元", "Unit", "Z-S-U", "AnimalHousing")
        val pigs = (1..163).map { PigProfileFixture.pig.copy(id = "pig-$it", earTag = "PIG-$it", semen = null) }
        val state = InspectionWalkState(unit = unit,
            completeRoster = CachedResult(UnitPigProfileRoster(unit.id, pigs, 163), DataSource.CACHE, 1))
        var open by mutableStateOf(false)
        compose.setContent { SentriAppTheme { Box(Modifier.fillMaxSize()) {
            SentriButton("Open walk", { open = true })
            SentriPageRoute(open, { open = false }) {
                InspectionWalkScreen(unit, state, {}, {}, {}, {}, { open = false })
            }
        } } }
        compose.mainClock.autoAdvance = false
        compose.onNodeWithText("Open walk").performClick()
        compose.mainClock.advanceTimeBy(64)
        compose.onNodeWithTag("walk-end").assertExists()
        compose.onNodeWithTag("walk-segment").assertExists()
        compose.onAllNodes(hasText("PIG-", substring = true)).assertCountEquals(0)
        compose.onAllNodes(SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsProperties.ProgressBarRangeInfo)).assertCountEquals(0)
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        compose.onAllNodes(hasText("PIG-", substring = true)).assertCountEquals(163)
    }
}
