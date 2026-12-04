package com.sentri.nativeapp

import android.graphics.Bitmap
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.farrowing.FarrowingLedgerLogText
import com.sentri.nativeapp.farrowing.FarrowingLogicalStockPanel
import com.sentri.nativeapp.network.JsonValueAdapter
import com.sentri.nativeapp.production.FarrowingLedgerRecord
import com.sentri.nativeapp.production.LogicalPigletLocation
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class FarrowingLogicalLocationTest {
    @get:Rule val compose = createComposeRule()

    @Test fun currentPenAndHistoricalLegsUseDifferentFacts() {
        val at = "2026-11-19T09:03:00+08:00"
        fun move(id: String, version: Int, from: String, to: String) = FarrowingLedgerRecord(
            id, "MOVE", version, 0, 0, 0, 0, 0, at, at, null, false, null, null,
            JsonValueAdapter.validate("{}"), JsonValueAdapter.validate("[]"), JsonValueAdapter.validate(
                """{"operation_context":{"source_location_code":"$from","target_location_code":"$to","stock_added":[{"ear_tag":"418001"}]}}"""))
        val latest = move("second", 2, "B2", "B4")
        val first = move("first", 1, "B3", "B2")
        assertEquals("B4", latest.move()?.target)
        assertEquals("B2", first.move()?.target)
        compose.setContent {
            SentriAppTheme {
                Column(Modifier.fillMaxSize().background(SentriTheme.colors.background).safeDrawingPadding().padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    SentriSectionHeading(stringResource(R.string.fr_piglets))
                    FarrowingLogicalStockPanel(listOf(LogicalPigletLocation("id-a", "418001", null, "B4"),
                        LogicalPigletLocation("id-b", null, null, "B4"), LogicalPigletLocation("id-c", null, "Q2", null)))
                    SentriSectionHeading(stringResource(R.string.fr_log))
                    SentriPanel { Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        FarrowingLedgerLogText(latest)
                        Spacer(Modifier.height(8.dp))
                        FarrowingLedgerLogText(first)
                    } }
                    Text("Sample data", color = SentriTheme.colors.muted)
                }
            }
        }
        compose.onNodeWithText("B4").assertIsDisplayed()
        compose.onNodeWithText("B2 → B4").assertIsDisplayed()
        compose.onNodeWithText("B3 → B2").assertIsDisplayed()
        val inst = InstrumentationRegistry.getInstrumentation()
        requireNotNull(inst.uiAutomation.takeScreenshot()).let { bitmap ->
            inst.targetContext.openFileOutput("farrowing-pen-history-sample.png", 0).use {
                bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)
            }
            bitmap.recycle()
        }
    }
}
