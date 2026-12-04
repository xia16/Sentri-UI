package com.sentri.nativeapp

import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import com.sentri.nativeapp.design.*
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class SentriSheetLifecycleTest {
    @get:Rule val compose = createComposeRule()
    @Test fun summaryWorkStartsAfterEntranceAndDoesNotRestartOnContentUpdate() {
        var shown = 0
        var dismissed = 0
        var body by mutableStateOf("Loading")
        compose.mainClock.autoAdvance = false
        compose.setContent { SentriAppTheme {
            SentriSheet("Actions", "Back", "Close", { dismissed++ }, onShown = { shown++ }) { Text(body) }
        } }
        compose.mainClock.advanceTimeBy(48)
        compose.runOnIdle { assertEquals(0, shown) }
        compose.mainClock.advanceTimeBy(320)
        compose.runOnIdle { assertEquals(1, shown); body = "Updated" }
        compose.mainClock.advanceTimeBy(320)
        compose.runOnIdle { assertEquals(1, shown) }
        compose.onNodeWithText("Back").performClick()
        compose.mainClock.advanceTimeBy(320)
        compose.runOnIdle { assertEquals(1, dismissed); assertEquals(1, shown) }
    }
}
