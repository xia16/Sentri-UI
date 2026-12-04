package com.sentri.nativeapp.offline.cache

import com.sentri.nativeapp.DiagnosticLog
import com.sentri.nativeapp.auth.AuthUnavailable
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.network.RequestContextChanged
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.sync.withPermit
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Each step uses the same validated repository key as its consuming screen. */
data class OfflineCacheStep(val id: String, val read: suspend (cacheOnly: Boolean) -> CachedResult<*>)
data class OfflinePreparationProgress(val completed: Int = 0, val total: Int = 0,
    val failed: Int = 0, val running: Boolean = true)
data class OfflinePreparationResult(val complete: Boolean, val failedSteps: Set<String>, val retryable: Boolean)

class OfflinePreparation(private val cache: SnapshotCache, private val check: (ScopeLease) -> Unit,
    private val core: (ScopeLease) -> List<OfflineCacheStep>,
    private val dependent: suspend (ScopeLease) -> List<OfflineCacheStep>,
    private val language: () -> String,
    private val now: () -> Long = System::currentTimeMillis,
    private val timeoutMillis: Long = 120_000L,
) {
    private val mutex = Mutex()
    private data class Partial(val lease: ScopeLease, val language: String, val day: String,
        val succeeded: Set<String>, val failures: Map<String, String>)
    private var partial: Partial? = null

    fun day(): String = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(Date(now()))
    private fun key(tag: String) = "v1:$tag"

    suspend fun needsPreparation(lease: ScopeLease): Boolean = withContext(Dispatchers.IO) {
        check(lease)
        val tag = language()
        if (cache.read(lease.scope, "offline_preparation", key(tag))?.payload != day()) return@withContext true
        val index = try { cache.preparedKeys(lease.scope) } catch (_: CacheInvalid) { return@withContext true }
        if (index != null) {
            if (index.size < core(lease).size) return@withContext true
            val manifest = cache.read(lease.scope, "offline_preparation_manifest", key(tag))
            if (manifest == null) {
                // Existing same-day completion was already validated by the preceding app version.
                // Adopt its durable keys once; no need to deserialize all pig/task histories again.
                rememberManifest(lease, tag, index)
            } else {
                val expected = try {
                    val root = org.json.JSONObject(manifest.payload)
                    if (root.getString("day") != day()) return@withContext true
                    val rows = root.getJSONArray("keys")
                    (0 until rows.length()).map { requireNotNull(rows.get(it) as? String) }.toSet()
                } catch (_: Exception) { return@withContext true }
                if (!index.containsAll(expected)) return@withContext true
            }
            check(lease)
            return@withContext tag != language()
        }
        val steps = try { core(lease) + dependent(lease) }
        catch (_: CacheMiss) { return@withContext true }
        catch (_: CacheInvalid) { return@withContext true }
        for (step in steps) {
            try { step.read(true) }
            catch (_: CacheMiss) { return@withContext true }
            catch (_: CacheInvalid) { return@withContext true }
        }
        check(lease)
        tag != language()
    }

    private fun rememberManifest(lease: ScopeLease, tag: String, keys: Set<String>) {
        check(lease)
        val payload = org.json.JSONObject().put("day", day()).put("keys", org.json.JSONArray(keys.sorted())).toString()
        cache.write(lease.scope, "offline_preparation_manifest", key(tag), StoredSnapshot(payload, now()))
        check(lease)
    }

    private fun failureKind(error: Exception) = when (error) {
        is ApiFailure.Network, is AuthUnavailable -> "network"
        is ApiFailure.Authentication -> "auth"
        is ApiFailure.Business -> "business"
        is ApiFailure.Protocol, is CacheInvalid -> "invalid"
        is CacheMiss -> "missing"
        else -> "unknown"
    }

    private fun transient(kind: String) = kind in setOf("network", "cached", "step_timeout", "timeout")

    /** Only unresolved reads are retried within the same session, language, and day. */
    suspend fun prepare(lease: ScopeLease, onlyRetryable: Boolean = false,
        progress: (OfflinePreparationProgress) -> Unit): OfflinePreparationResult = mutex.withLock {
        withContext(Dispatchers.IO) {
            val tag = language(); val startedDay = day()
            check(lease)
            val previous = partial?.takeIf { it.lease == lease && it.language == tag && it.day == startedDay }
            val succeeded = previous?.succeeded.orEmpty().toMutableSet()
            val failures = linkedMapOf<String, String>()
            val first = core(lease)
            var completed = 0
            var total = first.size
            fun report(running: Boolean = true) = progress(OfflinePreparationProgress(completed, total, failures.size, running))
            suspend fun stage(steps: List<OfflineCacheStep>) = coroutineScope {
                val pending = steps.filterNot { step ->
                    val lastFailure = previous?.failures?.get(step.id)
                    when {
                        step.id in succeeded -> { completed++; true }
                        onlyRetryable && lastFailure != null && !transient(lastFailure) -> {
                            failures[step.id] = lastFailure; completed++; true
                        }
                        else -> false
                    }
                }
                report()
                val permits = Semaphore(3)
                pending.map { step -> async {
                    permits.withPermit {
                        var failure: String? = null
                        try {
                            val value = withTimeout(25_000) { step.read(false) }
                            check(lease)
                            failure = value.refreshFailure?.let(::failureKind)
                                ?: if (value.source != DataSource.NETWORK) "cached" else null
                        } catch (timeout: TimeoutCancellationException) {
                            currentCoroutineContext().ensureActive(); failure = "step_timeout"
                        } catch (cancelled: CancellationException) { throw cancelled }
                        catch (changed: RequestContextChanged) { throw changed }
                        catch (error: Exception) { failure = failureKind(error) }
                        synchronized(failures) {
                            if (failure == null) succeeded += step.id else failures[step.id] = failure
                            completed++
                            report()
                        }
                    }
                } }.awaitAll()
            }
            report()
            val finished = withTimeoutOrNull(timeoutMillis) {
                stage(first)
                val following = try { dependent(lease) }
                catch (changed: RequestContextChanged) { throw changed }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (error: Exception) { failures["dependency-plan"] = failureKind(error); emptyList() }
                total += following.size; report()
                stage(following)
                true
            } ?: false
            if (!finished) failures["timeout"] = "timeout"
            check(lease)
            if (tag != language() || startedDay != day()) failures["context-changed"] = "context"
            // Keep skipped permanent failures if a timeout prevented reaching their stage.
            if (!finished && onlyRetryable) previous?.failures?.forEach { (step, kind) ->
                if (!transient(kind) && step !in succeeded) failures.putIfAbsent(step, kind)
            }
            if (failures.isEmpty()) {
                cache.preparedKeys(lease.scope)?.let { rememberManifest(lease, tag, it) }
                cache.write(lease.scope, "offline_preparation", key(tag), StoredSnapshot(startedDay, now()))
                partial = null
            } else {
                partial = Partial(lease, tag, startedDay, succeeded.toSet(), failures.toMap())
            }
            val categories = failures.entries.groupingBy { (step, kind) -> "${step.substringBefore(':')}_$kind" }.eachCount()
            DiagnosticLog.event("offline_prepare completed=$completed total=$total time_limit=${!finished}" +
                categories.entries.joinToString("") { (category, count) -> " $category=$count" })
            report(false)
            OfflinePreparationResult(failures.isEmpty(), failures.keys.toSet(), failures.values.any(::transient))
        }
    }
}
