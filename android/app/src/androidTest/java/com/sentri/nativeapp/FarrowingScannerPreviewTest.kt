package com.sentri.nativeapp

import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.runtime.*
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.FarrowingRosterScanner
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class FarrowingScannerPreviewTest {
    @get:Rule val compose = createComposeRule()
    @Test fun oneOpeningProducesOnlyOneSimulatedRead() {
        var reads = 0
        var visible by mutableStateOf(true)
        val session = com.sentri.nativeapp.farrowing.FarrowingScannerPreview()
        compose.mainClock.autoAdvance = false
        compose.setContent { SentriAppTheme {
            if (visible) FarrowingRosterScanner({}, R.string.fr_scan_unknown, batch = true,
                onPreviewRead = { reads++ }, previewConnection = { true }, previewSession = session) { true }
        } }
        compose.mainClock.advanceTimeBy(2100)
        compose.runOnIdle { assertEquals(1, reads) }
        compose.mainClock.advanceTimeBy(6000)
        compose.runOnIdle { assertEquals(1, reads) }
        compose.runOnIdle { visible = false }
        compose.mainClock.advanceTimeBy(16)
        compose.runOnIdle { visible = true }
        compose.mainClock.advanceTimeBy(3000)
        compose.runOnIdle { assertEquals(1, reads) }
    }
}
