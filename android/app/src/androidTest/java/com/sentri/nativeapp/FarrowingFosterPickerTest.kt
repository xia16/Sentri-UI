package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.production.*
import org.junit.Rule
import org.junit.Test

class FarrowingFosterPickerTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private fun row(id: String, unit: String, count: Int, at: String) = FarrowingRoomRow(
        FarrowingPig(id, id, null, false, TaskPigLocation("pen-$unit", unit, unit, "A1"),
            FarrowingResult(FarrowingStatus.COMPLETED, false, 0, 0, count, at, at, null, null, null, null,
                emptyList(), listOf(PigletCount(FarrowingPigletType.HEALTHY, 4)), emptyList())),
        FarrowingRoomStatus.DONE, null, 4, 0)

    @Test fun fosterUsesAFullPageAndCanChooseAnEmptyReceivingLitter() {
        val source = row("SOURCE", "unit", 2, "2026-11-05T01:00:00Z")
        val empty = row("EMPTY", "unit", 0, "2026-11-06T01:00:00Z")
        val other = row("OTHER", "other", 1, "2026-11-08T01:00:00Z")
        val farm = PigProfileFixture.scope.farmId
        val units = listOf(FarmUnit("unit", farm, "一单元", "Unit 1", "unit", "AnimalHousing"),
            FarmUnit("other", farm, "二单元", "Unit 2", "other", "AnimalHousing"))
        compose.setContent { SentriAppTheme {
            FarrowingPigletPage(source, listOf(source, empty, other), units, null, {}, openFoster = true, timezone = "Asia/Shanghai")
        } }
        compose.onNodeWithTag("farrowing-foster-picker").assertIsDisplayed()
        compose.onNodeWithText("OTHER").assertDoesNotExist()
        compose.onNode(hasText("EMPTY") and hasClickAction()).performClick()
        compose.onNodeWithTag("farrowing-piglets").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_foster_to, "EMPTY · " + context.getString(R.string.inspection_pen_code, "A1"))).assertIsDisplayed()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithTag("farrowing-foster-picker").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_receive_piglets)).performClick()
        compose.onNodeWithText("EMPTY").assertDoesNotExist()
        compose.onNodeWithTag("farrowing-foster-search").performTextInput("OTHER")
        compose.onNode(hasAnyAncestor(hasTestTag("farrowing-foster-sow-OTHER")) and hasClickAction()).performClick()
        compose.onNodeWithTag("farrowing-piglets").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_foster_from, "OTHER · " + context.getString(R.string.inspection_pen_code, "A1"))).assertIsDisplayed()
    }
}
