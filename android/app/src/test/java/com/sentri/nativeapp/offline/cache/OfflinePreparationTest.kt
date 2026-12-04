package com.sentri.nativeapp.offline.cache

import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.network.RequestContextChanged
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import org.junit.Assert.*
import org.junit.Test
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger

class OfflinePreparationTest {
    private val lease = ScopeLease(DataScope("dev", "oauth", "user", "farm"), 1)
    private class Memory : SnapshotCache {
        val rows = ConcurrentHashMap<Triple<DataScope, String, String>, StoredSnapshot>()
        override fun read(scope: DataScope, kind: String, key: String) = rows[Triple(scope, kind, key)]
        override fun write(scope: DataScope, kind: String, key: String, value: StoredSnapshot) { rows[Triple(scope, kind, key)] = value }
        override fun clear(scope: DataScope) { rows.keys.removeAll { it.first == scope } }
        override fun readAccount(environment: String, oauthId: String, farmId: String, language: String?) = null
    }
    @Test fun cacheIsPublishedWhileRemoteStillWaitsThenReplaced() = runBlocking {
        val release = CompletableDeferred<Unit>()
        val values = mutableListOf<Int>()
        val loading = launch(start = CoroutineStart.UNDISPATCHED) {
            cacheFirstRead({ cached ->
                if (!cached) release.await()
                CachedResult(if (cached) 1 else 2, if (cached) DataSource.CACHE else DataSource.NETWORK, 1)
            }) { values += it.value }
        }
        assertEquals(listOf(1), values)
        release.complete(Unit); loading.join()
        assertEquals(listOf(1, 2), values)
    }
    @Test fun corruptCacheIsRebuiltAndFreshEmptyReplacesOldData() = runBlocking {
        val values = mutableListOf<List<Int>>()
        cacheFirstRead({ cached ->
            if (cached) throw CacheInvalid()
            CachedResult(emptyList<Int>(), DataSource.NETWORK, 2)
        }) { values += it.value }
        assertEquals(listOf(emptyList<Int>()), values)
        values.clear()
        cacheFirstRead({ cached -> CachedResult(if (cached) listOf(1) else emptyList(),
            if (cached) DataSource.CACHE else DataSource.NETWORK, 2) }) { values += it.value }
        assertEquals(listOf(listOf(1), emptyList<Int>()), values)
    }
    @Test fun weakNetworkRetainsCachedValueAndReportsRefreshFailure() = runBlocking {
        val values = mutableListOf<CachedResult<Int>>()
        cacheFirstRead<Int>({ cached -> if (cached) CachedResult(7, DataSource.CACHE, 1) else throw ApiFailure.Network() }) { values += it }
        assertEquals(7, values.last().value)
        assertTrue(values.last().refreshFailure is ApiFailure.Network)
    }
    @Test fun missingCacheDoesNotHideNetworkFailureOrContextChanges() = runBlocking {
        try {
            cacheFirstRead<Int>({ cached -> if (cached) throw CacheMiss() else throw ApiFailure.Network() }) { fail() }
            fail()
        } catch (_: ApiFailure.Network) { }
        try {
            cacheFirstRead<Int>({ cached -> if (cached) CachedResult(1, DataSource.CACHE, 1) else throw RequestContextChanged() }) { }
            fail()
        } catch (_: RequestContextChanged) { }
    }
    @Test fun reconnectOnlyRetriesTemporaryFailuresAndSkipsSuccessfulReads() = runBlocking {
        val memory = Memory()
        val calls = ConcurrentHashMap<String, Int>()
        var network = false
        var contractAvailable = false
        fun step(id: String, read: () -> Unit) = OfflineCacheStep(id) {
            calls.merge(id, 1, Int::plus)
            read()
            CachedResult(1, DataSource.NETWORK, 1)
        }
        val prep = OfflinePreparation(memory, {}, { listOf(step("home") {}) }, { listOf(
            step("slow") { if (!network) throw ApiFailure.Network() },
            step("farrowing") { if (!contractAvailable) throw ApiFailure.Business("validation-failed") },
        ) }, { "en" })

        val first = prep.prepare(lease) {}
        assertEquals(setOf("slow", "farrowing"), first.failedSteps)
        assertTrue(first.retryable)
        network = true
        val automatic = prep.prepare(lease, onlyRetryable = true) {}
        assertEquals(mapOf("home" to 1, "slow" to 2, "farrowing" to 1), calls)
        assertEquals(setOf("farrowing"), automatic.failedSteps)
        assertFalse(automatic.retryable)
        assertTrue(memory.rows.isEmpty())

        contractAvailable = true
        assertTrue(prep.prepare(lease) {}.complete)
        assertEquals(mapOf("home" to 1, "slow" to 2, "farrowing" to 2), calls)
    }

