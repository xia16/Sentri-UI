package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.foundation.layout.width
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import com.sentri.nativeapp.design.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class SentriSegmentMotionTest {
    @get:Rule val compose = createComposeRule()

    @Test fun oneSelectionFaceSlidesAndRetargetsWithoutJumping() {
        var selected by mutableStateOf("all")
        compose.setContent { SentriAppTheme {
            SentriSegment(listOf(SentriSegmentOption("health", "Health"), SentriSegmentOption("feed", "Feed"),
                SentriSegmentOption("all", "All")), selected, "Views", { selected = it }, Modifier.width(300.dp))
        } }
        compose.waitForIdle()
        fun x() = compose.onNodeWithTag("segment-indicator").fetchSemanticsNode().boundsInRoot.left
        val right = x()
        compose.mainClock.autoAdvance = false
        compose.onNodeWithText("Health").performClick()
        compose.mainClock.advanceTimeBy(80)
        val between = x()
        assertTrue("Selection should move through the track", between > 0 && between < right)
        compose.onAllNodesWithTag("segment-indicator").assertCountEquals(1)
        // Injecting a touch advances event time; change the host state at the same frozen frame here.
        compose.runOnIdle { selected = "feed" }
        assertEquals("Retargeting starts from the current position", between, x(), 1f)
        compose.mainClock.advanceTimeBy(400)
        val middle = x()
        assertTrue(middle > 0 && middle < right)
        compose.onNodeWithText("Feed").assertIsSelected().assertIsEnabled()
        compose.onNodeWithText("All").performClick()
        compose.mainClock.advanceTimeBy(400)
        assertEquals(right, x(), 1f)
        compose.onNodeWithText("All").assertIsSelected()
        compose.mainClock.autoAdvance = true
    }
    @Test fun initialAllSelectionAppearsAtItsFinalPosition() {
        compose.mainClock.autoAdvance = false
        compose.setContent { SentriAppTheme {
            SentriSegment(listOf(SentriSegmentOption("health", "Health", 0), SentriSegmentOption("feed", "Feed", 0),
                SentriSegmentOption("all", "All", 0)), "all", "Views", {}, Modifier.width(300.dp).testTag("track"))
        } }
        compose.mainClock.advanceTimeByFrame()
        compose.onNodeWithText("All").assertIsSelected()
        compose.onAllNodesWithText("0").assertCountEquals(3)
        val track = compose.onNodeWithTag("track").fetchSemanticsNode().boundsInRoot
        val face = compose.onNodeWithTag("segment-indicator").fetchSemanticsNode().boundsInRoot
        assertTrue("All must not animate from Health on the initial layout", face.left > track.left + track.width * .6f)
        compose.mainClock.autoAdvance = true
    }

}
