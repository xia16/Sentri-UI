package com.sentri.nativeapp.home

import com.sentri.nativeapp.auth.AuthUnavailable
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.pigs.CacheInvalid
import com.sentri.nativeapp.pigs.CacheMiss
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.pigs.DataSource
import com.sentri.nativeapp.pigs.DecodedSnapshotMemo
import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.pigs.SnapshotCache
import com.sentri.nativeapp.pigs.StoredSnapshot
import com.sentri.nativeapp.production.ProductionTaskStatus
import com.sentri.nativeapp.production.TaskCatalogCodecs
import com.sentri.nativeapp.production.TaskCatalogReads
import com.sentri.nativeapp.production.TaskCatalogRequest
import com.sentri.nativeapp.production.TaskMetadata
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

interface HomeProductionReads {
    suspend fun load(lease: ScopeLease, cacheOnly: Boolean = false): CachedResult<List<TaskMetadata>>
}

/** Full open-production list. Page caches are never combined into an offline Home count. */
class HomeProductionCatalogReader(
    private val catalog: TaskCatalogReads,
    private val cache: SnapshotCache,
    private val check: (ScopeLease) -> Unit,
    private val now: () -> Long = System::currentTimeMillis,
    private val includeRecentClosed: Boolean = false,
) : HomeProductionReads {
    private val kind = if (includeRecentClosed) "home_production_v3" else "home_open_production"
    private val key = "all"
    private val decoded = DecodedSnapshotMemo<List<TaskMetadata>>()
    private val open = setOf(ProductionTaskStatus.SCHEDULED, ProductionTaskStatus.RUNNING)

    override suspend fun load(lease: ScopeLease, cacheOnly: Boolean): CachedResult<List<TaskMetadata>> = withContext(Dispatchers.IO) {
        check(lease)
        fun saved(failure: Exception? = null): CachedResult<List<TaskMetadata>> {
            val stored = cache.read(lease.scope, kind, key) ?: throw CacheMiss()
            val tasks = try { decoded.value(lease.scope, stored) { decode(it, lease) } } catch (_: Exception) { throw CacheInvalid() }
            check(lease)
            return CachedResult(tasks, DataSource.CACHE, stored.fetchedAt, failure)
        }
        if (cacheOnly) return@withContext saved()
        try {
            var offset = 0
            var total: Int? = null
            val tasks = mutableListOf<TaskMetadata>()

            val formatter = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", java.util.Locale.ROOT).apply {
                timeZone = java.util.TimeZone.getTimeZone("UTC")
            }
            val window = if (includeRecentClosed) com.sentri.nativeapp.production.TaskTimeWindow(
                formatter.format(java.util.Date(now() - 172_800_000L)),
                formatter.format(java.util.Date(now() + 86_400_000L))) else null
            do {
                val request = TaskCatalogRequest(statuses = open, completedWindow = window, offset = offset, limit = 100)
                val page = catalog.page(lease, request)
                check(lease)
                if (page.source == DataSource.CACHE) return@withContext try { saved(page.refreshFailure) }
                    catch (_: CacheMiss) { throw page.refreshFailure ?: CacheMiss() }
                val value = page.value
                if (total != null && total != value.total || value.tasks.isEmpty() && offset < value.total) throw ApiFailure.Protocol()
                total = value.total
                tasks += value.tasks
                offset += value.tasks.size
                if (offset > value.total) throw ApiFailure.Protocol()
            } while (offset < total!!)
            if (tasks.map { it.id }.distinct().size != tasks.size || tasks.size != total) throw ApiFailure.Protocol()
            check(lease)
            val at = now()
            val snapshot = StoredSnapshot(encode(tasks), at)
            cache.write(lease.scope, kind, key, snapshot)
            decoded.remember(lease.scope, snapshot, tasks.toList())
            check(lease)
            CachedResult(tasks, DataSource.NETWORK, at)
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (failure: Exception) {
            check(lease)
            if (failure !is ApiFailure.Network && failure !is AuthUnavailable) throw failure
            try { saved(failure) } catch (_: CacheMiss) { throw failure }
        }
    }

    private fun encode(tasks: List<TaskMetadata>): String = JSONObject().put("format", 2)
        .put("tasks", JSONArray(tasks.map(TaskCatalogCodecs::encodeMetadataValue))).toString()

    private fun decode(text: String, lease: ScopeLease): List<TaskMetadata> {
        val root = JSONObject(text)
        val format = root.getInt("format")
        require(root.length() == 2 && format in 1..2)
        val items = root.getJSONArray("tasks")
        val tasks = (0 until items.length()).map { index ->
            if (format == 1) requireNotNull(TaskCatalogCodecs.decodeMetadata(items.getString(index)))
            else TaskCatalogCodecs.decodeMetadataValue(items.getJSONObject(index))
        }
        require(tasks.map { it.id }.distinct().size == tasks.size && tasks.all {
            it.farmId == lease.scope.farmId && (it.status in open || includeRecentClosed && it.status == ProductionTaskStatus.COMPLETED)
        })
        return tasks
    }
}
