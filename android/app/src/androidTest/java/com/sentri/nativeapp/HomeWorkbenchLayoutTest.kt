package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import org.junit.Rule
import org.junit.Test

/** Focused layout/navigation checks; does not touch auth storage or send business writes. */
class HomeWorkbenchLayoutTest {
    @get:Rule val compose = createComposeRule()
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val unit = FarmUnit("unit-7", "fixture-farm", "七单元", "Unit 7", "Z-A-7", "AnimalHousing",
        "section-a", "A", "妊娠舍", "Gestation", "Z", "生产区", "Production zone")
    private fun show() {
        val task = TaskMetadata("task", "fixture-farm", ProductionTaskKind.PREGNANCY, ProductionTaskStatus.RUNNING,
            null, null, null, null, null, null, TaskBatch("batch", "31", null, null, emptyList()),
            TaskPlan("2026-10-28T00:00:00+08:00", 3),
            listOf(TaskPigReference("pig", false, "000281", null, "Z-A-7-P1", null)), emptyList(), emptyList(), emptyList())
        val state = HomeLiveState(account = AccountContext(Identity("u", "u", null, "worker", emptyList()),
            Farm("fixture-farm", "Layout sample", "Asia/Shanghai")),
            places = CachedResult(HomePlaces.from(Locations(listOf(unit), emptyList())), DataSource.NETWORK, 1),
            production = CachedResult(listOf(task), DataSource.NETWORK, 1),
            vaccination = CachedResult(emptyList(), DataSource.NETWORK, 1),
            transfer = CachedResult(emptyList(), DataSource.NETWORK, 1),
            savedWork = HomeSavedWork(0, 0, 0))
        compose.setContent { SentriAppTheme { ConnectedHomeScreen(state, onRefresh = {}, onExit = {}) } }
    }
    @Test fun overviewHasTilesAndFourSectionsAndScheduleClosesBack() {
        show()
        compose.onNodeWithText(context.getString(R.string.wb_production)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.connected_batch, "31")).assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.home_saved_work)).assertIsDisplayed()
        screenshot("home-revision-overview.png")
        compose.onNode(hasScrollAction()).performScrollToNode(hasText(context.getString(R.string.wb_other)))
        compose.onNodeWithText(context.getString(R.string.wb_other)).assertIsDisplayed()
        compose.onNode(hasScrollAction()).performScrollToNode(hasText(context.getString(R.string.wb_production)))
        compose.onAllNodesWithText(context.getString(R.string.wb_schedule_link))[0].performClick()
        compose.waitUntil(5_000) { compose.onAllNodesWithTag("schedule-shell").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText(context.getString(R.string.home_tab_home)).assertDoesNotExist()
        compose.onNodeWithContentDescription(context.getString(R.string.wb_how_to_read)).performClick()
        compose.onNodeWithText(context.getString(R.string.wb_tap_row)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.home_close)).performClick()
        compose.onNodeWithText(context.getString(R.string.home_tab_home)).assertIsDisplayed()
    }
    @Test fun unitHasCompactHubAndFullTaskCard() {
        show()
        compose.onNodeWithText(context.getString(R.string.home_choose_unit)).performClick()
        compose.onNodeWithText(if (context.resources.configuration.locales[0].language == "zh") "七单元" else "Unit 7").performClick()
        compose.onNodeWithText(context.getString(R.string.home_inspect_unit)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.wb_environment)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.wb_schedule_link)).assertDoesNotExist()
        screenshot("home-revision-unit.png")
        compose.onNode(hasScrollAction()).performScrollToNode(hasContentDescription(context.getString(R.string.home_revision_pigs_in_task, 1)))
        compose.onNodeWithContentDescription(context.getString(R.string.home_revision_pigs_in_task, 1)).assertIsDisplayed()
    }
    private fun showGroupedCards(count: Int, selectedUnit: FarmUnit? = null, vaccinationCount: Int = count) {
        val cards = listOf("production", "vaccination").flatMap { category -> (1..if (category == "vaccination") vaccinationCount else count).map { index ->
            HomeCardDisplay("$category:$index", category, category, "$category-$index", index,
                "$index pigs", null, runKnown = false)
        } }
        compose.setContent { SentriAppTheme {
            ConnectedWorkbenchContent(HomeLiveState(), cards, selectedUnit, "Asia/Shanghai", 0,
                onOpen = {}, onSchedule = {}, closedCount = 0, onClosed = {}, scopeKey = "fixture", unitHub = {})
        } }
    }
    private fun verifyIndependentFolds(selectedUnit: FarmUnit?) {
        showGroupedCards(5, selectedUnit)
        compose.onAllNodesWithContentDescription(context.getString(R.string.home_revision_task_count, 5))[0].assertExists()
        compose.onNodeWithText("production-5").assertDoesNotExist()
        val list = compose.onNode(hasScrollAction())
        list.performScrollToNode(hasTestTag("home-more-production"))
        compose.onNodeWithTag("home-more-production").assertTextContains(context.getString(R.string.home_revision_show_more, 1)).performClick()
        list.performScrollToNode(hasText("production-5"))
        compose.onNodeWithText("production-5").assertIsDisplayed()
        screenshot(if (selectedUnit == null) "home-fold-expanded.png" else "home-fold-unit-expanded.png")
        list.performScrollToNode(hasTestTag("home-more-vaccination"))
        compose.onNodeWithTag("home-more-vaccination").assertTextContains(context.getString(R.string.home_revision_show_more, 1))
        compose.onNodeWithText("vaccination-5").assertDoesNotExist()
        list.performScrollToNode(hasTestTag("home-more-production"))
        compose.onNodeWithTag("home-more-production").performClick()
        compose.waitForIdle()
        compose.onNodeWithText("production-5").assertDoesNotExist()
        list.performScrollToNode(hasTestTag("home-more-vaccination"))
        compose.onNodeWithTag("home-more-vaccination").performClick()
        list.performScrollToNode(hasText("vaccination-5"))
        compose.onNodeWithText("vaccination-5").assertIsDisplayed()
        compose.onNodeWithText("production-5").assertDoesNotExist()
    }
    @Test fun overviewLimitsEachSourceToFourAndExpandsIndependently() = verifyIndependentFolds(null)
    @Test fun fiveUnitTasksGroupAndCanExpandSeveralCategories() {
        showGroupedCards(4, unit, vaccinationCount = 1)
        val list = compose.onNodeWithTag("home-unit-list")
        compose.onNodeWithTag("home-unit-group-production").assertIsDisplayed()
        compose.onNodeWithText("production-1").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.wb_schedule_link)).assertDoesNotExist()
        screenshot("home-unit-grouped.png")
        list.performScrollToNode(hasTestTag("home-unit-group-vaccination"))
        compose.onNodeWithTag("home-unit-group-vaccination").performClick()
        list.performScrollToNode(hasText("vaccination-1"))
        compose.onNodeWithText("vaccination-1").assertIsDisplayed()
        list.performScrollToNode(hasText("production-4"))
        compose.onNodeWithText("production-4").assertIsDisplayed()
        list.performScrollToNode(hasTestTag("home-unit-group-production"))
        screenshot("home-unit-expanded.png")
        compose.onNodeWithTag("home-unit-group-production").performClick()
        compose.onNodeWithText("production-1").assertDoesNotExist()
        list.performScrollToNode(hasText("vaccination-1"))
        compose.onNodeWithText("vaccination-1").assertIsDisplayed()
    }
    @Test fun fourUnitTasksStayFlatWithoutCategoryHeadings() {
        showGroupedCards(2, unit)
        compose.onNodeWithTag("home-unit-group-production").assertDoesNotExist()
        compose.onNodeWithTag("home-heading-production").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.wb_schedule_link)).assertDoesNotExist()
        compose.onNodeWithText("production-1").assertIsDisplayed()
        screenshot("home-unit-flat.png")
        compose.onNodeWithTag("home-unit-list").performScrollToNode(hasText("vaccination-2"))
        compose.onNodeWithText("vaccination-2").assertIsDisplayed()
    }
    @Test fun unitExpandsFirstNonemptyCategory() {
        showGroupedCards(0, unit, vaccinationCount = 5)
        compose.onNodeWithTag("home-unit-group-production").assertDoesNotExist()
        compose.onNodeWithText("vaccination-1").assertIsDisplayed()
        compose.onNodeWithTag("home-unit-group-vaccination").performClick()
        compose.onNodeWithText("vaccination-1").assertDoesNotExist()
    }
    @Test fun unitDefaultsAfterLoadingButPreservesManualCollapseUntilScopeChanges() {
        val cards = androidx.compose.runtime.mutableStateOf(emptyList<HomeCardDisplay>())
        val selectedUnit = androidx.compose.runtime.mutableStateOf(unit)
        compose.setContent { SentriAppTheme {
            ConnectedWorkbenchContent(HomeLiveState(), cards.value, selectedUnit.value, "Asia/Shanghai", 0,
                onOpen = {}, onSchedule = {}, closedCount = 0, onClosed = {}, scopeKey = "fixture", unitHub = {})
        } }
        compose.runOnIdle { cards.value = (1..5).map { index ->
            HomeCardDisplay("vaccination:$index", "vaccination", "Vaccination", "vaccination-$index", index,
                "$index pigs", null, runKnown = false)
        } }
        compose.onNodeWithText("vaccination-1").assertIsDisplayed()
        compose.onNodeWithTag("home-unit-group-vaccination").performClick()
        compose.runOnIdle { cards.value = cards.value.map { it.copy(count = (it.count ?: 0) + 1) } }
        compose.onNodeWithText("vaccination-1").assertDoesNotExist()
        compose.runOnIdle { selectedUnit.value = unit.copy(id = "unit-8") }
        compose.onNodeWithText("vaccination-1").assertIsDisplayed()
    }
    @Test fun transferCardShowsRouteAndFooterOpensTask() {
        var opened = 0
        val card = HomeCardDisplay("transfer:31", "other", "Pig transfer", "Batch 000031", 10,
            "10 pigs remaining to move", null, done = 4, total = 14, runKnown = false,
            routeFrom = "Gestation · Unit 7", routeTo = "Farrowing · Unit 6", scopeLabel = "Unit 7")
        compose.setContent { SentriAppTheme {
            ConnectedFullTaskCard(card, "Asia/Shanghai", 0) { opened++ }
        } }
        compose.onNodeWithText("Gestation · Unit 7").assertIsDisplayed()
        compose.onNodeWithText("Farrowing · Unit 6").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.home_view_task)).assertIsDisplayed()
        screenshot("home-transfer-compact-card.png")
        compose.onNodeWithText(context.getString(R.string.home_view_task)).performClick()
        compose.runOnIdle { org.junit.Assert.assertEquals(1, opened) }
    }
    @Test fun exactlyFourTasksNeedNoMoreButton() {
        showGroupedCards(4)
        compose.onNode(hasScrollAction()).performScrollToNode(hasText("production-4"))
        compose.onNodeWithText("production-4").assertIsDisplayed()
        compose.onNodeWithTag("home-more-production").assertDoesNotExist()
        compose.onNode(hasScrollAction()).performScrollToNode(hasText("vaccination-4"))
        compose.onNodeWithText("vaccination-4").assertIsDisplayed()
        compose.onNodeWithTag("home-more-vaccination").assertDoesNotExist()
    }
    private fun screenshot(name: String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput(name, 0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
    }

    // Ordinary scroll columns already contain their off-screen nodes.
    private fun SemanticsNodeInteraction.performScrollToNode(matcher: SemanticsMatcher): SemanticsNodeInteraction {
        compose.onNode(matcher).performScrollTo()
        return this
    }

}
