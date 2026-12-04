package com.sentri.nativeapp

import android.graphics.Bitmap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.pigs.FarmUnit
import org.junit.Rule
import org.junit.Test

class MoveDestinationGalleryTest {
    @get:Rule val compose = createComposeRule()

    private fun shot(name: String) {
            val context = InstrumentationRegistry.getInstrumentation().targetContext
            compose.waitForIdle()
            android.os.SystemClock.sleep(500)
            val bitmap = requireNotNull(InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot())
            context.openFileOutput("pr318-$name.png", 0).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }

    @Test fun outsidePigOffersThreeActionsAndLocksDestinationUnit() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val unit = FarmUnit("unit", PigProfileFixture.scope.farmId, "分娩二舍", "Farrowing 2", "F2", "FARROWING")
        val pig = PigProfileFixture.pig.copy(earTag = "418001", location = PigProfileFixture.pig.location!!.copy(unitId = "outside", penLocation = "F1-A2"))
        val roster = HomeUnitPenRoster(unit.id, 0, 0, emptyList(), (1..6).map { HomeRegisteredPen(it, "F2-C$it", it) })
        compose.setContent { SentriAppTheme {
            com.sentri.nativeapp.inspection.CrossUnitScanTransferSheet(unit, pig,
                com.sentri.nativeapp.pigs.CachedResult(roster, com.sentri.nativeapp.pigs.DataSource.NETWORK, 1), false, false, {}, {}, {})
        } }
        compose.onNodeWithText(context.getString(R.string.move_view_pig)).assertIsDisplayed()
        shot("outside")
        compose.onNodeWithText(context.getString(R.string.inspection_scan_transfer_and_select)).performClick()
        compose.onNodeWithTag("pen-map-F2-C2").performClick()
        compose.onNodeWithText("F2-C2", substring = true).assertIsDisplayed()
        compose.onNode(isDialog()).assertExists()
        compose.onNodeWithText(context.getString(R.string.inspection_scan_transfer_submit)).assertIsNotEnabled()
        shot("outside-review")
        compose.onNodeWithText("F2-C2", substring = true).performClick()
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithText("F2-C2", substring = true).assertIsDisplayed()
    }

    @Test fun sourcePenMixesIdentifiedPigsWithOneHeadcount() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val pig = PigProfileFixture.pig
        val pigs = listOf(pig.copy(id = "1", earTag = "418001"), pig.copy(id = "2", earTag = "418002")) +
            (1..7).map { pig.copy(id = "no-tag-$it", earTag = null, earNotch = null) }
        compose.setContent { SentriAppTheme {
            com.sentri.nativeapp.inspection.MovePenSubjects("F1-A2", pigs, {}, { _, _ -> }, unitName = "Farrowing 1")
        } }
        compose.onNodeWithText("+").performClick()
        compose.onNodeWithText("1").performClick()
        compose.onNodeWithText(context.getString(R.string.ir_done)).assertIsEnabled()
        shot("quantity")
    }
    @Test fun originDisabledAndReviewReturnsToSameDestination() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val room = FarmUnit("unit", "farm", "分娩二舍", "Farrowing 2", "F2", "FARROWING")
        val pens = ('A'..'C').flatMapIndexed { i, row -> (1..8).map { n -> HomeRegisteredPen(i * 8 + n, "F2-$row$n", n) } }
        val roster = HomeUnitPenRoster(room.id, 0, 0, emptyList(), pens)
        compose.setContent { SentriAppTheme {
            MoveDestinationPage(listOf(room), room.id, setOf("F2-A1"), "418001 · 418002", { _, _ -> roster }, {})
        } }
        compose.onNodeWithTag("pen-map-F2-A1").assertIsNotEnabled()
        compose.onNodeWithTag("pen-map-F2-B2").performClick()
        shot("destination")
        compose.onNodeWithText(context.getString(R.string.move_review)).performClick()
        compose.onNodeWithText("F2-B2", substring = true).assertExists()
        compose.onNode(isDialog()).assertExists()
        shot("review")
        compose.onNodeWithText("F2-B2", substring = true).performClick()
        compose.onNodeWithText(context.getString(R.string.move_review)).assertIsEnabled()
    }
    @Test fun embeddedLongRoomDrillsToRangeAndKeepsDestination() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val room = FarmUnit("unit", "farm", "配种一舍", "Breeding 1", "B1", "BREEDING")
        val pens = ('A'..'B').flatMapIndexed { i, row -> (1..50).map { n -> HomeRegisteredPen(i * 50 + n, "U-$row$n", n) } }
        val roster = HomeUnitPenRoster(room.id, 0, 0, emptyList(), pens)
        compose.setContent { SentriAppTheme {
            MoveDestinationPage(listOf(room), room.id, setOf("U-A1"), "418001", { _, _ -> roster }, {})
        } }
        compose.onNodeWithTag("pen-map-toggle").performClick()
        compose.onNodeWithText("B31–40").assertIsDisplayed()
        shot("whole-room")
        compose.onNodeWithText("B31–40").performClick()
        compose.onNodeWithTag("pen-map-U-B31").performClick()
        compose.onNodeWithText(context.getString(R.string.move_review)).performClick()
        compose.onNodeWithText("U-B31", substring = true).assertIsDisplayed()
    }
}
