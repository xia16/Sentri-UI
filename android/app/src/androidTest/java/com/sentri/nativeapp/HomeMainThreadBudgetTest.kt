package com.sentri.nativeapp

import android.os.Debug
import androidx.compose.runtime.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.vaccination.*
import java.math.BigDecimal
import java.util.concurrent.atomic.AtomicLong
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** Explicit CPU diagnostic, not a device FPS claim. Never accesses login or business writes. */
class HomeMainThreadBudgetTest {
    @get:Rule val compose = createComposeRule()
    @Test fun largeVaccinationUpdateDoesNotBlockComposition() {
        org.junit.Assume.assumeTrue(InstrumentationRegistry.getArguments().getString("homePerf") == "true")
        val units = (1..24).map { n -> FarmUnit("u$n", "fixture", "单元$n", "Unit $n", "Z-A-$n", "AnimalHousing",
            "s", "A", "分区", "Section", "Z", "区", "Zone") }
        val empty = HomeLiveState(places = CachedResult(HomePlaces.from(Locations(units, emptyList())), DataSource.NETWORK, 1),
            vaccination = CachedResult(emptyList(), DataSource.NETWORK, 1))
        val catalog = (1..103).map { n ->
            val targets = (1..60).map { p ->
                val pig = VaccinationPig("p$p", "fixture", "$p", null, null, null, null, "ACTIVE",
                    "Z-A-${p % 24 + 1}-P1", null, null, null)
                VaccinationTargetDose("fixture", "v$n", pig.id, "vaccine", "brand", 1, "PENDING",
                    "2026-01-01T09:00:00+08:00", null, null, null, pig)
            }
            VaccinationTask("v$n", "fixture", "vaccine", "brand", "IN_PROGRESS", null, null, null,
                null, null, null, null, "IM", null, null, "mL", 1, BigDecimal.ONE, 0, 0, 0, 60,
                "PLAN", null, null, null, false, null,
                VaccinationVaccine("vaccine", "fixture", "疫苗", "Vaccine", "ACTIVE"), null, targets)
        }
        val heavy = empty.copy(vaccination = CachedResult(catalog, DataSource.NETWORK, 2))
        var state by mutableStateOf(empty)
        val peak = AtomicLong()
        compose.setContent { SentriAppTheme {
            val current = state
            val start = Debug.threadCpuTimeNanos()
            ConnectedHomeScreen(current, onRefresh = {}, onExit = {})
            SideEffect { if (current === heavy) peak.accumulateAndGet(Debug.threadCpuTimeNanos() - start, ::maxOf) }
        } }
        compose.waitForIdle()
        compose.runOnIdle { state = heavy }
        compose.waitForIdle()
        val cpuMs = peak.get() / 1_000_000.0
        android.util.Log.i("SentriHomeCpu", "tasks=103 doses=6180 compositionCpuMs=$cpuMs")
        assertTrue("Catalog update blocked main-thread composition for ${cpuMs}ms", cpuMs < 40)
    }
}
