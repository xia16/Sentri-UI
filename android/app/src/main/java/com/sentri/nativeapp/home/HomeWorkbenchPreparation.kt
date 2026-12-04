package com.sentri.nativeapp.home

import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.production.ProductionTaskStatus
import com.sentri.nativeapp.therapy.TherapyRow
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext

/** Prepared facts, not composables. Large dose histories never run in composition or a scroll frame. */
internal data class HomePreparedWorkbench(
    val scope: HomeTaskScope?, val vaccinationScope: HomeVaccinationScope?, val transferScope: HomeTransferScope?,
    val tasks: List<HomeScopedTask>, val vaccinations: List<HomeScopedVaccination>,
    val transfers: List<HomeScopedTransfer>, val therapies: List<TherapyRow>,
    val allProduction: List<HomeScopedTask>, val allVaccinations: List<HomeScopedVaccination>,
    val closedTasks: List<HomeScopedTask>, val cards: List<HomeCardDisplay>, val closedCards: List<HomeCardDisplay>,
    val sectionCounts: Map<String, Int>?, val unitCounts: Map<String, Int>?,
)

private data class WorkbenchScopeKey(val section: String?, val unit: String?)
private data class WorkbenchInputs(val places: HomePlaces?, val production: List<com.sentri.nativeapp.production.TaskMetadata>?,
    val vaccinations: List<com.sentri.nativeapp.vaccination.VaccinationTask>?,
    val transfers: List<HomeTransferTask>?, val therapies: List<TherapyRow>?, val now: Long, val timezone: String?)
private data class WorkbenchEntry(val inputs: WorkbenchInputs, val result: HomePreparedWorkbench)

@Composable internal fun rememberHomeWorkbench(state: HomeLiveState, section: HomePlaceSection?, unit: FarmUnit?,
    now: Long): HomePreparedWorkbench? {
    val resources = LocalContext.current.resources
    val zh = LocalConfiguration.current.locales[0].language == "zh"
    // Keep every visited scope and prepare the other local scopes in advance. A unit change
    // must not discard its already-computed cards. Session/farm/language changes isolate the map.
    val entries = remember(state.lease, state.account?.farm?.id, zh) {
        mutableStateMapOf<WorkbenchScopeKey, WorkbenchEntry>()
    }
    val key = WorkbenchScopeKey(section?.id, unit?.id)
    val inputs = WorkbenchInputs(state.places?.value, state.production?.value,
        if (HomeFeatureFlags.vaccinationEnabled) state.vaccination?.value else null,
        state.transfer?.value, state.therapy?.value, now, state.account?.farm?.timezone)
    LaunchedEffect(entries, key, inputs) {
        if (inputs.places == null) return@LaunchedEffect
        val scopes = buildList {
            add(section to unit)
            inputs.places.sections.forEach { candidate ->
                add(candidate to null)
                candidate.units.forEach { add(candidate to it) }
            }
        }.distinctBy { WorkbenchScopeKey(it.first?.id, it.second?.id) }
        for ((candidate, selectedUnit) in scopes) {
            val candidateKey = WorkbenchScopeKey(candidate?.id, selectedUnit?.id)
            if (entries[candidateKey]?.inputs == inputs) continue
            val result = withContext(Dispatchers.Default) {
                val job = coroutineContext
                prepareHomeWorkbench(state, candidate, selectedUnit, now, zh, { job.ensureActive() }) { id, args ->
                    resources.getString(id, *args)
                }
            }
            entries[candidateKey] = WorkbenchEntry(inputs, result)
            // Bound presentation memory; durable business snapshots remain in SQLite.
            if (entries.size > 128) entries.keys.firstOrNull { it != key && it != candidateKey }?.let(entries::remove)
        }
    }
    return entries[key]?.result
}

