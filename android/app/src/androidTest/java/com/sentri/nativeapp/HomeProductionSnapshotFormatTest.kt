package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.home.HomeProductionCatalogReader
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class HomeProductionSnapshotFormatTest {
    private val f = TaskCatalogFixture
    private fun database(block: suspend (SqliteSnapshotCache) -> Unit) = runBlocking {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "home-format-${UUID.randomUUID()}"
        try { SqliteSnapshotCache(context, name).use { block(it) } } finally { context.deleteDatabase(name) }
    }
    private fun reader(cache: SnapshotCache) = HomeProductionCatalogReader(TaskCatalogReads(f.remote(), cache, {}), cache, {})
    @Test fun oldFormatRemainsReadableAndMemoCannotHideCorruptionOrDeletedCache() = database { cache ->
        val raw = JSONObject().put("format", 1).put("tasks", JSONArray(listOf(TaskCatalogCodecs.encodeMetadata(f.metadata)))).toString()
        cache.write(f.scope, "home_open_production", "all", StoredSnapshot(raw, 1))
        val reads = reader(cache)
        val old = reads.load(f.lease, true)
        assertEquals(listOf(f.metadata), old.value)
        assertSame(old.value, reads.load(f.lease, true).value)
        cache.write(f.scope, "home_open_production", "all", StoredSnapshot("corrupted", 1))
        try { reads.load(f.lease, true); fail() } catch (_: CacheInvalid) { }
        cache.clear(f.scope)
        try { reads.load(f.lease, true); fail() } catch (_: CacheMiss) { }
    }
    @Test fun newSnapshotsStoreTaskObjectsAndRestoreAfterReaderRecreation() = database { cache ->
        val task = f.metadata
        val catalog = TaskCatalogReads(object : TaskCatalogRemote {
            override suspend fun metadata(lease: ScopeLease, id: String) = task
            override suspend fun page(lease: ScopeLease, request: TaskCatalogRequest) = TaskCatalogPage(request, listOf(task), 1)
        }, cache, {})
        val online = HomeProductionCatalogReader(catalog, cache, {}).load(f.lease)
        val raw = JSONObject(requireNotNull(cache.read(f.scope, "home_open_production", "all")).payload)
        assertEquals(2, raw.getInt("format"))
        assertTrue(raw.getJSONArray("tasks").get(0) is JSONObject)
        assertEquals(online.value, reader(cache).load(f.lease, true).value)
    }
}
