package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.design.SentriOptionalAction
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class SentriOptionalActionTest {
    @get:Rule val compose = createComposeRule()
    @Test fun optionalRevealEditsClearsAndRespectsDisabledState() {
        var value by mutableStateOf("")
        var enabled by mutableStateOf(true)
        var opens = 0
        compose.setContent { SentriAppTheme {
            SentriOptionalAction("Note", { opens++ }, value = value, onClear = { value = "" }, enabled = enabled)
        } }
        compose.onNodeWithContentDescription("Note").performClick()
        assertEquals(1, opens)
        compose.runOnIdle { value = "Review" }
        compose.onNodeWithContentDescription("Note: Review").performClick()
        assertEquals(2, opens)
        val clear = InstrumentationRegistry.getInstrumentation().targetContext.getString(R.string.sentri_optional_clear, "Note")
        compose.onNodeWithContentDescription(clear).performClick()
        assertEquals("", value)
        compose.runOnIdle { enabled = false }
        compose.onNodeWithContentDescription("Note").assertIsNotEnabled()
        assertEquals(2, opens)
    }
}