internal fun prepareHomeWorkbench(state: HomeLiveState, section: HomePlaceSection?, unit: FarmUnit?, now: Long,
    zh: Boolean, checkCancelled: () -> Unit = {},
    includeVaccination: Boolean = HomeFeatureFlags.vaccinationEnabled, text: (Int, Array<out Any>) -> String): HomePreparedWorkbench {
    val places = state.places?.value
    val sections = places?.sections.orEmpty()
    val timezone = state.account?.farm?.timezone
    val scope = if (places != null && state.production != null)
        HomeTaskScopeProjector.project(state.production.value, places, now, allowPartial = true) else null
    checkCancelled()
    val vaccines = if (includeVaccination && places != null && state.vaccination != null)
        HomeVaccinationScopeProjector.project(state.vaccination.value, places, now, allowPartial = true) else null
    checkCancelled()
    val moves = if (places != null && state.transfer != null)
        HomeTransferScopeProjector.project(state.transfer.value, places, now, allowPartial = true) else null
    val tasks = when {
        section == null || scope == null -> emptyList()
        unit != null -> scope.inUnit(unit.id)
        else -> scope.inSection(section.id).sortedWith(compareBy<HomeScopedTask>(
            { overviewProductionRank(it.task.kind) },
            { it.task.plan?.startedAt?.let(TimestampInstant::seconds) ?: java.math.BigDecimal.valueOf(Long.MAX_VALUE) },
            { it.task.id }))
    }
    val vaccinationTasks = when {
        section == null || vaccines == null -> emptyList()
        unit != null -> vaccines.inUnit(unit.id)
        else -> vaccines.inSection(section.id)
    }
    val transfers = when {
        section == null || moves == null -> emptyList()
        unit != null -> moves.inUnit(unit.id)
        else -> moves.inSection(section.id)
    }
    val therapies = if (section == null) emptyList() else homeTherapies(state.therapy?.value.orEmpty(), section, unit)
    val allProduction = if (places == null) emptyList() else HomeTaskScopeProjector.project(
        state.production?.value.orEmpty(), places, Long.MAX_VALUE, allowPartial = true).visible.filter {
        section?.id in it.sectionIds && (unit == null || unit.id in it.unitIds) }
    checkCancelled()
    val allVaccinations = if (!includeVaccination || places == null) emptyList() else HomeVaccinationScopeProjector.project(
        state.vaccination?.value.orEmpty(), places, Long.MAX_VALUE, allowPartial = true).visible.filter {
        section?.id in it.sectionIds && (unit == null || unit.id in it.unitIds) }
    val today = homeDay(now, timezone)
    val todayClosed = state.production?.value.orEmpty().filter { it.status == ProductionTaskStatus.COMPLETED &&
        homeMillis(it.endedAt)?.let { at -> homeDay(at, timezone) == today } == true }
    val originals = todayClosed.associateBy { it.id }
    val closedTasks = if (places == null) emptyList() else HomeTaskScopeProjector.project(
        todayClosed.map { it.copy(status = ProductionTaskStatus.RUNNING) }, places, Long.MAX_VALUE, allowPartial = true)
        .visible.filter { section?.id in it.sectionIds && (unit == null || unit.id in it.unitIds) }
        .map { it.copy(task = originals.getValue(it.task.id)) }
    val routeUnits = sections.flatMap(HomePlaceSection::units)
    val cards = if (section == null) emptyList() else buildHomeCardModels(tasks, vaccinationTasks, therapies,
        transfers, section, unit, timezone, now, zh, checkCancelled = checkCancelled, routeUnits = routeUnits, text = text)
    val closedCards = if (section == null) emptyList() else buildHomeCardModels(closedTasks, emptyList(), emptyList(),
        emptyList(), section, unit, timezone, now, zh, checkCancelled = checkCancelled, text = text)
    checkCancelled()
    val countsReady = scope != null && (vaccines != null || !includeVaccination) && moves != null
    val sectionCounts = if (!countsReady) null else sections.associate { candidate -> candidate.id to (
        scope!!.inSection(candidate.id).size + (vaccines?.inSection(candidate.id)?.size ?: 0) + moves!!.inSection(candidate.id).size +
            homeTherapies(state.therapy?.value.orEmpty(), candidate, null).size) }
    val unitCounts = if (!countsReady) null else section?.units?.associate { candidate -> candidate.id to (
        scope!!.inUnit(candidate.id).size + (vaccines?.inUnit(candidate.id)?.size ?: 0) + moves!!.inUnit(candidate.id).size +
            homeTherapies(state.therapy?.value.orEmpty(), section, candidate).size) }
    return HomePreparedWorkbench(scope, vaccines, moves, tasks, vaccinationTasks, transfers, therapies,
        allProduction, allVaccinations, closedTasks, cards, closedCards, sectionCounts, unitCounts)
}
