package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import java.util.UUID
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.FarrowingPig
import com.sentri.nativeapp.production.TaskPigLocation
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class FarrowingSharedActionTest {
    @get:Rule val compose = createComposeRule()
    @Test fun conditionEntryOpensRecordHealthWithoutAnExtraActionPage() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val unit = FarmUnit("unit", PigProfileFixture.scope.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
        val pig = PigProfileFixture.pig
        var returns = 0
        val state = InspectionWalkState(PigProfileFixture.lease, unit, selectedPigs = mapOf(pig.id to pig))
        val callbacks = InspectionHealthCallbacks(
            load = { com.sentri.nativeapp.health.HealthSnapshot(listOf(
                com.sentri.nativeapp.health.PigHealthWorkspace(pig.id, emptyList(), emptyList(), "ACTIVE")), emptyList(), emptyList()) },
            saved = { emptyList() }, submit = { error("Read-only entry test") }, changed = {})
        compose.setContent { SentriAppTheme { InspectionWalkScreen(unit, state, {}, {}, {}, {}, {},
            healthCallbacks = callbacks, enableActionVerification = false,
            actionEntry = InspectionActionEntry("condition-entry", unit.id, setOf(pig.id), InspectionVerifyAction.CONDITION),
            onActionEntryClosed = { returns++ }) } }
        compose.onNodeWithTag("health-condition-field").assertExists()
        compose.onNodeWithText(context.getString(R.string.hu_record_health)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(verifyActionLabel(InspectionVerifyAction.CONDITION))).assertDoesNotExist()
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.runOnIdle { assertEquals(1, returns) }
    }
    @Test fun noteEntryUsesTheExistingFormAndReturnsOnceOnCancel() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val unit = FarmUnit("unit", PigProfileFixture.scope.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
        val pig = PigProfileFixture.pig
        var returns = 0
        val state = InspectionWalkState(PigProfileFixture.lease, unit, selectedPigs = mapOf(pig.id to pig))
        compose.setContent { SentriAppTheme { InspectionWalkScreen(unit, state, {}, {}, {}, {}, {},
            actionEntry = InspectionActionEntry("from-farrowing", unit.id, setOf(pig.id), InspectionVerifyAction.NOTE),
            onActionEntryClosed = { returns++ }) } }
        compose.onNodeWithTag("verify-note").assertExists()
        compose.onAllNodesWithText(context.getString(verifyActionLabel(InspectionVerifyAction.NOTE))).assertCountEquals(1)
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.runOnIdle { assertEquals(1, returns) }
    }
    @Test fun batchPickerKeepsSelectionThroughFiltersAndWaitsForTheReader() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val unit = FarmUnit("unit", PigProfileFixture.scope.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
        val first = PigProfileFixture.pig.copy(earTag = "FIRST-001")
        val second = first.copy(id = "second", earTag = "SECOND-002", health = null,
            location = first.location?.copy(penLocation = "Z-S-U-R-2"))
        val outside = second.copy(id = "outside", earTag = "OUTSIDE-003", location = second.location?.copy(unitId = "other"))
        val dbName = "farrowing-action-${UUID.randomUUID()}"
        val viewModels = androidx.lifecycle.ViewModelStore()
        var request: FarrowingSharedAction? = null
        SqliteSnapshotCache(context, dbName).use { cache ->
            try {
                val model = FarrowingTaskViewModel(FarrowingVisitDraftStore(cache, {}), {}, unitPigs = { _, _, _ ->
                    CachedResult(UnitPigProfileRoster(unit.id, listOf(first, second, outside), 3), DataSource.CACHE, 1)
                }).also { viewModels.put("batch", it); it.bind(PigProfileFixture.lease, "farrowing") }
                val sow = FarrowingRoomRow(FarrowingPig(first.id, first.earTag, null, false,
                    TaskPigLocation("Z-S-U-R-1", unit.id, "U", "1"), null, parity = 2),
                    FarrowingRoomStatus.AWAITING, 0, null, null)
                compose.setContent { SentriAppTheme {
                    FarrowingActionSelection(unit, InspectionVerifyAction.NOTE, setOf(first.id), model, {},
                        taskRows = mapOf(first.id to sow), simulateScanner = false, onUse = { request = it })
                } }
                compose.onNodeWithText(context.getString(R.string.fr_batch_next)).assertIsNotEnabled()
                compose.waitUntil(5_000) { compose.onAllNodesWithText("FIRST-001").fetchSemanticsNodes().isNotEmpty() }
                compose.onNodeWithTag("farrowing-batch-sow-${first.id}").assertIsDisplayed()
                compose.onNodeWithText(context.getString(R.string.fr_due_today)).assertIsDisplayed()
                compose.onNodeWithText("OUTSIDE-003").assertDoesNotExist()
                compose.onNodeWithText("FIRST-001").performClick()
                compose.onNodeWithTag("farrowing-batch-search").performTextInput("002")
                compose.waitUntil(5_000) { compose.onAllNodesWithText("FIRST-001").fetchSemanticsNodes().isEmpty() }
                compose.onNodeWithText("SECOND-002").assertIsDisplayed()
                compose.onNodeWithContentDescription(context.getString(R.string.fr_search_clear)).performClick()
                compose.onNodeWithContentDescription(context.getString(R.string.fr_filter)).performClick()
                compose.onNodeWithText(context.getString(R.string.fr_batch_other)).performClick()
                compose.onNodeWithText(context.getString(R.string.fr_batch_show, 1)).performClick()
                compose.onNodeWithTag("farrowing-batch-filter-count").assertIsDisplayed()
                compose.onNodeWithText("FIRST-001").assertDoesNotExist()
                compose.onNodeWithText("SECOND-002").assertIsDisplayed()
                compose.onNodeWithContentDescription(context.getString(R.string.fr_scan)).performClick()
                compose.onNodeWithText(context.getString(R.string.fr_batch_wait_reader)).assertIsDisplayed()
                compose.onNodeWithContentDescription(context.getString(R.string.fr_filter)).assertIsDisplayed()
                compose.onNodeWithText(context.getString(R.string.fr_stop)).performClick()
                compose.onNodeWithText(context.getString(R.string.fr_batch_next_one)).performClick()
                compose.runOnIdle {
                    assertEquals(InspectionVerifyAction.NOTE, request?.action)
                    assertEquals(listOf(first.id), request?.pigs?.map { it.id })
                }
            } finally { viewModels.clear() }
        }
        context.deleteDatabase(dbName)
    }

}
