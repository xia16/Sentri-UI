package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.farrowing.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class FarrowingFinishUiTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    @Test fun unsavedVisitBlocksFinishAndOptionalWeightKeepsCommaInput() {
        var visit by mutableStateOf(FarrowingVisitDraft(1))
        var draft by mutableStateOf(FarrowingFinishDraft())
        compose.setContent { SentriAppTheme { FarrowingFinishSheet("000418", FarrowingLitterTotals(8), visit,
            draft, true, false, false, false, { draft = it }, {}, onCommit = {}) } }
        compose.onNodeWithTag("farrowing-finish-hold").assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.fr_yes)).performClick()
        compose.onNodeWithTag("farrowing-finish-weight").performTextInput("12,5")
        compose.onNodeWithTag("farrowing-finish-weight").performImeAction()
        assertTrue(draft.assisted)
        assertEquals("12,5", draft.weightText)
        compose.runOnIdle { visit = FarrowingVisitDraft() }
        compose.onNodeWithTag("farrowing-finish-hold").assertIsEnabled()
        compose.onNodeWithTag("farrowing-finish-hold").assertHeightIsEqualTo(56.dp)
        compose.onNodeWithTag("farrowing-finish-back").assertHeightIsEqualTo(56.dp)
    }
    @Test fun savedWorkBlocksFinishEvenAfterTheCurrentVisitIsSaved() {
        var pending by mutableStateOf<Int?>(1)
        compose.setContent { SentriAppTheme { FarrowingFinishSheet("000418", FarrowingLitterTotals(8),
            FarrowingVisitDraft(), FarrowingFinishDraft(), true, false, false, false,
            {}, {}, onCommit = {}, outstandingWork = pending) } }
        val hold = compose.onNodeWithTag("farrowing-finish-hold")
        hold.assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.fr_finish_pending_work)).assertDoesNotExist()
        compose.runOnIdle { pending = null }
        hold.assertIsNotEnabled()
        compose.runOnIdle { pending = 0 }
        hold.assertIsEnabled()
    }

    @Test fun holdDoesNotCommitOnATapAndFiresOnceWhileHeld() {
        var commits = 0
        var guard by mutableStateOf("one")
        compose.setContent { SentriAppTheme { SentriHoldButton("Finish", "Hold", { commits++ }, guardKey = guard) } }
        compose.onNodeWithText("Finish").performTouchInput { click() }
        assertEquals(0, commits)
        compose.mainClock.autoAdvance = false
        compose.onNodeWithText("Finish").performTouchInput { down(center) }
        compose.mainClock.advanceTimeBy(100)
        compose.runOnIdle { guard = "two" }
        compose.mainClock.advanceTimeByFrame()
        Thread.sleep(900)
        compose.onNodeWithText("Finish").performTouchInput { up() }
        compose.runOnIdle { assertEquals(0, commits) }
        compose.onNodeWithText("Finish").performTouchInput { down(center) }
        compose.mainClock.advanceTimeBy(1000)
        Thread.sleep(1000)
        compose.onNodeWithText("Finish").performTouchInput { up() }
        compose.runOnIdle { assertEquals(1, commits) }
    }
}
