package com.sentri.nativeapp

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class SentriLookupFieldTest {
    @get:Rule val compose = createComposeRule()

    @Test fun lookupAndBothReaderStatesKeepTheSameHeightAndSingleLineHints() {
        var query by mutableStateOf("")
        compose.setContent { SentriAppTheme {
            Column(Modifier.fillMaxSize().background(SentriTheme.colors.background)
                .safeDrawingPadding().padding(18.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                SentriLookupField(query, { query = it }, "Search ear tag or ear notch", "Clear", "Scan", {},
                    Modifier.width(320.dp).testTag("lookup"))
                SentriLookupScanBar(false, "Waiting for reader", "Connect an eartag reader to scan", "Stop", {},
                    Modifier.width(260.dp).testTag("waiting"))
                SentriLookupScanBar(true, "Scanning…", "Scan to tick pigs", "Stop", {},
                    Modifier.width(260.dp).testTag("scanning"))
            }
        } }
        listOf("lookup", "waiting", "scanning").forEach {
            compose.onNodeWithTag(it).assertHeightIsEqualTo(56.dp)
        }
        listOf("Connect an eartag reader to scan", "Scan to tick pigs").forEach { hint ->
            val layouts = mutableListOf<TextLayoutResult>()
            compose.onNodeWithText(hint).performSemanticsAction(SemanticsActions.GetTextLayoutResult) { it(layouts) }
            assertEquals(1, layouts.single().lineCount)
        }
        compose.onNodeWithTag("lookup").performTextInput("ABC-123")
        compose.runOnIdle { assertEquals("ABC-123", query) }
        compose.onNodeWithContentDescription("Clear").performClick()
        compose.runOnIdle { assertTrue(query.isEmpty()) }
        compose.onNodeWithTag("lookup").assertHeightIsEqualTo(56.dp)
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        context.openFileOutput("lookup-scan-states.png", 0).use {
            compose.onRoot().captureToImage().asAndroidBitmap().compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
        }
    }
}
