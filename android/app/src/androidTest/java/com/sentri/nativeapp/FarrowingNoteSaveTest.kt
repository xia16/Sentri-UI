package com.sentri.nativeapp

import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.SqliteSnapshotCache
import com.sentri.nativeapp.production.FarrowingPig
import com.sentri.nativeapp.production.TaskPigLocation
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID

class FarrowingNoteSaveTest {
    @get:Rule val compose = createComposeRule()
    @Test fun backKeepsDraftAndOnlyAcceptedWriteClosesTheEditor() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "farrowing-note-${UUID.randomUUID()}"
        val scope = PigProfileFixture.scope
        val lease = PigProfileFixture.lease
        val cache = SqliteSnapshotCache(context, "$name-cache")
        var queue = SqliteCommandQueue(context, name)
        val row = FarrowingRoomRow(FarrowingPig("sow", "A001", null, false,
            TaskPigLocation("Z-S-U-1", "unit", "U", "1"), null), FarrowingRoomStatus.AWAITING, 0, null, null)
        var open by mutableStateOf(true)
        var editor by mutableIntStateOf(0)
        try {
            val writes = mutableListOf<String>()
            var reject = true
            val model = FarrowingTaskViewModel(FarrowingVisitDraftStore(cache, {}), {}, queue = queue,
                pigNoteWriter = com.sentri.nativeapp.pigs.PigNoteWriter { _, ids, text, batch ->
                    assertEquals(listOf("sow"), ids)
                    assertFalse(batch)
                    check(!reject)
                    writes += text
                })
            model.bind(lease, "task")
            compose.setContent { SentriAppTheme {
                if (open) key(editor) { FarrowingSowNotePage(row, model, true) { open = false } }
                else Text("Closed")
            } }
            fun field() = compose.onNodeWithTag("farrowing-note-input")
            compose.waitUntil(5_000) { field().isDisplayed() }
            field().performTextInput("Check on the next walk")
            compose.onNodeWithContentDescription(context.getString(R.string.fr_back)).performClick()
            compose.waitUntil(5_000) { !open }
            assertTrue(queue.list(scope).isEmpty())
            compose.runOnIdle { editor++; open = true }
            compose.waitUntil(5_000) { field().isDisplayed() }
            field().assertTextContains("Check on the next walk")
            compose.onNodeWithTag("farrowing-note-save").assertIsEnabled().performClick()
            compose.onNodeWithText(context.getString(R.string.fr_note_save_failed)).assertIsDisplayed()
            field().assertTextContains("Check on the next walk")
            compose.runOnIdle { reject = false }
            compose.onNodeWithTag("farrowing-note-save").performClick()
            compose.waitUntil(5_000) { !open }
            assertEquals(listOf("Check on the next walk"), writes)
            assertTrue(queue.list(scope).isEmpty())
        } finally {
            queue.close(); cache.close()
            context.deleteDatabase(name); context.deleteDatabase("$name-cache")
        }
    }
}
