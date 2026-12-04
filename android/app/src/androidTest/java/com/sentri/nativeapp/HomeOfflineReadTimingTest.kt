package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test

/** Explicit opt-in, read-only measurement of the installed account's existing cache. */
class HomeOfflineReadTimingTest {
    @Test fun measureCurrentAccountCacheAndCardPreparation() = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("cacheReadTiming") == "true")
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val app = (context.applicationContext as SentriApplication).container
        val account = requireNotNull(app.farms.cachedAccount()) { "No saved account" }
        val lease = app.scopeGate.lease(account)
        fun emit(line: String) {
            InstrumentationRegistry.getInstrumentation().sendStatus(2, android.os.Bundle().apply { putString("stream", "\n$line\n") })
        }
        suspend fun <T> timed(label: String, read: suspend () -> T): T {
            val start = android.os.SystemClock.elapsedRealtimeNanos()
            val result = read()
            val ms = (android.os.SystemClock.elapsedRealtimeNanos() - start) / 1_000_000.0
            emit("CACHE_READ_TIMING $label=$ms")
            return result
        }
        val places = timed("locations_ms") { app.homePlaces.load(lease, true) }
        val tasks = timed("production_ms") { app.homeProductionCatalog.load(lease, true) }
        val repeated = timed("production_repeat_ms") { app.homeProductionCatalog.load(lease, true) }
        assertSame(tasks.value, repeated.value)
        val moves = timed("transfer_ms") { app.homeTransferCatalog.load(lease, true) }
        val therapy = timed("therapy_ms") { app.homeTherapyCatalog.cached(lease) }
        val state = HomeLiveState(account = account, lease = lease, places = places, production = tasks,
            transfer = moves, therapy = therapy)
        val section = places.value.sections.firstOrNull { candidate ->
            HomeTaskScopeProjector.project(tasks.value, places.value, System.currentTimeMillis(), allowPartial = true)
                .inSection(candidate.id).isNotEmpty()
        }
        val result = timed("cards_ms") { withContext(Dispatchers.Default) {
            prepareHomeWorkbench(state, section, null,
                System.currentTimeMillis(), context.resources.configuration.locales[0].language == "zh") { id, args ->
                context.resources.getString(id, *args)
            }
        } }
        val raw = timed("production_sqlite_ms") { withContext(Dispatchers.IO) {
            requireNotNull(app.businessCache.read(lease.scope, "home_production_v3", "all"))
        } }
        emit("CACHE_READ_TIMING production_chars=${raw.payload.length}")
        val root = timed("production_json_ms") { withContext(Dispatchers.Default) { org.json.JSONObject(raw.payload) } }
        val format = root.getInt("format")
        emit("CACHE_READ_TIMING format=$format")
        val envelope = root.getJSONArray("tasks")
        timed("production_fields_ms") { withContext(Dispatchers.Default) {
            (0 until envelope.length()).map {
                if (format == 1) com.sentri.nativeapp.production.TaskCatalogCodecs.decodeMetadata(envelope.getString(it))
                else com.sentri.nativeapp.production.TaskCatalogCodecs.decodeMetadataValue(envelope.getJSONObject(it))
            }
        } }
        timed("preparation_check_ms") { app.offlinePreparation.needsPreparation(lease) }
        emit("CACHE_READ_TIMING tasks=${tasks.value.size} cards=${result.cards.size}")
        assertEquals(DataSource.CACHE, tasks.source)
    }    @Test fun refreshProductionSnapshotFromDev() = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("refreshProductionCache") == "true")
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val app = (context.applicationContext as SentriApplication).container
        assertEquals("dev", app.config.environment)
        val account = requireNotNull(app.farms.cachedAccount())
        val result = kotlinx.coroutines.withTimeout(20_000) {
            app.homeProductionCatalog.load(app.scopeGate.lease(account))
        }
        assertEquals(DataSource.NETWORK, result.source)
        InstrumentationRegistry.getInstrumentation().sendStatus(2, android.os.Bundle().apply {
            putString("stream", "\nPRODUCTION_QUERY_REFRESH rows=${result.value.size}; no business mutation\n")
        })
    }

}
