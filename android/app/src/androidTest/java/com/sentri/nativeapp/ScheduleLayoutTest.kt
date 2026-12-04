package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.runtime.*
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.Text
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import java.util.concurrent.atomic.AtomicBoolean
import org.junit.Assert.assertTrue
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import org.junit.Rule
import org.junit.Test
import java.util.*

/** The two-row design sample: never applied to the live farm's task data. */
class ScheduleLayoutTest {
    @get:Rule val compose = createComposeRule()
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    @Test fun matchesFarrowingBoardAndShowsWeekDetailsAndPaging() {
        val now = Calendar.getInstance(TimeZone.getTimeZone("Asia/Shanghai")).apply {
            clear(); set(2021, 6, 8, 12, 0)
        }.timeInMillis
        val cards = listOf(
            HomeCardDisplay("p:28", "production", "Farrowing", "Batch 000028", 2, "2 sows", "2021-07-07T00:00:00+08:00", 6,
                scheduleLabel = "000028", scheduleCells = mapOf("2021-07-07" to "d4", "2021-07-08" to "o2", "2021-07-09" to "p5", "2021-07-10" to "p4", "2021-07-11" to "p3")),
            HomeCardDisplay("p:27", "production", "Processing", "Batch 000027", 4, "4 litters", "2021-07-06T00:00:00+08:00", 4,
                scheduleLabel = "000027", scheduleCells = mapOf("2021-07-06" to "d4", "2021-07-07" to "d4", "2021-07-08" to "n", "2021-07-09" to "p4")))
        compose.setContent { SentriAppTheme {
            ConnectedHomeSchedule(cards, "Asia/Shanghai", now, "production", "Farrowing", onFilter = {}, onClose = {}, onOpen = {})
        } }
        compose.waitUntil(5000) { compose.onAllNodesWithTag("schedule-board").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("000028").assertIsDisplayed()
        compose.onNodeWithText("000027").assertIsDisplayed()
        compose.onAllNodesWithText("5").assertCountEquals(2)
        compose.onNodeWithTag("schedule-today-ring").assertWidthIsEqualTo(28.dp).assertHeightIsEqualTo(28.dp)
        compose.onAllNodesWithText("–").assertCountEquals(0)
        compose.onAllNodesWithText("·").assertCountEquals(0)
        screenshot("schedule-reference-board.png")
        compose.onNodeWithText("000028").performClick()
        compose.onNodeWithText("Batch 000028").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.wb_row_planned, "5")).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithText(context.getString(R.string.home_schedule_week_next, 28)).performClick()
        compose.waitUntil(5000) { compose.onAllNodesWithTag("schedule-board").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText(context.getString(R.string.home_schedule_week_context, 28, "Farrowing")).assertIsDisplayed()
    }
    @Test fun emptyWeekHasCenteredCalendarState() {
        compose.setContent { SentriAppTheme {
            ConnectedHomeSchedule(emptyList(), "Asia/Shanghai", System.currentTimeMillis(), "production", "Unit 7",
                onFilter = {}, onClose = {}, onOpen = {})
        } }
        compose.waitUntil(5000) { compose.onAllNodesWithTag("schedule-empty").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText(context.getString(R.string.wb_nothing_planned)).assertIsDisplayed()
        compose.onNodeWithTag("schedule-today-ring").assertWidthIsEqualTo(28.dp).assertHeightIsEqualTo(28.dp)
        screenshot("schedule-empty.png")
    }
    @Test fun loadingPageCanCloseImmediatelyAndCancelsItsWork() {
        val started = AtomicBoolean(false)
        val cancelled = AtomicBoolean(false)
        compose.setContent { SentriAppTheme {
            var visible by remember { mutableStateOf(true) }
            val loader: suspend () -> List<HomeCardDisplay> = remember {
                {
                    started.set(true)
                    try { delay(10_000); emptyList() }
                    finally { cancelled.set(true) }
                }
            }
            Box {
                Text("Home retained")
                HomeScheduleRoute(visible, "scope", "Asia/Shanghai", 0, "production", "Farrowing", false,
                    loader, onFilter = {}, onClose = { visible = false }, onOpen = {})
            }
        } }
        compose.waitUntil(3000) { started.get() }
        compose.onNodeWithText(context.getString(R.string.wb_loading)).assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.home_close)).performClick()
        compose.waitUntil(3000) { cancelled.get() }
        compose.onNodeWithTag("schedule-shell").assertDoesNotExist()
        compose.onNodeWithText("Home retained").assertIsDisplayed()
        assertTrue(cancelled.get())
    }
    private fun screenshot(name: String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput(name, 0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
    }
}
