package com.sentri.nativeapp

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.pigs.PigLifecycle
import com.sentri.nativeapp.inspection.AbortionCause
import com.sentri.nativeapp.inspection.RecordAbortionInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Isolated sample captures of the current native UI. No live task is ended. */
class FarrowingEndSamplesTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

    private fun sow(index: Int, status: FarrowingRoomStatus, dead: Boolean = false) = FarrowingRoomRow(
        FarrowingPig("sample-$index", "AA-${index.toString().padStart(4, '0')}", null, false,
            TaskPigLocation("unit7-A1", "unit7", "7", "A1"),
            FarrowingResult(if (status == FarrowingRoomStatus.DONE) FarrowingStatus.COMPLETED else
                if (status == FarrowingRoomStatus.ACTIVE) FarrowingStatus.FARROWING else FarrowingStatus.NOT_FARROWING,
                false, 0, 0, 10, "2026-11-10T08:00:00Z", "2026-11-10T10:00:00Z", "2026-07-18T08:00:00Z",
                null, null, null, emptyList(), listOf(PigletCount(FarrowingPigletType.HEALTHY, 10),
                    PigletCount(FarrowingPigletType.STILLBORN, 1)), emptyList()),
            lifecycle = if (dead) PigLifecycle.DEAD else PigLifecycle.ACTIVE,
            exitAt = if (dead) "2026-11-11T08:00:00Z" else null),
        status, null, if (status == FarrowingRoomStatus.AWAITING) null else 10,
        if (status == FarrowingRoomStatus.AWAITING) null else 1)

    @Test fun capturesOverviewAndTheFourEndReviewCases() {
        var stage by mutableIntStateOf(0)
        val done = (1..12).map { sow(it, FarrowingRoomStatus.DONE) }
        val active = listOf(sow(13, FarrowingRoomStatus.ACTIVE), sow(14, FarrowingRoomStatus.ACTIVE))
        val awaiting = (15..17).map { sow(it, FarrowingRoomStatus.AWAITING) }
        val queue = FarrowingQueueReview(emptyMap(), emptyList(), emptySet())
        compose.setContent { SentriAppTheme {
            val rows = when (stage) {
                0, 1 -> done + active + awaiting
                2 -> done + awaiting
                3 -> done
                else -> done + sow(18, FarrowingRoomStatus.DONE, dead = true) + sow(19, FarrowingRoomStatus.LEFT)
            }
            val projection = FarrowingTaskProjection(rows)
            if (stage == 0) FarrowingTaskReview(projection, listOf("unit7" to "Unit 7"), "unit7", {}, {}, { stage = 1 }, {})
            else FarrowingEndPage(projection, queue, { stage = 0 }, {}, {})
        } }
        shot("01-overview-entry")
        compose.onNodeWithText(context.getString(R.string.fr_end_early)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_still_farrowing)).assertIsDisplayed()
        shot("02-still-farrowing")
        compose.runOnIdle { stage = 2 }
        compose.onNodeWithText(context.getString(R.string.fr_end_leave_batch)).assertIsDisplayed()
        shot("03-end-early")
        compose.runOnIdle { stage = 3 }
        shot("04-all-finished")
        compose.runOnIdle { stage = 4 }
        compose.onNodeWithText(context.getString(R.string.fr_sow_deaths)).performScrollTo().assertIsDisplayed()
        shot("05-other-outcomes")
    }

    /** Complete gallery: end reviews, their real child sheets, and read-only completed receipts. */
    @Test fun capturesTheCompleteEndFlowAndCompletedReceipts() {
        var scene by mutableStateOf("01-end-active")
        fun located(row: FarrowingRoomRow): FarrowingRoomRow {
            val unit = if (row.pig.id.removePrefix("sample-").toInt() % 2 == 0) "unit8" else "unit7"
            return row.copy(dueInDays = if (row.status == FarrowingRoomStatus.AWAITING)
                when (row.pig.id) { "sample-15" -> -2; "sample-16" -> 0; else -> 2 } else row.dueInDays,
                pig = row.pig.copy(location = TaskPigLocation("$unit-A1", unit,
                if (unit == "unit7") "7" else "8", "A1")))
        }
        val done = (1..12).map { located(sow(it, FarrowingRoomStatus.DONE)) }
        val active = (13..14).map { located(sow(it, FarrowingRoomStatus.ACTIVE)) }
        val awaiting = (15..17).map { located(sow(it, FarrowingRoomStatus.AWAITING)) }
        val deaths = (18..19).map { index ->
            val row = located(sow(index, FarrowingRoomStatus.DONE, dead = true))
            row.copy(pig = row.pig.copy(result = row.pig.result!!.copy(status = FarrowingStatus.FARROWING)))
        }
        val abortion = FarrowingAbortionOutcome(RecordAbortionInput("sample-20", "2026-11-09T08:00:00Z",
            AbortionCause.STRESS_RESPONSE, "", "batch", "line-default", "line", setOf("task"),
            "PRODUCTION_SOW", "PREGNANT", "2026-07-18T08:00:00Z", null, "unit8-A1", "unit8", "task"),
            CommandStatus.SYNCED, false)
        val left = (20..22).map { index -> located(sow(index, FarrowingRoomStatus.LEFT)).copy(
            abortion = if (index == 20) abortion else null) }
        val clean = FarrowingQueueReview(emptyMap(), emptyList(), emptySet())
        val units = mapOf("unit7" to "Unit 7", "unit8" to "Unit 8")
        val mixed = FarrowingTaskProjection(done + deaths + left)
        val metadata = TaskMetadata("sample-task", "sample-farm", ProductionTaskKind.FARROWING,
            ProductionTaskStatus.COMPLETED, "2026-11-08T08:00:00Z", "2026-11-13T08:30:00Z",
            null, null, "sample-worker", TaskOperator("sample-worker", "G.H", null),
            TaskBatch("batch", "2026-11-000034", null, null, emptyList()), null,
            emptyList(), emptyList(), emptyList(), emptyList())
        compose.setContent { SentriAppTheme {
            val projection = when (scene) {
                "01-end-active", "08-list-active" -> FarrowingTaskProjection(done + active + awaiting)
                "02-end-early", "09-list-awaiting" -> FarrowingTaskProjection(done + awaiting)
                "03-end-complete", "12-receipt-complete" -> FarrowingTaskProjection(done)
                "04-end-outcomes", "10-list-deaths", "11-list-left", "13-receipt-mixed" -> mixed
                "05-end-drafts", "07-list-drafts" -> FarrowingTaskProjection(done + awaiting)
                "06-end-unknown", "14-receipt-legacy" -> FarrowingTaskProjection(done +
                    sow(23, FarrowingRoomStatus.UNKNOWN).copy(recordedBornAlive = null, recordedBornDead = null))
                else -> null
            }
            if (scene.contains("receipt")) {
                FarrowingTaskReceipt(metadata, projection, "Asia/Shanghai", scene == "15-receipt-read-error", {}, {})
            } else Box {
                FarrowingEndPage(projection,
                    if (scene in setOf("05-end-drafts", "07-list-drafts")) clean.copy(draftSows = awaiting.take(2).map { it.pig.id }.toSet()) else clean,
                    {}, {}, {})
                val listStatus = when (scene) {
                    "07-list-drafts" -> null
                    "08-list-active" -> FarrowingRoomStatus.ACTIVE
                    "09-list-awaiting" -> FarrowingRoomStatus.AWAITING
                    "10-list-deaths" -> FarrowingRoomStatus.DONE
                    "11-list-left" -> FarrowingRoomStatus.LEFT
                    else -> null
                }
                if (scene.contains("list")) {
                    val members = when (scene) {
                        "07-list-drafts" -> awaiting.take(2)
                        "08-list-active" -> active
                        "09-list-awaiting" -> awaiting
                        "10-list-deaths" -> deaths
                        else -> left
                    }
                    FarrowingReviewSows(listStatus, members, units,
                        members.associate { it.pig.id to "13 Nov · G.H" }, {},
                        draftCount = if (scene == "07-list-drafts") 2 else null, onOpen = {})
                }
            }
        } }
        val scenes = listOf("01-end-active", "02-end-early", "03-end-complete", "04-end-outcomes",
            "05-end-drafts", "06-end-unknown", "07-list-drafts", "08-list-active", "09-list-awaiting",
            "10-list-deaths", "11-list-left", "12-receipt-complete", "13-receipt-mixed",
            "14-receipt-legacy", "15-receipt-read-error")
        scenes.forEach { next ->
            val behind = when (next) {
                "07-list-drafts" -> "05-end-drafts"
                "08-list-active" -> "01-end-active"
                "09-list-awaiting" -> "02-end-early"
                "10-list-deaths", "11-list-left" -> "04-end-outcomes"
                else -> null
            }
            if (behind != null) {
                compose.runOnIdle { scene = behind }
                compose.waitForIdle()
                Thread.sleep(150)
            }
            compose.runOnIdle { scene = next }
            compose.waitForIdle()
            if (next == "13-receipt-mixed") {
                compose.onNodeWithText(context.getString(R.string.fr_task_ended)).assertIsDisplayed()
                compose.onNodeWithText(context.getString(R.string.fr_sow_deaths)).performScrollTo().assertIsDisplayed()
            }
            if (next == "11-list-left") compose.onNodeWithText("%1\$d", substring = true).assertDoesNotExist()
            shot("full/$next")
        }
    }

    @Test fun aNarrowBackButtonKeepsItsAccessibleNameWithoutWrappingText() {
        var returned = false
        compose.setContent { SentriAppTheme { FarrowingRecordBack({ returned = true }, Modifier.width(56.dp)) } }
        compose.onNodeWithText(context.getString(R.string.fr_back)).assertDoesNotExist()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_back)).performClick()
        assertTrue(returned)
    }

    private fun shot(name: String) {
        compose.waitForIdle()
        Thread.sleep(200)
        val bitmap = InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()
        val dir = java.io.File(context.getExternalFilesDir(null), "farrowing-end-samples").apply { mkdirs() }
        java.io.File(dir, "$name.png").apply { parentFile?.mkdirs() }.outputStream().use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        bitmap.recycle()
    }
}
