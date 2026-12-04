package com.sentri.nativeapp

import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.pigs.PigLifecycle
import org.junit.Rule
import org.junit.Test
import java.math.BigDecimal

/** Complete display fixtures only. No fake business receipt is stored or sent. */
class FarrowingTaskSummaryGalleryTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

    private fun sow(n: Int, state: FarrowingRoomStatus, bornAlive: Int = 12, mummy: Int = 0,
        alive: Int = bornAlive, dead: Boolean = false): FarrowingRoomRow {
        val unit = if (n % 2 == 0) "unit8" else "unit7"
        val result = FarrowingResult(when (state) {
            FarrowingRoomStatus.DONE -> if (dead) FarrowingStatus.FARROWING else FarrowingStatus.COMPLETED
            FarrowingRoomStatus.ACTIVE -> FarrowingStatus.FARROWING
            else -> FarrowingStatus.NOT_FARROWING
        }, false, 0, 0, alive, "2026-11-10T08:00:00Z", "2026-11-10T12:00:00Z",
            "2026-07-18T08:00:00Z", null, null, null, emptyList(),
            listOf(PigletCount(FarrowingPigletType.HEALTHY, bornAlive), PigletCount(FarrowingPigletType.STILLBORN, 1),
                PigletCount(FarrowingPigletType.MUMMY, mummy)), emptyList())
        return FarrowingRoomRow(FarrowingPig("s$n", "AA-${n.toString().padStart(4, '0')}", null, false,
            TaskPigLocation("$unit-A1", unit, unit.removePrefix("unit"), "A1"), result,
            lifecycle = if (dead) PigLifecycle.DEAD else PigLifecycle.ACTIVE,
            exitAt = if (dead) "2026-11-11T08:00:00Z" else null), state, 0,
            if (state == FarrowingRoomStatus.AWAITING) null else bornAlive,
            if (state == FarrowingRoomStatus.AWAITING) null else 1 + mummy)
    }

    @Test fun capturesCompletePerformanceAndClosureFacts() {
        var scene by mutableStateOf("overview")
        var showDeaths by mutableStateOf(false)
        val bornAlive = listOf(12, 13, 11, 14, 10, 12, 12)
        val alive = listOf(10, 10, 9, 10, 8, 9, 9)
        val done = bornAlive.mapIndexed { index, n -> sow(index + 1, FarrowingRoomStatus.DONE, n, if (index < 6) 1 else 0, alive[index]) }
        val active = (8..9).map { sow(it, FarrowingRoomStatus.ACTIVE, 4, alive = 3) }
        val awaiting = (10..12).map { sow(it, FarrowingRoomStatus.AWAITING, 0, alive = 0) }
        val deaths = (13..14).map { sow(it, FarrowingRoomStatus.DONE, 8, alive = 6, dead = true) }
        val left = (15..18).map { sow(it, FarrowingRoomStatus.LEFT, 0, alive = 0) }
        val full = FarrowingTaskPerformance(7, 84, 97, 65, 7, 6, mapOf(
            FarrowingDeathCause.CRUSHED to 12L, FarrowingDeathCause.SCOURS to 4L,
            FarrowingDeathCause.STARVED to 2L, FarrowingDeathCause.OTHER to 1L),
            4, BigDecimal("12.6"), BigDecimal("12"))
        val mixed = FarrowingTaskOutcomes(7, 2, removedAtEnd = 3, removedEarlier = 2, aborted = 1, notInPig = 1)
        val ordinary = FarrowingTaskOutcomes(7, 0, removedAtEnd = 0, removedEarlier = 0, aborted = 0, notInPig = 0)
        val queue = FarrowingQueueReview(emptyMap(), emptyList(), emptySet())
        val meta = TaskMetadata("sample-task", "sample-farm", ProductionTaskKind.FARROWING, ProductionTaskStatus.COMPLETED,
            "2026-11-08T08:00:00Z", "2026-11-13T08:30:00Z", null, null, null, null,
            TaskBatch("batch", "2026-11-000034", null, null, emptyList()), null, emptyList(), emptyList(), emptyList(), emptyList())
        compose.setContent { SentriAppTheme { key(scene) {
            val all = when (scene) {
                "overview", "active" -> done + active + awaiting + deaths + left
                "early" -> done + awaiting + deaths + left
                "complete", "receipt-normal", "below-target", "missing" -> done
                else -> done + deaths + left
            }
            val projection = FarrowingTaskProjection(all)
            val performance = when (scene) {
                "below-target" -> full.copy(target = BigDecimal("12.5"))
                "missing" -> farrowingTaskPerformance(done)
                else -> full
            }
            when {
                scene == "overview" -> FarrowingTaskReview(projection, listOf("unit7" to "Unit 7", "unit8" to "Unit 8"),
                    "unit7", {}, {}, {}, {}, performance)
                scene.startsWith("receipt") || scene in setOf("below-target", "missing") ->
                    FarrowingTaskReceipt(meta, projection, "Asia/Shanghai", false, {}, {},
                        if (scene == "missing") null else FarrowingTaskReceiptFacts(scene == "receipt-early", "G.H", performance,
                            if (scene == "receipt-early") mixed else ordinary))
                else -> Box {
                    FarrowingEndPage(projection, queue, {}, {}, {}, performance,
                        if (scene == "complete") ordinary else mixed.copy(removedAtEnd = 0))
                    val reviewDeaths = listOf(sow(13, FarrowingRoomStatus.DONE, 8, mummy = 2, alive = 6, dead = true),
                        sow(14, FarrowingRoomStatus.DONE, 12, mummy = 1, alive = 10, dead = true).let { row ->
                            row.copy(pig = row.pig.copy(result = row.pig.result!!.copy(status = FarrowingStatus.COMPLETED)))
                        })
                    if (showDeaths) FarrowingReviewSows(FarrowingRoomStatus.DONE, reviewDeaths,
                        mapOf("unit7" to "Unit 7", "unit8" to "Unit 8"), emptyMap(), {},
                        deathFacts = mapOf("s13" to FarrowingTaskDeathFacts(FarrowingDeathTiming.DURING, 11, 6, 5, false),
                            "s14" to FarrowingTaskDeathFacts(FarrowingDeathTiming.AFTER, 14, 10, 4, true)), onOpen = {})
                }
            }
        } } }
        val scenes = listOf("overview", "active", "early", "complete", "outcomes", "receipt-normal", "receipt-early", "below-target", "missing")
        scenes.forEach { next ->
            compose.runOnIdle { scene = next }
            shot("$next-top")
            compose.onNodeWithTag("farrowing-task-performance").performScrollTo()
            if (next != "missing") {
                compose.onNodeWithText(context.getString(R.string.fr_perf_piglets_born, "97")).assertIsDisplayed()
                compose.onNodeWithText(context.getString(R.string.fr_perf_assisted_of, 4, 7)).assertIsDisplayed()
            }
            shot("$next-performance")
            if (next.startsWith("receipt") || next == "missing") {
                compose.onNodeWithTag("farrowing-task-outcomes").performScrollTo()
                if (next == "receipt-early") compose.onNodeWithText(context.getString(R.string.fr_outcome_not_in_pig)).assertIsDisplayed()
                shot("$next-outcomes")
            } else if (next == "outcomes") {
                compose.onNodeWithText(context.getString(R.string.fr_sow_deaths), useUnmergedTree = true).performScrollTo()
                shot("outcomes-bottom")
            }
        }
        compose.runOnIdle { scene = "outcomes" }
        compose.waitForIdle()
        Thread.sleep(150)
        compose.runOnIdle { showDeaths = true }
        compose.onNodeWithText(context.getString(R.string.fr_death_during_farrowing)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_death_after_farrowing)).assertIsDisplayed()
        shot("death-review")
    }

    private fun shot(name: String) {
        compose.waitForIdle()
        Thread.sleep(180)
        val image = InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()
        val dir = java.io.File(context.getExternalFilesDir(null), "farrowing-full-data").apply { mkdirs() }
        java.io.File(dir, "$name.png").outputStream().use { image.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        image.recycle()
    }
}
