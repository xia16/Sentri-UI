package com.sentri.nativeapp

import android.os.ParcelFileDescriptor
import android.os.SystemClock
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.inspection.*
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.assertTrue

/** Opt-in graphics probe, fixture only; never accesses authentication or sends business writes. */
class SheetFrameProbeTest {
    @get:Rule val compose = createComposeRule()
    @Test fun nestedConditionsFrames() {
        org.junit.Assume.assumeTrue(InstrumentationRegistry.getArguments().getString("sheetFrameProbe") == "true")
        val i = InstrumentationRegistry.getInstrumentation()
        val open = mutableStateOf(false)
        val catalog = HealthReferenceCatalog(emptyList(), (1..300).map {
            HealthSymptom("sym-$it", "症状 $it", "Condition $it", "", "", "", "") })
        compose.setContent { SentriAppTheme {
            SentriSheet("Record health", "Back", "Close", {}) {
                SentriButton("Conditions", { open.value = true })
            }
            if (open.value) InspectionConditionsPicker(emptyList(), catalog, false, {},
                onDismiss = { open.value = false }, onApply = { open.value = false })
        } }
        compose.waitForIdle()
        fun shell(cmd: String): String = ParcelFileDescriptor.AutoCloseInputStream(i.uiAutomation.executeShellCommand(cmd)).bufferedReader().use { it.readText() }
        shell("dumpsys gfxinfo ${i.targetContext.packageName} reset")
        compose.mainClock.autoAdvance = false
        val samples = mutableListOf<String>()
        var maxBlurredWindows = 0
        repeat(3) {
            i.runOnMainSync { open.value = true }
            repeat(20) { compose.mainClock.advanceTimeByFrame(); i.waitForIdleSync(); SystemClock.sleep(16) }
            i.runOnMainSync {
                val blurred = android.view.inspector.WindowInspector.getGlobalWindowViews().count {
                    val params = it.layoutParams as? android.view.WindowManager.LayoutParams
                    params != null && params.flags and android.view.WindowManager.LayoutParams.FLAG_BLUR_BEHIND != 0
                }
                maxBlurredWindows = maxOf(maxBlurredWindows, blurred)
            }
            samples += shell("dumpsys gfxinfo ${i.targetContext.packageName} framestats")
            i.runOnMainSync { open.value = false }
            repeat(8) { compose.mainClock.advanceTimeByFrame(); i.waitForIdleSync(); SystemClock.sleep(16) }
        }
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        val stats = samples.joinToString("\n")
        i.targetContext.openFileOutput("sheet-frame-probe.txt", 0).use { it.write(stats.toByteArray()) }
        var headers = emptyList<String>()
        val durations = stats.lineSequence().mapNotNull { line ->
            if (line.startsWith("Flags,") && line.contains("IntendedVsync")) { headers = line.split(','); return@mapNotNull null }
            val fields = line.split(',')
            if (headers.isEmpty() || fields.size < headers.size || fields.firstOrNull() != "0") return@mapNotNull null
            val start = fields.getOrNull(headers.indexOf("IntendedVsync"))?.toLongOrNull() ?: return@mapNotNull null
            val end = fields.getOrNull(headers.indexOf("FrameCompleted"))?.toLongOrNull() ?: return@mapNotNull null
            ((end - start) / 1e6).takeIf { it in 0.0..5000.0 }
        }.sorted().toList()
        check(durations.isNotEmpty())
        val p95 = durations[((durations.size-1)*.95).toInt()]
        android.util.Log.i("SentriSheetFrames", "frames=${durations.size} p95Ms=$p95 maxMs=${durations.last()} over33=${durations.count { it>33.4 }}")
        // Manual Compose clock + waitForIdle perturb presentation timestamps. Keep them diagnostic,
        // not an FPS assertion; the deterministic regression is avoiding two live blur windows.
        assertTrue("Nested picker duplicates background blur: $maxBlurredWindows", maxBlurredWindows <= 1)
    }
}
