package com.sentri.nativeapp.home

import com.sentri.nativeapp.auth.AuthUnavailable
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.therapy.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray

fun interface HomeTherapyReads {
    suspend fun load(lease: ScopeLease): CachedResult<List<TherapyRow>>
    suspend fun cached(lease: ScopeLease): CachedResult<List<TherapyRow>> = throw CacheMiss()
}

/** One Home instance per legacy therapy, with every administration kept in its course. */
class HomeTherapyCatalogReader(private val reads: TherapyReads, private val cache: SnapshotCache,
    private val check: (ScopeLease) -> Unit) : HomeTherapyReads {
    override suspend fun load(lease: ScopeLease) = read(lease, false)
    override suspend fun cached(lease: ScopeLease) = read(lease, true)
    private suspend fun read(lease: ScopeLease, cacheOnly: Boolean): CachedResult<List<TherapyRow>> = withContext(Dispatchers.IO) {
        fun saved(failure: Exception? = null): CachedResult<List<TherapyRow>> {
            val stored = cache.read(lease.scope, "home_therapy_courses", "all") ?: throw (failure ?: CacheMiss())
            val rows = try {
                val array = JSONArray(stored.payload)
                (0 until array.length()).map { requireNotNull(TherapyReadCodec.decodeDetail(array.getString(it))) }
                    .also { TherapyReadValidation.rows(lease.scope.farmId, it) }
            } catch (_: Exception) { throw CacheInvalid() }
            check(lease)
            return CachedResult(rows, DataSource.CACHE, stored.fetchedAt, failure)
        }
        check(lease)
        if (cacheOnly) return@withContext saved()
        try {
            val rows = mutableListOf<TherapyRow>()
            do {
                val page = reads.page(lease, TherapyPageRequest(statuses = setOf("NotStarted", "InProgress"),
                    order = TherapyReadOrder.ID_ASC, offset = rows.size, limit = 50))
                if (page.source == DataSource.CACHE) return@withContext saved(page.refreshFailure ?: CacheMiss())
                rows += page.value.rows
                require(rows.size <= 20_000 && rows.distinctBy { it.id }.size == rows.size)
                check(lease)
            } while (page.value.hasMore)
            val at = System.currentTimeMillis()
            cache.write(lease.scope, "home_therapy_courses", "all",
                StoredSnapshot(JSONArray(rows.map(TherapyReadCodec::encodeDetail)).toString(), at))
            rows.forEach { row ->
                cache.write(lease.scope, "therapy_detail", row.id, StoredSnapshot(TherapyReadCodec.encodeDetail(row), at))
            }
            check(lease)
            CachedResult(rows, DataSource.NETWORK, at)
        } catch (e: CancellationException) { throw e }
        catch (e: Exception) {
            check(lease)
            if (e !is ApiFailure.Network && e !is AuthUnavailable) throw e
            saved(e)
        }
    }
}
