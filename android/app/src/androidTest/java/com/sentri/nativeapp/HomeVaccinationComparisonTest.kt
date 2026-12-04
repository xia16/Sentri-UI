package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.vaccination.VaccinationTask
import org.junit.Rule
import org.junit.Test

class HomeVaccinationComparisonTest {
    @get:Rule val compose = createComposeRule()
    @Test fun comparisonHomeAndScheduleIgnoreAnExistingVaccinationCatalog() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val unit = FarmUnit("u", "fixture", "单元", "Unit", "Z-A-1", "AnimalHousing",
            "s", "A", "分区", "Section", "Z", "区", "Zone")
        val catalog = object : AbstractList<VaccinationTask>() {
            override val size: Int get() = error("Comparison Home touched vaccination data")
            override fun get(index: Int): VaccinationTask = error("Comparison Home read a vaccination task")
        }
        compose.setContent { SentriAppTheme { ConnectedHomeScreen(HomeLiveState(
            places = CachedResult(HomePlaces.from(Locations(listOf(unit), emptyList())), DataSource.NETWORK, 1),
            vaccination = CachedResult(catalog, DataSource.NETWORK, 1)), onRefresh = {}, onExit = {}) } }
        compose.onNodeWithTag("home-heading-vaccination").assertDoesNotExist()
        compose.onAllNodesWithText(context.getString(R.string.wb_schedule_link))[0].performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.wb_how_to_read)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.wb_vaccination)).assertDoesNotExist()
    }
}
