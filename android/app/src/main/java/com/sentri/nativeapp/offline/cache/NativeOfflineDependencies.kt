package com.sentri.nativeapp.offline.cache

import com.sentri.nativeapp.AppContainer
import com.sentri.nativeapp.home.HomeFeatureFlags
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*

/** Composition root for the offline dependencies of the currently implemented native features. */
internal class NativeOfflineDependencies(private val app: AppContainer) {
    fun core(lease: ScopeLease): List<OfflineCacheStep> = buildList {
        add(OfflineCacheStep("locations") { app.pigs.locations(lease, it) })
        add(OfflineCacheStep("production") { app.homeProductionCatalog.load(lease, it) })
        add(OfflineCacheStep("transfer") { app.homeTransferCatalog.load(lease, it) })
        add(OfflineCacheStep("therapy") { if (it) app.homeTherapyCatalog.cached(lease) else app.homeTherapyCatalog.load(lease) })
        add(OfflineCacheStep("conditions") { app.healthReferences.catalog(lease, it) })
        add(OfflineCacheStep("medicines") { app.therapy.medications(lease, it) })
        add(OfflineCacheStep("brands") { app.therapy.catalogs(lease, it) })
        add(OfflineCacheStep("methods") { app.therapy.treatments(lease, it) })
        add(OfflineCacheStep("active-batches") { batches(lease, BatchRequest.active(), it) })
        add(OfflineCacheStep("unfinished-batches") { batches(lease, BatchRequest.unfinished(), it) })
        add(OfflineCacheStep("equipment") { app.deviceInspections.list(lease, it) })
        if (HomeFeatureFlags.vaccinationEnabled)
            add(OfflineCacheStep("vaccination") { app.homeVaccinationCatalog.load(lease, it) })
    }

    private suspend fun batches(lease: ScopeLease, first: BatchRequest, cacheOnly: Boolean): CachedResult<BatchPage> {
        var request = first
        var last: CachedResult<BatchPage>
        var source = DataSource.NETWORK
        do {
            last = app.productionAuxiliary.batches(lease, request, cacheOnly)
            if (last.source != DataSource.NETWORK) source = DataSource.CACHE
            if (last.value.hasMore && last.value.batches.isEmpty()) throw com.sentri.nativeapp.network.ApiFailure.Protocol()
            request = request.copy(offset = request.offset + last.value.batches.size)
            require(request.offset <= 20_000)
        } while (last.value.hasMore)
        return last.copy(source = source)
    }

    suspend fun dependent(lease: ScopeLease): List<OfflineCacheStep> = buildList {
        // Missing one domain must not prevent all other available domains from being prepared.
        suspend fun <T> available(read: suspend () -> T): T? = try { read() }
            catch (_: CacheMiss) { null } catch (_: CacheInvalid) { null }
        val locations = available { app.pigs.locations(lease, true).value }
        if (locations == null) add(OfflineCacheStep("missing-locations") { throw CacheMiss() })
        locations?.units?.forEach { unit ->
            add(OfflineCacheStep("stock:${unit.id}") { app.homeUnitStock.current(lease, unit.id, it) })
            add(OfflineCacheStep("pens:${unit.id}") { app.homeUnitPenRoster.current(lease, unit.id, it) })
            add(OfflineCacheStep("roster:${unit.id}") { offline ->
                val roster = app.pigProfiles.completeUnitRoster(lease, unit.id, offline)
                // Measurements are fetched in batches but seed each pig's detail read key.
                var source = roster.source
                for (ids in roster.value.pigs.map { it.id }.chunked(100)) {
                    val readings = app.pigMeasurements.measurements(lease, ids.toSet(), offline)
                    if (readings.source != DataSource.NETWORK) source = DataSource.CACHE
                }
                CachedResult(roster.value, source, roster.fetchedAt, roster.refreshFailure)
            })
            add(OfflineCacheStep("check-in:${unit.id}") { app.unitCheckInHistory.latest(lease, unit.locationCode, it) })
            add(OfflineCacheStep("check-in-log:${unit.id}") { app.recentUnitCheckIns.page(lease, unit.locationCode, 0, it) })
            add(OfflineCacheStep("remarks:${unit.id}") { app.unitInspections.remarks(lease, unit.locationCode, it) })
            add(OfflineCacheStep("maintenance:${unit.id}") { app.homeUnitMaintenance.current(lease, unit.id, it) })
            locations.pens.filter { it.unitId == unit.id }.mapNotNull { it.locationCode }.distinct().forEach { pen ->
                add(OfflineCacheStep("inventory:$pen") { app.locationInventory.current(lease, unit.id, pen, it) })
                add(OfflineCacheStep("equipment:$pen") { app.deviceInspections.forPen(lease, pen, it) })
            }
        }
        val tasks = available { app.homeProductionCatalog.load(lease, true).value }
        if (tasks == null) add(OfflineCacheStep("missing-production") { throw CacheMiss() })
        tasks?.forEach { task ->
            add(OfflineCacheStep("task:${task.id}") { offline -> when (task.kind) {
                ProductionTaskKind.ESTRUS -> app.estrus.task(lease, task.id, offline)
                ProductionTaskKind.MATING -> app.mating.task(lease, task.id, offline)
                ProductionTaskKind.RE_ESTRUS -> app.reEstrus.task(lease, task.id, offline)
                ProductionTaskKind.PREGNANCY -> app.pregnancy.task(lease, task.id, offline)
                ProductionTaskKind.FARROWING -> app.farrowing.task(lease, task.id, offline)
                ProductionTaskKind.PIGLET_PROCESSING -> app.piglet.task(lease, task.id, offline)
                ProductionTaskKind.POSTPARTUM -> app.postpartum.task(lease, task.id, offline)
                ProductionTaskKind.LACTATION -> app.lactation.task(lease, task.id, offline)
                ProductionTaskKind.NURSERY -> app.nursery.task(lease, task.id, offline)
                ProductionTaskKind.FATTENING -> app.fattening.task(lease, task.id, offline)
            } })
        }
        available { app.homeTransferCatalog.load(lease, true).value }?.forEach { task ->
            add(OfflineCacheStep("transfer:${task.id}") { app.homeTransferDetail.task(lease, task.id, it) })
        }
        available { app.homeTherapyCatalog.cached(lease).value }?.map { it.prescriptionId }?.distinct()?.forEach { id ->
            add(OfflineCacheStep("prescription:$id") { app.therapy.context(lease, id, it) })
        }
        tasks?.map { it.batch.id }?.distinct()?.forEach { id ->
            add(OfflineCacheStep("batch:$id") { app.productionAuxiliary.batch(lease, id, it) })
        }
    }
}
