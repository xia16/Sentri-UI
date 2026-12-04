package com.sentri.nativeapp

import android.os.SystemClock
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test

/** Opt-in read-only navigation probe. Does not clear auth or send a business mutation. */
class LiveSchedulePerformanceTest {
    @get:Rule val compose = createComposeRule()
    @Test fun scheduleShellOpensAndClosesWithoutBlocking(): Unit = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveSchedulePerf") == "true")
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val c = (context.applicationContext as SentriApplication).container
        check(c.config.environment == "dev")
        val account = c.farms.account()
        val lease = c.scopeGate.lease(account)
        val state = HomeLiveState(account = account, lease = lease, places = c.homePlaces.load(lease),
            production = c.homeProductionCatalog.load(lease), vaccination = c.homeVaccinationCatalog.load(lease),
            transfer = c.homeTransferCatalog.load(lease), therapy = c.homeTherapyCatalog.load(lease),
            savedWork = HomeSavedWork(0,0,0))
        compose.setContent { SentriAppTheme { ConnectedHomeScreen(state, onRefresh = {}, onExit = {}) } }
        compose.waitForIdle()
        val start = SystemClock.elapsedRealtime()
        compose.onAllNodesWithText(context.getString(R.string.wb_schedule_link))[0].performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.wb_how_to_read)).assertIsDisplayed()
        val enter = SystemClock.elapsedRealtime() - start
        val closeStart = SystemClock.elapsedRealtime()
        compose.onNodeWithContentDescription(context.getString(R.string.home_close)).performClick()
        compose.onNodeWithText(context.getString(R.string.home_tab_home)).assertIsDisplayed()
        val exit = SystemClock.elapsedRealtime() - closeStart
        android.util.Log.i("SentriSchedulePerf", "enterMs=$enter exitMs=$exit tasks=${state.vaccination!!.value.size} doses=${state.vaccination.value.sumOf { it.targets.size }}")
        assertTrue("Schedule shell blocked for ${enter}ms", enter < 1000)
        assertTrue("Schedule close blocked for ${exit}ms", exit < 1000)
    }
    @Test fun chooseUnitOpensWithoutBlockingOnTaskSummaries(): Unit = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveSchedulePerf") == "true")
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val c = (context.applicationContext as SentriApplication).container
        check(c.config.environment == "dev")
        val account = c.farms.account()
        val lease = c.scopeGate.lease(account)
        val loaded = HomeLiveState(account = account, lease = lease, places = c.homePlaces.load(lease),
            production = c.homeProductionCatalog.load(lease), vaccination = c.homeVaccinationCatalog.load(lease),
            transfer = c.homeTransferCatalog.load(lease), therapy = c.homeTherapyCatalog.load(lease),
            savedWork = HomeSavedWork(0,0,0))
        val multiplier = InstrumentationRegistry.getArguments().getString("pickerTaskMultiplier")?.toInt() ?: 1
        val state = loaded.copy(vaccination = loaded.vaccination?.let { catalog -> catalog.copy(value =
            (0 until multiplier).flatMap { index -> catalog.value.map { it.copy(id = "${it.id}:stress-$index") } }) })
        compose.setContent { SentriAppTheme { ConnectedHomeScreen(state, onRefresh = {}, onExit = {}) } }
        compose.waitForIdle()
        val start = SystemClock.elapsedRealtime()
        compose.onNodeWithText(context.getString(R.string.home_choose_unit)).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.home_close)).assertIsDisplayed()
        val enter = SystemClock.elapsedRealtime() - start
        android.util.Log.i("SentriPickerPerf", "enterMs=$enter tasks=${state.vaccination!!.value.size} doses=${state.vaccination.value.sumOf { it.targets.size }}")
        assertTrue("Choose unit blocked for ${enter}ms", enter < 800)
    }

}
