package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.pigs.*
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class HomeUnitPickerRenderingTest {
    @get:Rule val compose = createComposeRule()
    @Test fun largeUnitDirectoryOnlyCreatesVisibleChoices() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val units = (1..200).map { n -> FarmUnit("u$n", "fixture", "单元$n", "Unit $n", "Z-A-$n", "AnimalHousing",
            "s", "A", "分区", "Section", "Z", "区", "Zone") }
        compose.setContent { SentriAppTheme { ConnectedHomeScreen(HomeLiveState(
            places = CachedResult(HomePlaces.from(Locations(units, emptyList())), DataSource.NETWORK, 1)),
            onRefresh = {}, onExit = {}) } }
        compose.onNodeWithText(context.getString(R.string.home_choose_unit)).performClick()
        val prefix = if (context.resources.configuration.locales[0].language == "zh") "单元" else "Unit "
        val composed = compose.onAllNodes(hasText(prefix, substring = true)).fetchSemanticsNodes().size
        assertTrue("Picker composed $composed choices for its first frame", composed < 20)
        val last = HomePlaces.from(Locations(units, emptyList())).sections.single().units.last()
        val name = if (context.resources.configuration.locales[0].language == "zh") last.nameCn else last.nameEn
        compose.onNodeWithTag("home-unit-picker-list").performScrollToIndex(199)
        compose.onNodeWithText(name).assertIsDisplayed().performClick()
        compose.onNodeWithText(name).assertIsDisplayed()
    }
}