    @Test fun completionIsScopedAndOnlyValidForCurrentDayAndLanguage() = runBlocking {
        val memory = Memory(); var time = 1_800_000_000_000L; var language = "en"; var cached = false
        val step = OfflineCacheStep("data") { only ->
            if (only && !cached) throw CacheMiss()
            cached = true; CachedResult(1, if (only) DataSource.CACHE else DataSource.NETWORK, time)
        }
        val prepare = OfflinePreparation(memory, {}, { listOf(step) }, { emptyList() }, { language }, { time })
        assertTrue(prepare.needsPreparation(lease))
        assertTrue(prepare.prepare(lease) {}.complete)
        assertFalse(prepare.needsPreparation(lease))
        assertTrue(prepare.needsPreparation(lease.copy(scope = lease.scope.copy(farmId = "other"))))
        language = "zh"; assertTrue(prepare.needsPreparation(lease)); language = "en"
        cached = false; assertTrue(prepare.needsPreparation(lease)); cached = true
        time += 86_400_000; assertTrue(prepare.needsPreparation(lease))
    }
    @Test fun partialPassDoesNotMarkDayAndDoesNotStopOtherDomains() = runBlocking {
        val memory = Memory(); val ran = AtomicInteger()
        val steps = listOf(
            OfflineCacheStep("fallback") { CachedResult(1, DataSource.CACHE, 0) },
            OfflineCacheStep("failure") { throw ApiFailure.Network() },
            OfflineCacheStep("good") { ran.incrementAndGet(); CachedResult(2, DataSource.NETWORK, 1) })
        val prepare = OfflinePreparation(memory, {}, { steps }, { emptyList() }, { "en" })
        val result = prepare.prepare(lease) {}
        assertFalse(result.complete); assertEquals(setOf("fallback", "failure"), result.failedSteps)
        assertEquals(1, ran.get()); assertTrue(memory.rows.isEmpty())
    }
    @Test fun requestsAreBoundedAndCancellationCannotCommitCompletion() = runBlocking {
        val memory = Memory(); val active = AtomicInteger(); val max = AtomicInteger()
        val steps = (1..10).map { OfflineCacheStep("$it") {
            val count = active.incrementAndGet(); max.updateAndGet { previous -> maxOf(previous, count) }
            delay(15); active.decrementAndGet(); CachedResult(1, DataSource.NETWORK, 1)
        } }
        val prepare = OfflinePreparation(memory, {}, { steps }, { emptyList() }, { "en" })
        assertTrue(prepare.prepare(lease) {}.complete); assertTrue(max.get() <= 3)
        memory.rows.clear()
        val job = launch { prepare.prepare(lease) {} }
        delay(5); job.cancelAndJoin(); assertTrue(memory.rows.isEmpty())
    }
    @Test fun identityChangeDuringReadCannotMarkDayComplete() = runBlocking {
        val memory = Memory(); var valid = true
        val prepare = OfflinePreparation(memory, { if (!valid) throw RequestContextChanged() },
            { listOf(OfflineCacheStep("data") { valid = false; CachedResult(1, DataSource.NETWORK, 1) }) },
            { emptyList() }, { "en" })
        try { prepare.prepare(lease) {}; fail() } catch (_: RequestContextChanged) { }
        assertTrue(memory.rows.isEmpty())
    }
}
