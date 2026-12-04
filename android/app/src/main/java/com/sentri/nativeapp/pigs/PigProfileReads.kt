package com.sentri.nativeapp.pigs

import org.json.JSONArray
import org.json.JSONObject

/** Full profiles use separate snapshot kinds; a basic PigDetail can never satisfy this read. */
class PigProfileReads(private val remote: PigProfileRemote, private val cache: SnapshotCache, private val check: (ScopeLease) -> Unit,
    now: () -> Long = System::currentTimeMillis) {
    private val reads = ScopedSnapshotReads(cache, check, now)
    private val unitRosters = java.util.concurrent.ConcurrentHashMap<Pair<ScopeLease, String>, CachedResult<UnitPigProfileRoster>>()
    fun peekUnitRoster(lease: ScopeLease, unitId: String): CachedResult<UnitPigProfileRoster>? {
        check(lease)
        return unitRosters[lease to unitId]?.let { it.copy(source = DataSource.CACHE, refreshFailure = null) }
    }
    suspend fun page(lease: ScopeLease, request: PigProfileRequest, cacheOnly: Boolean = false): CachedResult<PigProfilePage> {
        return try { reads.read(lease, "pig_profile_page", PigProfileCodec.key(request), cacheOnly, { remote.page(lease, request) },
            PigProfileCodec::encodePage, PigProfileCodec::decodePage, { PigProfileValidation.page(lease.scope, request, it) }) }
        catch (missing: CacheMiss) { if (cacheOnly) offlinePage(lease, request) else throw missing }
    }
    suspend fun searchActiveFarmPigs(lease: ScopeLease, query: String, offset: Int, cacheOnly: Boolean): CachedResult<PigProfilePage> {
        require(query.isNotBlank())
        return page(lease, PigProfileRequest(PigFilter(search = query, pageSize = 30),
            lifecycles = setOf(PigLifecycle.ACTIVE), order = PigProfileOrder.LOCATION_IDENTITY, offset = offset), cacheOnly)
    }
    suspend fun completeUnitRoster(lease: ScopeLease, unitId: String,
        cacheOnly: Boolean = false): CachedResult<UnitPigProfileRoster> {
        require(unitId.isNotBlank())
        fun validate(roster: UnitPigProfileRoster) {
            require(roster.unitId == unitId && roster.total == roster.pigs.size && roster.total <= 10_000)
            require(roster.pigs.map(PigProfile::id).distinct().size == roster.total)
            roster.pigs.forEach { pig ->
                PigProfileValidation.profile(lease.scope, pig)
                require(pig.location?.unitId == unitId && pig.lifecycle == PigLifecycle.ACTIVE.name)
            }
        }
        val result = reads.read(lease, "pig_profile_unit_complete", unitId, cacheOnly, {
            val pigs = mutableListOf<PigProfile>()
            var total: Int? = null
            do {
                val request = PigProfileRequest(PigFilter(pageSize = 100),
                    lifecycles = setOf(PigLifecycle.ACTIVE), order = PigProfileOrder.LOCATION_IDENTITY,
                    offset = pigs.size, unitId = unitId)
                val result = page(lease, request)
                if (result.source != DataSource.NETWORK) throw (result.refreshFailure ?: CacheMiss())
                val page = result.value
                PigProfileValidation.page(lease.scope, request, page)
                val expected = requireNotNull(page.total)
                require(expected <= 10_000 && (total == null || expected == total))
                total = expected
                require(page.pigs.isNotEmpty() || pigs.size == expected)
                pigs += page.pigs
                require(pigs.size <= expected)
            } while (pigs.size < requireNotNull(total))
            UnitPigProfileRoster(unitId, pigs, requireNotNull(total))
        }, { roster -> JSONObject().put("format", 1).put("unitId", roster.unitId)
            .put("total", roster.total)
            .put("pigs", JSONArray(roster.pigs.map(PigProfileCodec::encodeDetail))).toString()
        }, { encoded -> JSONObject(encoded).let { root ->
            require(root.keys().asSequence().toSet() == setOf("format", "unitId", "total", "pigs"))
            require(root.getInt("format") == 1)
            val pigs = root.getJSONArray("pigs")
            UnitPigProfileRoster(root.getString("unitId"),
                (0 until pigs.length()).map { index ->
                    requireNotNull(PigProfileCodec.decodeDetail(pigs.getString(index)))
                }, root.getInt("total"))
        } }, ::validate)
        if (result.source == DataSource.NETWORK) kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
            result.value.pigs.forEach { pig ->
                check(lease)
                cache.write(lease.scope, "pig_profile_detail", pig.id,
                    StoredSnapshot(PigProfileCodec.encodeDetail(pig), result.fetchedAt))
            }
            check(lease)
        }
        // Equal network/cache DTOs must not replace 163 row identities just because their
        // source or timestamp changed. Compare off-main; metadata still uses the new result.
        val canonical = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) {
            val previous = unitRosters[lease to unitId]
            if (previous != null && previous.value == result.value) result.copy(value = previous.value) else result
        }
        check(lease)
        unitRosters[lease to unitId] = canonical
        if (unitRosters.size > 32) unitRosters.keys.firstOrNull { it != (lease to unitId) }?.let(unitRosters::remove)
        return canonical
    }
    suspend fun careMarks(lease: ScopeLease, units: List<String>, cached: Boolean): CachedResult<List<SectionCareMark>> {
        val ids = units.distinct().sorted()
        return reads.read(lease, "section_care_marks", JSONArray(ids).toString(), cached, { remote.careMarks(lease, ids) },
            { rows -> JSONArray(rows.map { JSONArray(listOf(it.id, it.pigId, it.care)) }).toString() },
            { text -> JSONArray(text).let { values -> (0 until values.length()).map { i ->
                values.getJSONArray(i).let { SectionCareMark(it.getString(0), it.getString(1), it.getString(2)) }
            } } }, { rows -> require(rows.all { it.id.isNotBlank() && it.pigId.isNotBlank() }) })
    }

    suspend fun feedOverride(lease: ScopeLease, pig: String, cached: Boolean) =
        reads.read(lease, "pig_feed_override", pig, cached, { remote.feedOverride(lease, pig) },
            { row -> JSONObject().apply { if (row != null) {
                put("product", row.productId); put("kg", row.kg); put("location", row.location); put("modified", row.modified)
            } }.toString() },
            { value -> JSONObject(value).let { obj -> if (!obj.has("product")) null else
                PigFeedOverride(obj.getString("product"), obj.optString("kg").ifBlank { null }, obj.optString("location").ifBlank { null },
                    obj.optString("modified").ifBlank { null }) } }, { require(it == null || it.productId.isNotBlank()) })

    suspend fun detail(lease: ScopeLease, id: String, cacheOnly: Boolean = false): CachedResult<PigProfile?> {
        require(id.isNotBlank())
        val request = PigProfileRequest(filter = PigFilter(pageSize = 1), ids = setOf(id), includeCount = false)
        return reads.read(lease, "pig_profile_detail", id, cacheOnly, {
            val page = remote.page(lease, request)
            PigProfileValidation.page(lease.scope, request, page)
            page.pigs.singleOrNull()
        }, PigProfileCodec::encodeDetail, PigProfileCodec::decodeDetail, { value ->
            value?.let { require(it.id == id); PigProfileValidation.profile(lease.scope, it) }
        })
    }
    internal suspend fun refreshNoteDetails(lease: ScopeLease, ids: List<String>) =
        kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
            ids.chunked(100).forEach { chunk ->
                check(lease)
                val request = PigProfileRequest(PigFilter(pageSize = chunk.size), ids = chunk.toSet(), includeCount = false)
                val result = remote.page(lease, request)
                PigProfileValidation.page(lease.scope, request, result)
                check(lease)
                val at = System.currentTimeMillis()
                result.pigs.forEach { pig ->
                    cache.write(lease.scope, "pig_profile_detail", pig.id, StoredSnapshot(PigProfileCodec.encodeDetail(pig), at))
                }
            }
        }

    private suspend fun offlinePage(lease: ScopeLease, request: PigProfileRequest, exactCode: Boolean = false): CachedResult<PigProfilePage> =
        kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
            check(lease)
            if (request.lifecycles != setOf(PigLifecycle.ACTIVE)) throw CacheMiss()
            val locations = cache.read(lease.scope, "locations", "all") ?: throw CacheMiss()
            val units = SnapshotCodec.locations(locations.payload).units.filter {
                request.unitId == null || it.id == request.unitId
            }
            if (request.unitId != null && units.isEmpty()) throw CacheMiss()
            val rosters = units.map { completeUnitRoster(lease, it.id, cacheOnly = true) }
            val rows = rosters.flatMap { it.value.pigs }.filter { pig ->
                (request.ids == null || pig.id in request.ids) &&
                (request.roles.isEmpty() || pig.role in request.roles.map { it.name }) &&
                (request.batchId == null || pig.currentBatchId == request.batchId) &&
                (request.filter.unitCode.isBlank() || pig.locationCode?.startsWith(request.filter.unitCode) == true) &&
                (request.filter.penLocation == null || pig.location?.penLocation == request.filter.penLocation) &&
                matchesSearch(pig, request.filter.search, exactCode)
            }.let { rows -> if (request.order == PigProfileOrder.LOCATION_IDENTITY)
                rows.sortedWith(compareBy(nullsLast<String>()) { pig: PigProfile -> pig.locationCode }
                    .thenBy(nullsLast<String>()) { it.earTag }.thenBy(nullsLast<String>()) { it.earNotch }.thenBy { it.id }) else rows.sortedBy { it.id } }
            val value = PigProfilePage(request, rows.drop(request.offset).take(request.filter.pageSize),
                if (request.includeCount) rows.size else null)
            PigProfileValidation.page(lease.scope, request, value); check(lease)
            CachedResult(value, DataSource.CACHE, (rosters.map { it.fetchedAt } + locations.fetchedAt).min())
        }

    private fun matchesSearch(pig: PigProfile, query: String, exactCode: Boolean): Boolean {
        if (query.isBlank()) return true
        val tags = listOfNotNull(pig.earTag, pig.earNotch, pig.extendedEarTag)
        return if (exactCode) query in tags
        else tags.any { it.contains(query) } || pig.location?.penLocation?.contains(query) == true
    }

    suspend fun exactFarmEarCode(lease: ScopeLease, code: String): CachedResult<List<PigProfile>> {
        require(code.isNotBlank())
        val request = PigProfileRequest(PigFilter(search = code, pageSize = 2), includeCount = false)
        val result = try { reads.read(lease, "pig_profile_farm_scan", PigProfileCodec.key(request), false,
            { PigProfilePage(request, remote.exactFarmEarCode(lease, code), null) },
            PigProfileCodec::encodePage, PigProfileCodec::decodePage, { page ->
                PigProfileValidation.page(lease.scope, request, page)
                require(page.pigs.all { code in listOf(it.earTag, it.earNotch, it.extendedEarTag) })
            }) } catch (failure: Exception) {
            if (failure !is com.sentri.nativeapp.network.ApiFailure.Network &&
                failure !is com.sentri.nativeapp.auth.AuthUnavailable) throw failure
            return exactEarCode(lease, code, cacheOnly = true).copy(refreshFailure = failure)
        }
        return CachedResult(result.value.pigs, result.source, result.fetchedAt, result.refreshFailure)
    }

    suspend fun exactEarCode(lease: ScopeLease, code: String,
        cacheOnly: Boolean = false): CachedResult<List<PigProfile>> {
        require(code.isNotBlank())
        val request = PigProfileRequest(PigFilter(search = code, pageSize = 2),
            lifecycles = setOf(PigLifecycle.ACTIVE), includeCount = false)
        return try { reads.read(lease, "pig_profile_scan", PigProfileCodec.key(request), cacheOnly,
            { remote.exactEarCode(lease, code).let { PigProfilePage(request, it, null) } },
            PigProfileCodec::encodePage, PigProfileCodec::decodePage, { page ->
                PigProfileValidation.page(lease.scope, request, page)
                require(page.pigs.all { it.lifecycle == PigLifecycle.ACTIVE.name &&
                    code in listOf(it.earTag, it.earNotch, it.extendedEarTag) })
            }).let { result -> CachedResult(result.value.pigs, result.source,
                result.fetchedAt, result.refreshFailure) }
        } catch (missing: CacheMiss) {
            if (!cacheOnly) throw missing
            val directory = offlinePage(lease, request, exactCode = true)
            val exact = directory.value.pigs.filter { code in listOf(it.earTag, it.earNotch, it.extendedEarTag) }
            CachedResult(exact, DataSource.CACHE, directory.fetchedAt)
        }
    }
}
object PigProfileValidation {
    fun page(scope: DataScope, request: PigProfileRequest, value: PigProfilePage) {
        require(value.request == request && value.pigs.size <= request.filter.pageSize)
        require(if (request.includeCount) value.total != null && value.total >= 0 else value.total == null)
        require(value.pigs.map { it.id }.distinct().size == value.pigs.size)
        require(value.pigs.all { request.ids == null || it.id in request.ids })
        value.pigs.forEach {
            profile(scope, it)
            require(request.unitId == null || it.location?.unitId == request.unitId)
            require(request.filter.penLocation == null || it.location?.penLocation == request.filter.penLocation)
            require(request.roles.isEmpty() || it.role in request.roles.map { role -> role.name })
            require(request.lifecycles.isEmpty() || it.lifecycle in request.lifecycles.map { lifecycle -> lifecycle.name })
            require(request.batchId == null || it.currentBatchId == request.batchId)
        }
    }
    fun profile(scope: DataScope, value: PigProfile) {
        require(value.id.isNotBlank() && value.farmId == scope.farmId)
        require(value.health == null || value.health.farmId == scope.farmId)
        require(value.semen == null || (value.semen.farmId == scope.farmId && value.semen.boarId == value.id))
        require(value.batch == null || value.currentBatchId == null || value.batch.id == value.currentBatchId)
        require(value.batch?.farmId == null || value.batch.farmId == scope.farmId)
        require(value.health?.prescriptionCount?.let { it >= 0 } != false)
        require(value.health?.diseases?.all { it.detail == null || it.detail.id == it.id } != false)
        require(value.health?.symptoms?.all { it.detail == null || it.detail.id == it.id } != false)
    }
}
