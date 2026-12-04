package com.sentri.nativeapp.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentri.nativeapp.inspection.UnitCheckInHistoryReads
import com.sentri.nativeapp.inspection.UnitCheckInSummary
import com.sentri.nativeapp.network.RequestContextChanged
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.pigs.ScopeLease
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.joinAll
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit

data class HomePickerUnitSummary(
    val stock: CachedResult<HomeUnitStock>? = null,
    val lastCheckIn: CachedResult<UnitCheckInSummary?>? = null,
    val stockLoading: Boolean = true,
    val checkInLoading: Boolean = true,
    val stockFailed: Boolean = false,
    val checkInFailed: Boolean = false,
)

data class HomePickerSummaryState(
    val lease: ScopeLease? = null,
    val units: Map<String, HomePickerUnitSummary> = emptyMap(),
)

/** Warm selector facts ahead of opening. Keep last facts while a bounded refresh prepares one snapshot. */
class HomePickerSummaryViewModel(
    private val stock: HomeUnitStockReads,
    private val checkIns: UnitCheckInHistoryReads,
    private val check: (ScopeLease) -> Unit,
) : ViewModel() {
    private data class RequestKey(val lease: ScopeLease, val units: List<Pair<String, String>>,
        val placesFetchedAt: Long)

    private val mutable = MutableStateFlow(HomePickerSummaryState())
    val state = mutable.asStateFlow()
    private var key: RequestKey? = null
    private var job: Job? = null
    private var generation = 0L
    private var currentUnits: List<FarmUnit> = emptyList()
    private var knownLocations: Map<String, String> = emptyMap()

    fun open(lease: ScopeLease, units: List<FarmUnit>, placesFetchedAt: Long) {
        try { check(lease) } catch (_: RequestContextChanged) { clear(); return }
        require(units.all { it.farmId == lease.scope.farmId && it.id.isNotBlank() &&
            it.locationCode.isNotBlank() })
        require(units.map(FarmUnit::id).distinct().size == units.size)
        val requested = RequestKey(lease, units.map { it.id to it.locationCode }, placesFetchedAt)
        if (requested == key) return
        job?.cancel()
        key = requested
        currentUnits = units.toList()
        val run = ++generation
        val sameLease = mutable.value.lease == lease
        val retained = if (sameLease) mutable.value.units else emptyMap()
        val initial = units.associate { unit ->
            val prior = retained[unit.id]?.takeIf { knownLocations[unit.id] == unit.locationCode }
            unit.id to (prior?.copy(stockLoading = prior.stock == null, checkInLoading = prior.lastCheckIn == null)
                ?: HomePickerUnitSummary())
        }
        knownLocations = (if (sameLease) knownLocations else emptyMap()) + units.associate { it.id to it.locationCode }
        mutable.value = HomePickerSummaryState(lease, retained + initial)
        job = viewModelScope.launch {
            val cached = initial.toMutableMap()
            for (unit in units) {
                var summary = cached.getValue(unit.id)
                try { summary = summary.copy(stock = stock.current(lease, unit.id, true), stockLoading = false) }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (_: com.sentri.nativeapp.pigs.CacheMiss) { }
                catch (_: com.sentri.nativeapp.pigs.CacheInvalid) { }
                try { summary = summary.copy(lastCheckIn = checkIns.latest(lease, unit.locationCode, true), checkInLoading = false) }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (_: com.sentri.nativeapp.pigs.CacheMiss) { }
                catch (_: com.sentri.nativeapp.pigs.CacheInvalid) { }
                cached[unit.id] = summary
            }
            check(lease)
            if (run != generation || key != requested) return@launch
            mutable.value = HomePickerSummaryState(lease, mutable.value.units + cached)
            val permits = Semaphore(4)
            val completed = cached.toMutableMap()
            units.map { unit ->
                launch {
                    permits.withPermit {
                        var summary = cached.getValue(unit.id)
                        try {
                            val result = stock.current(lease, unit.id)
                            check(lease)
                            summary = summary.copy(stock = result, stockLoading = false, stockFailed = false)
                        } catch (_: RequestContextChanged) {
                            clearIfCurrent(run, requested)
                            return@withPermit
                        } catch (cancelled: CancellationException) { throw cancelled }
                        catch (_: Exception) {
                            summary = summary.copy(stockLoading = false, stockFailed = true)
                        }
                        try {
                            val result = checkIns.latest(lease, unit.locationCode)
                            check(lease)
                            summary = summary.copy(lastCheckIn = result, checkInLoading = false, checkInFailed = false)
                        } catch (_: RequestContextChanged) {
                            clearIfCurrent(run, requested)
                            return@withPermit
                        } catch (cancelled: CancellationException) { throw cancelled }
                        catch (_: Exception) {
                            summary = summary.copy(checkInLoading = false, checkInFailed = true)
                        }
                        completed[unit.id] = summary
                    }
                }
            }.joinAll()
            if (run == generation && key == requested && mutable.value.lease == lease) {
                try {
                    check(lease)
                    mutable.value = HomePickerSummaryState(lease, mutable.value.units + completed)
                } catch (_: RequestContextChanged) { clearIfCurrent(run, requested) }
            }
        }
    }

    fun retry() {
        val previous = key ?: return
        val pending = currentUnits
        key = null
        open(previous.lease, pending, previous.placesFetchedAt)
    }

    /** Preserve the outgoing page's facts while ensuring the next visit reads again. */
    fun close() {
        generation++
        key = null
        currentUnits = emptyList()
        job?.cancel()
        job = null
    }

    fun clear() {
        close()
        knownLocations = emptyMap()
        mutable.value = HomePickerSummaryState()
    }

    private fun clearIfCurrent(run: Long, requested: RequestKey) {
        if (run == generation && key == requested) clear()
    }
}
