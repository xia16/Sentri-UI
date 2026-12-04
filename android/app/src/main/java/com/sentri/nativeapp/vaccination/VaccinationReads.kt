package com.sentri.nativeapp.vaccination

import com.sentri.nativeapp.pigs.*

/** Full history and the old active/today prefetch use distinct scoped keys. */
class VaccinationReads(private val remote: VaccinationReadRemote, cache: SnapshotCache,
    check: (ScopeLease) -> Unit, private val summaryOnly: Boolean = false, now: () -> Long = System::currentTimeMillis) {
    private val snapshots = ScopedSnapshotReads(cache, check, now)
    suspend fun page(lease: ScopeLease, request: VaccinationPageRequest,
        cacheOnly: Boolean = false): CachedResult<VaccinationPage> =
        snapshots.read(lease, if (summaryOnly) "home_vaccination_page_v2" else "vaccination_page", VaccinationReadCodec.key(request), cacheOnly,
            { remote.page(lease, request) }, VaccinationReadCodec::encodePage, VaccinationReadCodec::decodePage) {
            VaccinationReadValidation.page(lease.scope.farmId, request, it, summaryOnly)
        }
    suspend fun detail(lease: ScopeLease, id: String,
        cacheOnly: Boolean = false): CachedResult<VaccinationTask?> {
        require(id.isNotBlank())
        return snapshots.read(lease, if (summaryOnly) "home_vaccination_detail_v2" else "vaccination_detail", id, cacheOnly,
            { remote.detail(lease, id) }, VaccinationReadCodec::encodeDetail, VaccinationReadCodec::decodeDetail) {
            it?.let { task -> require(task.id == id); VaccinationReadValidation.task(lease.scope.farmId, task, summaryOnly) }
        }
    }
}
