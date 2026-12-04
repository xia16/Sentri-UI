package com.sentri.nativeapp

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import com.sentri.nativeapp.design.*
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class PageNavigationTest {
    @get:Rule val compose = createComposeRule()

    @Test fun backRetainsOutgoingDataThenRestoresListPosition() {
        data class Destination(val page: String, val record: String?)
        var destination by mutableStateOf(Destination("list", null))
        compose.setContent { SentriAppTheme {
            SentriPageNavigation(destination, key = { it.page }, level = { if (it.page == "list") 0 else 1 }) { page ->
                if (page.page == "list") LazyColumn(Modifier.fillMaxSize().testTag("records")) {
                    items((0..80).toList()) { index ->
                        SentriRow("Record $index", null, null, { destination = Destination("detail", "Record $index") })
                    }
                } else Column {
                    Text(page.record.orEmpty(), Modifier.testTag("detail-record"))
                    SentriButton("Back", { destination = Destination("list", null) })
                }
            }
        } }
        compose.onNodeWithTag("records").performScrollToIndex(35)
        compose.onNodeWithText("Record 35").performClick()
        compose.onNodeWithText("Record 35").assertIsDisplayed()
        compose.mainClock.autoAdvance = false
        compose.onNodeWithText("Back").performClick()
        compose.mainClock.advanceTimeBy(64)
        // Clearing the current selection must not erase the exiting detail.
        compose.onNodeWithTag("detail-record").assertTextEquals("Record 35")
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        compose.onNodeWithTag("records").assertIsDisplayed()
        compose.onNodeWithText("Record 35").assertIsDisplayed()
    }

    @Test fun overlayBackKeepsParentAndDoesNotRepeatBusinessAction() {
        var open by mutableStateOf(false)
        var saves = 0
        var disposals = 0
        compose.setContent { SentriAppTheme { Box(Modifier.fillMaxSize()) {
            DisposableEffect(Unit) { onDispose { disposals++ } }
            SentriButton("Open", { open = true })
            SentriPageRoute(open, { open = false }) { Column {
                SentriButton("Save", { saves++; open = false })
            } }
        } } }
        compose.onNodeWithText("Open").performClick()
        compose.onNodeWithText("Save").performClick()
        compose.onNodeWithText("Save").assertDoesNotExist()
        compose.runOnIdle { assertEquals(1, saves); assertEquals(0, disposals) }
        compose.onNodeWithText("Open").performClick()
        compose.onNodeWithText("Save").assertIsDisplayed()
        compose.runOnIdle { open = false }
        compose.onNodeWithText("Save").assertDoesNotExist()
        compose.runOnIdle { assertEquals(1, saves); assertEquals(0, disposals) }
    }

    @Test fun rootIsKeptWhileDetailsOpenAndDataRefreshDoesNotReenter() {
        data class Destination(val page: String, val revision: Int)
        var destination by mutableStateOf(Destination("root", 0))
        var rootStarts = 0
        var rootDisposals = 0
        compose.setContent { SentriAppTheme {
            SentriPageNavigation(destination, { it.page }, { if (it.page == "root") 0 else 1 }) { page ->
                if (page.page == "root") {
                    DisposableEffect(Unit) { rootStarts++; onDispose { rootDisposals++ } }
                    SentriButton("Detail", { destination = Destination("detail", 0) })
                } else Text("Revision ${page.revision}")
            }
        } }
        compose.onNodeWithText("Detail").performClick()
        compose.onNodeWithText("Revision 0").assertIsDisplayed()
        compose.runOnIdle { destination = Destination("detail", 1) }
        compose.onNodeWithText("Revision 1").assertIsDisplayed()
        compose.runOnIdle { destination = Destination("root", 2) }
        compose.onNodeWithText("Detail").assertIsDisplayed()
        compose.runOnIdle { assertEquals(1, rootStarts); assertEquals(0, rootDisposals) }
    }

    @Test fun heavyPageAttachesOnlyAfterEnteringAndExitCallbackRunsAfterLeaving() {
        var open by mutableStateOf(false)
        var exits = 0
        compose.setContent { SentriAppTheme { Box(Modifier.fillMaxSize()) {
            SentriButton("Open", { open = true })
            SentriPageRoute(open, { open = false }, onExited = { exits++ }) {
                val settled = LocalSentriPageSettled.current
                var showBody by remember { mutableStateOf(false) }
                LaunchedEffect(settled) { if (settled) showBody = true }
                Column {
                    Text("Inspection header")
                    if (showBody) SentriButton("Full roster", { open = false })
                }
            }
        } } }
        compose.mainClock.autoAdvance = false
        compose.onNodeWithText("Open").performClick()
        compose.mainClock.advanceTimeBy(64)
        compose.onNodeWithText("Inspection header").assertExists()
        compose.onNodeWithText("Full roster").assertDoesNotExist()
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        compose.onNodeWithText("Full roster").assertIsDisplayed()
        compose.mainClock.autoAdvance = false
        compose.onNodeWithText("Full roster").performClick()
        compose.mainClock.advanceTimeBy(64)
        compose.runOnUiThread { assertEquals(0, exits) }
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        compose.onNodeWithText("Full roster").assertDoesNotExist()
        compose.runOnIdle { assertEquals(1, exits) }
    }

    @Test fun retainedPageReopensWithoutRecreatingAndHiddenBackHandlerIsStopped() {
        var open by mutableStateOf(false)
        var unit by mutableStateOf("one")
        var starts = 0
        var disposals = 0
        var rootBacks = 0
        lateinit var dispatcher: androidx.activity.OnBackPressedDispatcher
        var settledChanges = 0
        compose.setContent { SentriAppTheme { Box(Modifier.fillMaxSize()) {
            dispatcher = androidx.activity.compose.LocalOnBackPressedDispatcherOwner.current!!.onBackPressedDispatcher
            androidx.activity.compose.BackHandler(!open) { rootBacks++ }
            SentriButton("Open", { open = true })
            SentriPageRoute(open, { open = false }, retainContent = true, contentKey = unit) {
                DisposableEffect(Unit) { starts++; onDispose { disposals++ } }
                val settled = LocalSentriPageSettled.current
                LaunchedEffect(settled) { settledChanges++ }
                androidx.activity.compose.BackHandler { open = false }
                SentriButton("Close retained", { open = false })
            }
        } } }
        compose.onNodeWithText("Open").performClick()
        compose.onNodeWithText("Close retained").performClick()
        compose.onNodeWithText("Close retained").assertDoesNotExist()
        compose.runOnIdle { dispatcher.onBackPressed(); assertEquals(1, rootBacks) }
        val initialChanges = settledChanges
        compose.runOnIdle { assertEquals(1, starts); assertEquals(0, disposals) }
        compose.onNodeWithText("Open").performClick()
        compose.onNodeWithText("Close retained").assertIsDisplayed()
        compose.runOnIdle { assertEquals(1, starts); assertEquals(initialChanges, settledChanges) }
        compose.onNodeWithText("Close retained").performClick()
        compose.runOnIdle { unit = "two" }
        compose.onNodeWithText("Open").performClick()
        compose.onNodeWithText("Close retained").assertIsDisplayed()
        compose.runOnIdle { assertEquals(2, starts); assertEquals(1, disposals) }
    }
}
