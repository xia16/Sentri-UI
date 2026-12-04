package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.offline.cache.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

/** Isolated databases only. These tests never modify the installed app's session or business cache. */
class OfflineCacheDeviceTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val f = PigProfileFixture
    private fun database(block: suspend (SqliteSnapshotCache, String) -> Unit) = runBlocking {
        val name = "offline-preparation-test-${UUID.randomUUID()}"
        try { SqliteSnapshotCache(context, name).use { block(it, name) } }
        finally { context.deleteDatabase(name) }
    }
    @Test fun preparedDirectorySearchAndUnvisitedProfileSurviveReopenWithOver256Pigs() = database { cache, name ->
        val unit = FarmUnit("unit", f.scope.farmId, "单元", "Unit", "Z-S-U", "AnimalHousing")
        cache.write(f.scope, "locations", "all", StoredSnapshot(SnapshotCodec.locations(Locations(listOf(unit), emptyList())), 1))
        val pigs = (1..300).map { i -> f.pig.copy(id = "pig-$i", earTag = "TAG-$i", earNotch = null,
            extendedEarTag = null, semen = null) }
        var calls = 0
        val reads = PigProfileReads(object : PigProfileRemote {
            override suspend fun page(lease: ScopeLease, request: PigProfileRequest): PigProfilePage {
                calls++
                return PigProfilePage(request, pigs.drop(request.offset).take(request.filter.pageSize), pigs.size)
            }
        }, cache, {})
        assertEquals(300, reads.completeUnitRoster(f.lease, "unit").value.total)
        assertEquals(3, calls)
        // This used to evict prepared profiles and production details from a shared 256-row budget.
        repeat(280) { cache.write(f.scope, "page", "$it", StoredSnapshot("ad-hoc", it.toLong())) }
        SqliteSnapshotCache(context, name).use { reopened ->
            val offline = PigProfileReads(object : PigProfileRemote {
                override suspend fun page(lease: ScopeLease, request: PigProfileRequest): PigProfilePage = error("Unexpected HTTP request")
            }, reopened, {})
            assertEquals("TAG-1", offline.detail(f.lease, "pig-1", true).value?.earTag)
            val search = offline.page(f.lease, PigProfileRequest(PigFilter(search = "TAG-299"),
                lifecycles = setOf(PigLifecycle.ACTIVE)), true)
            assertEquals(listOf("pig-299"), search.value.pigs.map { it.id })
            assertEquals(1, search.value.total)
            // A scan for TAG-2 cannot resolve TAG-20, TAG-21 etc by substring.
            assertEquals(listOf("pig-2"), offline.exactEarCode(f.lease, "TAG-2", true).value.map { it.id })
            try { offline.detail(f.lease.copy(scope = f.scope.copy(farmId = "other")), "pig-1", true); fail() }
            catch (_: CacheMiss) { }
        }
    }
    @Test fun completionMarkerSurvivesReopenAndPartialFailureCannotSetIt() = database { cache, name ->
        var offline = false
        val step = OfflineCacheStep("reference") { only ->
            if (!only && offline) throw ApiFailure.Network()
            val old = cache.read(f.scope, "test-reference", "all")
            if (only && old == null) throw CacheMiss()
            if (!only) cache.write(f.scope, "test-reference", "all", StoredSnapshot("value", 1))
            CachedResult("value", if (only) DataSource.CACHE else DataSource.NETWORK, 1)
        }
        val preparation = OfflinePreparation(cache, {}, { listOf(step) }, { emptyList() }, { "en" })
        assertTrue(preparation.prepare(f.lease) {}.complete)
        SqliteSnapshotCache(context, name).use { reopened ->
            val restored = OfflinePreparation(reopened, {}, { listOf(step) }, { emptyList() }, { "en" })
            assertFalse(restored.needsPreparation(f.lease))
            offline = true
            assertFalse(restored.prepare(f.lease) {}.complete)
        }
    }    @Test fun completedPreparationChecksKeysWithoutDecodingEveryDomainAgain() = database { cache, _ ->
        var reads = 0
        val step = OfflineCacheStep("reference") { only ->
            reads++
            if (!only) cache.write(f.scope, "test-reference", "all", StoredSnapshot("value", 1))
            CachedResult("value", if (only) DataSource.CACHE else DataSource.NETWORK, 1)
        }
        val preparation = OfflinePreparation(cache, {}, { listOf(step) }, { emptyList() }, { "en" })
        assertTrue(preparation.prepare(f.lease) {}.complete)
        val before = reads
        assertFalse(preparation.needsPreparation(f.lease))
        assertEquals("Reopening must only check metadata, not decode domain caches", before, reads)
        cache.writableDatabase.delete("snapshots", "kind=?", arrayOf("test-reference"))
        assertTrue(preparation.needsPreparation(f.lease))
    }

}
