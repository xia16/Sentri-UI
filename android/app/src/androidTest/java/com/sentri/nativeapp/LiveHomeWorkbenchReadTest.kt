package com.sentri.nativeapp

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.home.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

/** Explicit read-only dev acceptance; preserves the current account and never sends a mutation. */
@RunWith(AndroidJUnit4::class)
class LiveHomeWorkbenchReadTest {
    @Test fun homeSources(): Unit = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveHomeWorkbench") == "true")
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val c = (context.applicationContext as SentriApplication).container
        assertEquals("dev", c.config.environment)
        assertNotNull(c.auth.session.value)
        val lease = c.scopeGate.lease(c.farms.account())
        val places = c.homePlaces.load(lease).value
        val production = c.homeProductionCatalog.load(lease)
        val scope = HomeTaskScopeProjector.project(production.value, places, System.currentTimeMillis(), allowPartial = true)
        android.util.Log.i("SentriHomeRead", "production=${production.value.size} visible=${scope.visible.size} pigs=${production.value.sumOf { it.pigs.size }} kinds=${production.value.groupingBy { it.kind }.eachCount()}")
        assertTrue("Expected legacy production tasks in this dev fixture", scope.visible.isNotEmpty())
        val therapy = c.homeTherapyCatalog.load(lease)
        android.util.Log.i("SentriHomeRead", "therapy=${therapy.value.size} targetRecords=${therapy.value.sumOf { it.tasks.size }}")
        assertTrue(therapy.value.isNotEmpty())
        val vaccines = c.homeVaccinationCatalog.load(lease)
        val vaccineScope = HomeVaccinationScopeProjector.project(vaccines.value, places, System.currentTimeMillis(), allowPartial = true)
        android.util.Log.i("SentriHomeRead", "vaccination=${vaccines.value.size} visible=${vaccineScope.visible.size} mismatchedTasks=${vaccines.value.count { row -> row.targets.any { it.vaccineId != row.vaccineId || it.brandId != row.brandId } }}")
        assertTrue(vaccines.value.isNotEmpty())
        assertTrue(vaccineScope.visible.isNotEmpty())
        val transfers = c.homeTransferCatalog.load(lease)
        android.util.Log.i("SentriHomeRead", "transfers=${transfers.value.size}")
    }
}
