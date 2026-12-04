package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.pigs.FarmUnit
import org.junit.Rule
import org.junit.Test

class HomeEagerRenderingTest {
    @get:Rule val compose = createComposeRule()
    @Test fun expandedUnitCategoryRendersEveryTaskBeforeScrolling() {
        val unit = FarmUnit("u", "fixture", "单元", "Unit", "Z-A-1", "AnimalHousing")
        val cards = (1..30).map { i -> HomeCardDisplay("production:$i", "production", "Production", "Task $i",
            i, "$i pigs", null, runKnown = false) }
        compose.setContent { SentriAppTheme { ConnectedWorkbenchContent(HomeLiveState(), cards, unit,
            "Asia/Shanghai", 0, {}, {}, 0, {}, unitHub = {}) } }
        compose.onAllNodes(hasText("Task ", substring = true)).assertCountEquals(30)
        compose.onNodeWithText("Task 30").performScrollTo().assertIsDisplayed()
    }
}
