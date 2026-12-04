package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class InspectionActionsLayoutTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val pig = PigProfileFixture.pig.copy(earTag = "000281", earNotch = null, lifecycle = "ACTIVE", role = "PRODUCTION_SOW",
        sex = "FEMALE", breederProductionStatus = "PREGNANT", currentBatchId = "batch",
        batch = PigProfileFixture.pig.batch?.copy(id = "batch", serial = "20", farmId = PigProfileFixture.scope.farmId))
    private val unit = FarmUnit(pig.location!!.unitId, pig.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
    private val task = TaskCatalogFixture.metadata.copy(id = "pregnancy", kind = ProductionTaskKind.PREGNANCY,
        status = ProductionTaskStatus.SCHEDULED, batch = TaskCatalogFixture.metadata.batch.copy(serial = "20"),
        pigs = listOf(TaskCatalogFixture.metadata.pigs.first().copy(id = pig.id)))
    private fun state(multiple: Boolean = false) = InspectionWalkState(PigProfileFixture.lease, unit,
        selectedPigs = if (multiple) linkedMapOf(pig.id to pig, "second" to pig.copy(id = "second", earTag = "000282")) else mapOf(pig.id to pig))

    @Test fun singlePigUsesEightTilesAndProductionRowsWithWorkingReadOnlyRoutes() {
        var opened: String? = null
        var reads = 0
        compose.setContent { SentriAppTheme { Surface { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            InspectionWalkScreen(unit, state(), onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                productionTasks = listOf(task, task.copy(id = "foreign", farmId = "other"), task.copy(id = "done", status = ProductionTaskStatus.COMPLETED)),
                onProductionTaskOpen = { opened = it.id }, productionTaskContent = { Text("Task detail fixture") },
                onPigOpen = { reads++ }, enableActionVerification = true)
        } } } }
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        assertGrid()
        compose.onNodeWithTag("production-task-foreign").assertDoesNotExist()
        compose.onNodeWithTag("production-task-done").assertDoesNotExist()
        compose.onNodeWithTag("production-task-pregnancy").assertIsDisplayed()
        compose.onNodeWithTag("production-abortion").assertIsDisplayed()
        compose.onNodeWithTag("production-batch").performScrollTo().assertIsDisplayed()
        screenshot("inspection-actions-single.png")
        compose.onNodeWithTag("production-task-pregnancy").performScrollTo().performClick()
        assertEquals("pregnancy", opened)
        compose.onNodeWithText("Task detail fixture").assertIsDisplayed()
        back()
        compose.onNodeWithTag("production-abortion").performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_production_write_pending)).assertIsDisplayed()
        compose.onNodeWithTag("production-abortion-save").assertDoesNotExist()
        back()
        compose.onNodeWithTag("production-batch").performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_production_move_batch)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.inspection_production_remove_batch)).assertIsNotEnabled()
        back()
        compose.onNodeWithTag("actions-subject").performClick()
        assertEquals(1, reads)
        assertEquals("batch", pig.currentBatchId)
    }

    @Test fun searchDockOpensTheSameSinglePigMenu() {
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, state(), onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                productionTasks = listOf(task), enableActionVerification = true)
        } }
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_find_pig)).performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        assertGrid()
        compose.onNodeWithTag("production-task-pregnancy").performScrollTo().assertIsDisplayed()
        screenshot("inspection-actions-search.png")
    }

    @Test fun multiplePigsOmitEditAndProductionWithEightActions() {
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, state(multiple = true), onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                productionTasks = listOf(task), enableActionVerification = true)
        } }
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        compose.onNodeWithTag("verify-action-EDIT").assertDoesNotExist()
        compose.onNodeWithTag("actions-production").assertDoesNotExist()
        screenshot("inspection-actions-multiple.png")
    }

    @Test fun moreThanThreeProductionRowsStayInOneListWithWorkingTaskRoutes() {
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, state(), onRefresh = {}, onPrevious = {}, onNext = {}, onCheckIn = {}, onBack = {},
                productionTasks = listOf(task, task.copy(id = "second"), task.copy(id = "third")), enableActionVerification = true)
        } }
        compose.onNodeWithText(context.getString(R.string.inspection_more_actions)).performClick()
        compose.onNodeWithTag("production-group-pregnancy").assertDoesNotExist()
        compose.onNodeWithTag("production-task-second").performScrollTo().assertIsDisplayed()
        compose.onNodeWithTag("production-abortion").performScrollTo().assertIsDisplayed()
        compose.onNodeWithTag("production-group-shared").assertDoesNotExist()
        compose.onNodeWithTag("production-batch").performScrollTo().assertIsDisplayed()
        screenshot("inspection-actions-flat-production.png")
    }

    private fun assertGrid() {
        compose.onNodeWithTag("actions-everyday").assertIsDisplayed()
        compose.onNodeWithTag("verify-action-EDIT").assertDoesNotExist()
        val names = listOf("CONDITION", "TREAT", "RESOLVE", "CARE", "TRANSFER", "NOTE", "MEASURE", "FEED")
        val rects = names.map { compose.onNodeWithTag("verify-action-$it").assertIsDisplayed().fetchSemanticsNode().boundsInRoot }
        assertEquals(rects[0].top, rects[3].top, 1f)
        assertTrue(rects[4].top > rects[0].bottom)
        assertTrue(rects[0].left < rects[1].left && rects[1].left < rects[2].left && rects[2].left < rects[3].left)
        compose.onNodeWithText(context.getString(R.string.inspection_verify_verification_label)).assertDoesNotExist()
    }
    private fun back() { compose.onAllNodesWithText(context.getString(R.string.home_back)).onLast().performClick() }
    private fun screenshot(name: String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput(name, 0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
    }
}
