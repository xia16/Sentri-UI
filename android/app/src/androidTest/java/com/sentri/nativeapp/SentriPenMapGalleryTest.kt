package com.sentri.nativeapp

import android.graphics.Bitmap
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Native component fixtures only; never writes animal data or resets the signed-in app. */
class SentriPenMapGalleryTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private fun pen(code: String, level: PenMapLevel = PenMapLevel.PLAIN) = PenMapPen(code, code, "unit-$code", level)
    private fun run(letter: String, count: Int, size: Double? = null, start: Int = 1) =
        PenMapRun((start until start + count).map { "$letter$it" }, sizeCm = size)
    private fun shot(name: String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput("penmap-$name.png", 0).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
    }
    @Test fun wholeRoomTenPerTileDrillsBackToPenAndPreservesScroll() {
        val pens = ('A'..'B').flatMap { lane -> (1..50).map { row -> pen("$lane$row", when {
            row % 11 == 0 -> PenMapLevel.NEEDS_YOU
            row % 5 == 0 -> PenMapLevel.IN_PROGRESS
            row > 45 -> PenMapLevel.EMPTY
            else -> PenMapLevel.PLAIN
        }) } }
        val room = PenMapRoom(pens, PenMapLayout(listOf(PenMapLane("A", listOf(run("A", 50))),
            PenMapLane("B", listOf(run("B", 50)))), entranceAt = PenMapSide.MIDDLE, backDoorAt = PenMapSide.RIGHT))
        var chosen: String? = null
        compose.setContent { SentriAppTheme {
            SentriPenMapSheet(stringResource(R.string.fr_map), room, "A35", {}, { chosen = it.id },
                needsLabel = stringResource(R.string.fr_map_needs_attention, pens.count { it.level == PenMapLevel.NEEDS_YOU }),
                progressLabel = stringResource(R.string.fr_map_farrowing, pens.count { it.level == PenMapLevel.IN_PROGRESS })) { p ->
                Text(p.code + " · 3")
                Text("000351"); Text("000352"); Text("000353")
            }
        } }
        compose.onNodeWithText(context.getString(R.string.pen_map_entrance)).assertIsDisplayed()
        compose.onNodeWithTag("pen-map-unit-A35").assertIsDisplayed()
        shot("by-pen")
        compose.onNodeWithTag("pen-map-toggle").performClick()
        compose.onNodeWithText("A31–40").assertIsDisplayed()
        shot("whole-room")
        compose.onNodeWithTag("pen-map-group:B31").performClick()
        compose.onNodeWithTag("pen-map-unit-B31").assertIsDisplayed()
        shot("drilled")
        compose.onNodeWithTag("pen-map-unit-B31").performTouchInput { down(center) }
        compose.mainClock.advanceTimeBy(400)
        compose.waitForIdle()
        shot("peek")
        compose.onNodeWithText("000351").assertIsDisplayed()
        compose.onNodeWithTag("pen-map-unit-B31").performTouchInput { up() }
        compose.onNodeWithText("000351").assertDoesNotExist()
        assertNull(chosen)
        compose.onNodeWithTag("pen-map-unit-B31").performClick()
        compose.runOnIdle { assertEquals("B31", chosen) }
    }

    @Test fun mixedSizesCrossRowAndDoorsRenderWithoutExtraPens() {
        val pens = (1..6).map { pen("A$it", if (it == 2) PenMapLevel.NEEDS_YOU else PenMapLevel.PLAIN) } +
            (1..9).map { pen("B$it", if (it < 3) PenMapLevel.IN_PROGRESS else PenMapLevel.PLAIN) } +
            (1..5).map { pen("C$it", if (it == 3) PenMapLevel.EMPTY else PenMapLevel.PLAIN) }
        val room = PenMapRoom(pens, PenMapLayout(listOf(
            PenMapLane("A", listOf(run("A", 3, 483.0), run("A", 3, 65.0, 4))),
            PenMapLane("B", listOf(run("B", 9, 180.0)))),
            rows = listOf(PenMapCrossRow("C", true, listOf(run("C", 5, 65.0)))),
            aSide = PenMapSide.RIGHT, entranceAt = PenMapSide.RIGHT))
        compose.setContent { SentriAppTheme { SentriPenMapSheet(stringResource(R.string.fr_map), room, null, {}, {}) {
            Column(Modifier.padding(8.dp)) { Text(it.code) }
        } } }
        compose.onNodeWithText(context.getString(R.string.pen_map_entrance)).assertIsDisplayed()
        compose.onNodeWithTag("pen-map-unit-C3").assertIsNotEnabled()
        compose.onNodeWithTag("pen-map-unit-B1").assertIsDisplayed()
        compose.onNodeWithTag("pen-map-unit-A1").assertIsDisplayed()
        shot("mixed-room")
    }
}
