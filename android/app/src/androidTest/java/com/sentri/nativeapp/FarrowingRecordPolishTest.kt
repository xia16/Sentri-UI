package com.sentri.nativeapp

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.inspection.InspectionVerifyAction
import com.sentri.nativeapp.inspection.farrowingObservation
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class FarrowingRecordPolishTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private fun row(completed: Boolean = false): FarrowingRoomRow {
        val result = FarrowingResult(if (completed) FarrowingStatus.COMPLETED else FarrowingStatus.NOT_FARROWING,
            false, 0, 0, if (completed) 8 else 0,
            if (completed) "2026-11-12T00:00:00Z" else null, if (completed) "2026-11-12T01:00:00Z" else null,
            null, null, null, null, emptyList(), emptyList(), emptyList())
        return FarrowingRoomRow(FarrowingPig("sow", "000418", null, false,
            TaskPigLocation("A-B1", "unit", "Unit 2", "B1"), result, parity = 3),
            if (completed) FarrowingRoomStatus.DONE else FarrowingRoomStatus.AWAITING, 0,
            if (completed) 12 else 0, if (completed) 2 else 0,
            localRecording = if (completed) FarrowingLocalRecording(
                FarrowingLitterTotals(12, FarrowingDeaths(stillborn = 1, mummified = 1, crushed = 4), lockedBorn = 14), 2) else null)
    }
    private fun shot(name: String) {
        compose.waitForIdle()
        // Let the emulator compositor present the completed scroll before capturing pixels.
        Thread.sleep(150)
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput("farrowing-polish-$name.png", 0).use {
                bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
            }
            bitmap.recycle()
        }
    }

    @Test fun unknownScanUsesOneDarkNoticeAndNoDevelopmentParagraph() {
        compose.setContent { SentriAppTheme {
            var scanOpen by remember { mutableStateOf(true) }
            SentriPageRoute(scanOpen, { scanOpen = false }) {
                FarrowingFindPage(emptyList(), emptyList(), null, true, !scanOpen, { scanOpen = false }, {}, {}, { null },
                    simulateScanner = true, previewChoice = { 1 })
            }
        } }
        compose.waitUntil(5000) { compose.onAllNodesWithTag("farrowing-scan-notice").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText(context.getString(R.string.fr_scan_unknown)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_scan_simulated)).assertDoesNotExist()
        shot("scan-unknown")
        compose.onNodeWithContentDescription(context.getString(R.string.fr_back)).performClick()
        compose.waitUntil(5_000) { compose.onAllNodesWithTag("farrowing-scan-notice").fetchSemanticsNodes().isEmpty() }
        compose.onNodeWithTag("farrowing-scan-notice").assertDoesNotExist()
    }

    @Test fun singleReadOpensTheRecordAndReturnsToTheSameScan() {
        val sow = row()
        compose.setContent { SentriAppTheme {
            var chosen by remember { mutableStateOf(false) }
            SentriPageRoute(true, {}) {
                FarrowingFindPage(listOf(sow), emptyList(), null, scanning = true, suspended = chosen,
                    onBack = {}, onScan = {}, onChoose = { chosen = it == sow.pig.id }, lookupScan = { null },
                    simulateScanner = true, previewChoice = { 0 })
            }
            if (chosen) FarrowingSowSheet(sow, null, null, { chosen = false })
        } }
        compose.waitUntil(5_000) { compose.onNodeWithTag("farrowing-sow").isDisplayed() }
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_scan_tags)).assertIsDisplayed()
        compose.onNodeWithTag("farrowing-sow").assertDoesNotExist()
        shot("scan-return")
    }

    @Test fun saveKeepsActionsAndShowsOnlyScopedProductionActions() {
        val row = row()
        val draft = StoredFarrowingVisit(FarrowingVisitDraft(2), farrowingObservation(row.pig).toString(), 1)
        var action: InspectionVerifyAction? = null
        compose.setContent { SentriAppTheme { FarrowingSowSheet(row, FarrowingDraftUi(draft, loaded = true), null, {},
            onGeneric = { action = it; true }) } }
        compose.onNodeWithTag("farrowing-visit-save").assertIsDisplayed()
        compose.onNodeWithTag("farrowing-footer-actions").assertIsDisplayed()
        shot("save-actions")
        compose.onNodeWithTag("farrowing-footer-actions").performClick()
        compose.onNodeWithTag("farrowing-sow-actions").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.wb_production)).assertExists()
        compose.onNodeWithText(context.getString(R.string.inspection_production_batch)).assertExists()
        compose.onNodeWithText(context.getString(R.string.fr_sow_abortion)).assertExists()
        compose.onNodeWithText(context.getString(R.string.fr_piglet_processing)).assertDoesNotExist()
        compose.onNodeWithTag("farrowing-action-CONDITION").performClick()
        compose.runOnIdle { assertEquals(InspectionVerifyAction.CONDITION, action) }
    }

    @Test fun detailsHasAFullWidthBarAndOnlyTheThreeLitterParts() {
        val row = row().copy(localRecording = FarrowingLocalRecording(
            FarrowingLitterTotals(12, FarrowingDeaths(stillborn = 1, mummified = 1, crushed = 2)), 2))
        compose.setContent { SentriAppTheme { FarrowingRecordPage(row, listOf(row), FarrowingRecordMode.DETAILS, "Asia/Shanghai", {}) } }
        compose.onNodeWithTag("farrowing-litter-bar").assertHeightIsEqualTo(16.dp)
        compose.onNodeWithText(context.getString(R.string.fr_recorded_alive)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.fr_against_batch)).assertDoesNotExist()
        shot("details-counting")
    }

    @Test fun finishedDetailsShowsBothComparisonsWithoutInventingData() {
        val row = row(true)
        compose.setContent { SentriAppTheme { FarrowingRecordPage(row, listOf(row), FarrowingRecordMode.DETAILS, "Asia/Shanghai", {}) } }
        compose.onNodeWithTag("farrowing-against-batch").performScrollTo().assertIsDisplayed()
        shot("details-batch")
        compose.onNodeWithTag("farrowing-against-self").performScrollTo().assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_no_history)).performScrollTo().assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_sample_data)).assertDoesNotExist()
        shot("details-self")
    }

    @Test fun lockedRecordShowsTheLitterAndTheThreeButtonFooter() {
        var piglets = 0
        compose.setContent { SentriAppTheme { FarrowingSowSheet(row(true), FarrowingDraftUi(loaded = true), null, {},
            onPiglets = { _, _ -> piglets++ }) } }
        compose.onNodeWithTag("farrowing-locked-alive", useUnmergedTree = true).assertTextEquals("8")
        compose.onNodeWithTag("farrowing-locked-ring", useUnmergedTree = true).assertWidthIsEqualTo(150.dp).assertHeightIsEqualTo(150.dp)
        val back = compose.onNodeWithTag("farrowing-footer-back").fetchSemanticsNode().boundsInRoot
        listOf("farrowing-footer-actions", "farrowing-footer-record-dead").forEach { tag ->
            val other = compose.onNodeWithTag(tag).fetchSemanticsNode().boundsInRoot
            assertEquals(back.height, other.height, 1f)
            assertEquals(back.top, other.top, 1f)
        }
        compose.onNodeWithText(context.getString(R.string.fr_piglets)).performClick()
        assertEquals(1, piglets)
        shot("locked")
    }
}
