package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import org.junit.Rule
import org.junit.Test

class HeatTaskRoomTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    @Test fun unitRoomSearchesAcrossTaskAndOverviewIsNotFilteredByLens() {
        val units = listOf(
            FarmUnit("u7", "farm", "七单元", "Unit 7", "Z-A-7", "AnimalHousing", "section", "A", "配种舍", "Breeding", "Z", "生产区", "Production"),
            FarmUnit("u8", "farm", "八单元", "Unit 8", "Z-A-8", "AnimalHousing", "section", "A", "配种舍", "Breeding", "Z", "生产区", "Production"))
        val places = HomePlaces.from(Locations(units, emptyList()))
        val pigs = listOf(
            EstrusPig("p7", "E-7", null, false, EstrusStatus.SIGNS_OF_ESTRUS, null, location = TaskPigLocation("Z-A-7-P1", "u7", "7", "P1")),
            EstrusPig("p8", "E-8", null, false, EstrusStatus.IN_ESTRUS, null, true, location = TaskPigLocation("Z-A-8-P2", "u8", "8", "P2")))
        val meta = TaskMetadata("task", "farm", ProductionTaskKind.ESTRUS, ProductionTaskStatus.RUNNING,
            null, null, null, null, null, null, TaskBatch("batch", "000034", null, null, emptyList()), null,
            pigs.map { TaskPigReference(it.id, false, it.earTag, null, it.location?.locationCode, null) }, emptyList(), emptyList(), emptyList())
        val scoped = HomeTaskScopeProjector.project(listOf(meta), places, System.currentTimeMillis()).visible.single()
        val detail = EstrusTask("task", "farm", "batch", "RUNNING", pigs)
        compose.setContent { SentriAppTheme { HeatCheckTaskScreen(scoped, places, setOf("u7"),
            HomeEstrusDetailState(taskId = "task", result = CachedResult(detail, DataSource.CACHE, 1)), null, "Asia/Shanghai", {}) } }
        compose.waitUntil(10_000) { compose.onAllNodesWithText("E-7").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("E-7").assertIsDisplayed()
        compose.onNodeWithText("E-8").assertDoesNotExist()
        compose.onNodeWithContentDescription(context.getString(R.string.ht_find)).performClick()
        compose.onNodeWithTag("heat-task-search").performTextInput("E-8")
        compose.onNode(hasText("E-8") and hasClickAction() and !hasSetTextAction()).assertIsDisplayed()
        compose.onNode(hasText("E-8") and hasClickAction() and !hasSetTextAction()).performClick()
        compose.onAllNodesWithText(context.getString(R.string.ht_confirmed)).onLast().assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithTag("heat-task-search").assertIsDisplayed()
        compose.onAllNodesWithContentDescription(context.getString(R.string.home_back)).onLast().performClick()
        compose.onNodeWithTag("heat-task-search").assertDoesNotExist()
        compose.onNodeWithText("E-7").assertIsDisplayed()
    }

    @Test fun oldHeatSnapshotsRemainReadableAndNewSnapshotsKeepForecastDates() {
        val pig = EstrusPig("p", "E", null, false, null, null,
            lastEstrusAt = "2026-10-15T00:00:00Z", lastLactationAt = "2026-10-29T00:00:00Z")
        val task = EstrusTask("task", "farm", "batch", "RUNNING", listOf(pig))
        val encoded = ProductionTaskCodecs.estrus.encode(task)
        org.junit.Assert.assertEquals(task, ProductionTaskCodecs.estrus.decode(encoded))
        val old = org.json.JSONObject(encoded)
        old.getJSONObject("task").getJSONArray("pigs").getJSONObject(0).apply { remove("lastHeat"); remove("lastWean") }
        org.junit.Assert.assertEquals(task.copy(pigs = listOf(pig.copy(lastEstrusAt = null, lastLactationAt = null))), ProductionTaskCodecs.estrus.decode(old.toString()))
    }
}
