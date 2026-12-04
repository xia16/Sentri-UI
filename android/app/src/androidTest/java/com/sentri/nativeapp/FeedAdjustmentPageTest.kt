package com.sentri.nativeapp

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class FeedAdjustmentPageTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val pigs = listOf(FeedPig("a", "A-01", "2.4".toBigDecimal(), factor = "1.1".toBigDecimal()),
        FeedPig("b", "B-02", "2.6".toBigDecimal()))

    @Test fun mixedPreviewUpdatesEachPigAndNoteEditingKeepsTheAdjustment() {
        var draft by mutableStateOf(FeedEditDraft.open(pigs))
        var saved = 0
        compose.setContent { SentriAppTheme { FeedAdjustmentPage(pigs, draft, { draft = it }, {}, { saved++ }) } }
        compose.onNodeWithTag("feed-page").assertIsDisplayed()
        compose.onNode(isDialog()).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.feed_adjust_mixed)).assertExists()
        compose.onNodeWithTag("feed-save").assertIsNotEnabled()
        compose.onNodeWithTag("feed-slider").performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.SetProgress) { it(24f) }
        assertEquals("25", draft.percent)
        compose.onNodeWithTag("feed-percent").performTextReplacement("12.5")
        assertEquals("12.5", draft.percent)
        compose.onNodeWithTag("feed-percent").performTextReplacement("10")
        compose.onNodeWithTag("feed-pigs").performScrollToNode(hasText("2.86"))
        compose.onNodeWithText("2.86").assertIsDisplayed()
        compose.onNodeWithTag("feed-save").assertIsDisplayed().assertIsEnabled()
        compose.onNodeWithTag("feed-note").performClick()
        compose.onNodeWithTag("feed-note-input").performTextInput("Review feed")
        compose.onNodeWithText(context.getString(R.string.feed_adjust_apply)).performClick()
        compose.onNodeWithText("Review feed").assertExists()
        assertEquals("10", draft.percent)
        compose.onNodeWithTag("feed-pigs").performScrollToNode(hasText("A-01"))
        screenshot("feed-adjustment-expanded.png")
        compose.onNodeWithTag("feed-reset").performClick()
        assertEquals(FeedEditMode.ADJUST, draft.mode)
        assertEquals("", draft.until)
        compose.onNodeWithTag("feed-percent").performTextReplacement("10")
        compose.onNodeWithTag("feed-save").performClick()
        compose.runOnIdle { assertEquals(1, saved) }
    }

    @Test fun collapsedListShowsBlockedRowsAndHoldDisablesPercentage() {
        val targets = pigs + listOf(pigs[0].copy(id = "held", label = "C-03", held = "2.8".toBigDecimal()),
            pigs[0].copy(id = "stop", label = "D-04", stopped = true),
            pigs[0].copy(id = "adlib", label = "E-05", adLib = true),
            pigs[0].copy(id = "missing", label = "F-06", base = null))
        var draft by mutableStateOf(FeedEditDraft.open(targets))
        compose.setContent { SentriAppTheme { FeedAdjustmentPage(targets, draft, { draft = it }, {}, {}) } }
        compose.onNodeWithTag("feed-adjustment-toggle").performClick()
        compose.onNodeWithTag("feed-pigs").performScrollToNode(hasText(context.getString(R.string.feed_adjust_no_plan)))
        compose.onNodeWithText(context.getString(R.string.feed_adjust_no_plan)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.feed_adjust_ad_lib)).assertIsDisplayed()
        screenshot("feed-adjustment-collapsed.png")
        compose.onNodeWithTag("feed-adjustment-toggle").performClick()
        compose.onNodeWithTag("feed-mode").performClick()
        compose.onNodeWithText(context.getString(R.string.feed_adjust_hold)).performClick()
        compose.onNodeWithTag("feed-percent").assertIsNotEnabled()
        compose.onNodeWithTag("feed-save").assertIsEnabled()
        assertEquals("2.64", draft.apply(targets[0]).amount!!.setScale(2).toPlainString())
        assertEquals(targets[4], draft.apply(targets[4]))
    }

    @Test fun singlePigUsesCardAlignedFieldsAndClearPreservesOptionalValues() {
        val targets = listOf(FeedPig("one", "000312", "2.4".toBigDecimal()))
        var draft by mutableStateOf(FeedEditDraft.open(targets).setPercent("30").copy(until = "2099-12-31", note = "Review"))
        compose.setContent { SentriAppTheme { FeedAdjustmentPage(targets, draft, { draft = it }, {}, {}) } }
        compose.onNodeWithTag("feed-pig-card").assertIsDisplayed()
        compose.onNodeWithText("3.12").assertIsDisplayed()
        val mode = compose.onNodeWithTag("feed-mode").fetchSemanticsNode().boundsInRoot
        val percent = compose.onNodeWithTag("feed-percent").fetchSemanticsNode().boundsInRoot
        assertEquals(mode.top, percent.top, 1f)
        assertEquals(mode.bottom, percent.bottom, 1f)
        compose.onNodeWithText(context.getString(R.string.feed_adjust_sample_detail)).assertDoesNotExist()
        screenshot("feed-adjustment-single.png")
        compose.onNodeWithTag("feed-reset").performClick()
        assertEquals("0", draft.percent)
        assertEquals("2099-12-31", draft.until)
        assertEquals("Review", draft.note)
        compose.onNodeWithContentDescription(context.getString(R.string.sentri_optional_clear,
            context.getString(R.string.feed_adjust_end))).performClick()
        assertEquals("", draft.until)
        assertEquals("Review", draft.note)
    }

    private fun screenshot(name: String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput(name, 0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
    }
}
