package com.sentri.nativeapp.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentri.nativeapp.auth.AuthUnavailable
import com.sentri.nativeapp.network.AccountContext
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.network.RequestContextChanged
import com.sentri.nativeapp.offline.CommandQueueStore
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.CacheInvalid
import com.sentri.nativeapp.pigs.CacheMiss
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.pigs.ScopeGate
import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.production.TaskMetadata
import com.sentri.nativeapp.vaccination.VaccinationTask
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.flow.update
import com.sentri.nativeapp.offline.cache.OfflinePreparation
import com.sentri.nativeapp.offline.cache.OfflinePreparationProgress

enum class HomeReadIssue { NETWORK, AUTHENTICATION, PERMISSION, NO_SNAPSHOT, INVALID_DATA }

data class HomeSavedWork(val waiting: Int, val uploading: Int, val attention: Int, val farrowingWaiting: Int = 0) {
    val total: Int get() = waiting + uploading + attention
}

data class HomeLiveState(
    val cacheRestoring: Boolean = false,
    val preparation: OfflinePreparationProgress? = null,
    val preparationBlocking: Boolean = false,
    val preparationFailed: Boolean = false,
    val account: AccountContext? = null,
    val lease: ScopeLease? = null,
    val places: CachedResult<HomePlaces>? = null,
    val production: CachedResult<List<TaskMetadata>>? = null,
    val vaccination: CachedResult<List<VaccinationTask>>? = null,
    val transfer: CachedResult<List<HomeTransferTask>>? = null,
    val placesLoading: Boolean = false,
    val productionLoading: Boolean = false,
    val vaccinationLoading: Boolean = false,
    val transferLoading: Boolean = false,
    val placesIssue: HomeReadIssue? = null,
    val productionIssue: HomeReadIssue? = null,
    val vaccinationIssue: HomeReadIssue? = null,
    val transferIssue: HomeReadIssue? = null,
    val savedWork: HomeSavedWork? = null,
    val therapy: CachedResult<List<com.sentri.nativeapp.therapy.TherapyRow>>? = null,
    val therapyLoading: Boolean = false,
    val therapyIssue: HomeReadIssue? = null,
)

class HomeLiveViewModel(
    private val places: HomePlaceReads,
    private val production: HomeProductionReads,
    private val gate: ScopeGate,
    private val queue: CommandQueueStore,
    private val vaccination: HomeVaccinationReads? = null,
    private val transfer: HomeTransferReads? = null,
    private val therapy: HomeTherapyReads? = null,
    private val vaccinationEnabled: Boolean = HomeFeatureFlags.vaccinationEnabled,
    private val preparation: OfflinePreparation? = null,
) : ViewModel() {
    private val mutableState = MutableStateFlow(HomeLiveState())
    val state = mutableState.asStateFlow()
    private var loadJob: Job? = null
    private var preparationJob: Job? = null
    private var attemptedDay: String? = null
    private var lastPreparationAttempt = 0L
    private var preparationRetryable = false

    fun open(account: AccountContext) {
        val lease = try { gate.lease(account) } catch (_: RequestContextChanged) { clear(); return }
        if (state.value.lease == lease) {
            if (preparation != null && attemptedDay != preparation.day()) prepareOffline()
            return
        }
        loadJob?.cancel()
        preparationJob?.cancel()
        attemptedDay = null
        preparationRetryable = false
        mutableState.value = HomeLiveState(account = account, lease = lease, cacheRestoring = true,
            placesLoading = true, productionLoading = true, transferLoading = transfer != null,
            therapyLoading = therapy != null, vaccinationLoading = vaccinationEnabled && vaccination != null)
        if (preparation == null) refresh() else prepareOffline()
    }

    fun clear() {
        preparationJob?.cancel()
        attemptedDay = null
        preparationRetryable = false
        loadJob?.cancel()
        mutableState.value = HomeLiveState()
    }

    fun refresh() {
        if (preparationJob?.isActive == true) return
        if (preparation != null && state.value.preparationFailed) { prepareOffline(force = true); return }
        loadHome()
    }

    private fun loadHome() {
        val lease = state.value.lease ?: return
        loadJob?.cancel()
        mutableState.value = state.value.copy(placesLoading = state.value.places == null, productionLoading = state.value.production == null,
            vaccinationLoading = vaccinationEnabled && vaccination != null && state.value.vaccination == null,
            vaccination = if (vaccinationEnabled) state.value.vaccination else null, transferLoading = transfer != null && state.value.transfer == null,
            placesIssue = null, productionIssue = null, vaccinationIssue = null, transferIssue = null,
            therapyLoading = therapy != null && state.value.therapy == null, therapyIssue = null)
        loadJob = viewModelScope.launch {
            launch {
                try { val saved = readSavedWork(lease); update(lease) { it.copy(savedWork = saved) } }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { /* A local badge read does not block cached content. */ }
            }
            restoreCachedHome(lease)
            try {
                val result = places.load(lease)
                update(lease) { it.copy(places = result, placesIssue = null, placesLoading = false) }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (error: Exception) {
                update(lease) { it.copy(placesIssue = issue(error), placesLoading = false) }
            }
            try {
                val result = production.load(lease)
                update(lease) { it.copy(production = result, productionIssue = null, productionLoading = false) }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (error: Exception) {
                update(lease) { it.copy(productionIssue = issue(error), productionLoading = false) }
            }
            if (vaccinationEnabled && vaccination != null) try {
                val result = vaccination.load(lease)
                update(lease) { it.copy(vaccination = result, vaccinationIssue = null,
                    vaccinationLoading = false) }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (error: Exception) {
                val problem = issue(error)
                update(lease) { it.copy(vaccination = if (problem == HomeReadIssue.INVALID_DATA) null else it.vaccination,
                    vaccinationIssue = problem, vaccinationLoading = false) }
            }
            if (transfer != null) try {
                val result = transfer.load(lease)
                update(lease) { it.copy(transfer = result, transferIssue = null, transferLoading = false) }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (error: Exception) {
                update(lease) { it.copy(transferIssue = issue(error), transferLoading = false) }
            }
            if (therapy != null) try {
                val result = therapy.load(lease)
                update(lease) { it.copy(therapy = result, therapyLoading = false, therapyIssue = null) }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (error: Exception) {
                update(lease) { it.copy(therapyLoading = false, therapyIssue = issue(error)) }
            }

        }
    }

    private suspend fun restoreCachedHome(lease: ScopeLease) = coroutineScope {
        suspend fun <T> saved(read: suspend () -> CachedResult<T>): CachedResult<T>? = try { read() }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: CacheMiss) { null }
            catch (_: CacheInvalid) { null }
            catch (_: ApiFailure.Protocol) { null }
        // Each domain publishes as soon as its own local read finishes. A slow treatment
        // or transfer cache must never hold back already-readable production tasks.
        val localPlaces = async {
            saved { places.load(lease, true) }?.let { value -> update(lease) {
                it.copy(places = value, placesLoading = false, placesIssue = null)
            } }
        }
        val localProduction = async {
            saved { production.load(lease, true) }?.let { value -> update(lease) {
                it.copy(production = value, productionLoading = false, productionIssue = null)
            } }
        }
        val localTransfer = async {
            if (transfer != null) saved { transfer.load(lease, true) }?.let { value -> update(lease) {
                it.copy(transfer = value, transferLoading = false, transferIssue = null)
            } }
        }
        val localTherapy = async {
            if (therapy != null) saved { therapy.cached(lease) }?.let { value -> update(lease) {
                it.copy(therapy = value, therapyLoading = false, therapyIssue = null)
            } }
        }
        val localVaccination = async {
            if (vaccinationEnabled && vaccination != null) saved { vaccination.load(lease, true) }?.let { value -> update(lease) {
                it.copy(vaccination = value, vaccinationLoading = false, vaccinationIssue = null)
            } }
        }
        localPlaces.await(); localProduction.await()
        update(lease) { it.copy(cacheRestoring = false) }
        localTransfer.await(); localTherapy.await(); localVaccination.await()
    }

    private fun prepareOffline(force: Boolean = false, onlyRetryable: Boolean = false) {
        val preparer = preparation ?: return
        val lease = state.value.lease ?: return
        if (preparationJob?.isActive == true) return
        val day = preparer.day()
        val retry = onlyRetryable && attemptedDay == day
        attemptedDay = day
        lastPreparationAttempt = System.currentTimeMillis()
        preparationJob = viewModelScope.launch {
            try {
                // Cache restore precedes the bootstrap decision and all remote reads.
                restoreCachedHome(lease)
                val missingHome = state.value.places == null || state.value.production == null
                val missingCore = missingHome || (transfer != null && state.value.transfer == null) || (therapy != null && state.value.therapy == null) ||
                    (vaccinationEnabled && vaccination != null && state.value.vaccination == null)
                if (force || missingCore || preparer.needsPreparation(lease)) {
                    update(lease) { it.copy(preparationBlocking = missingHome && !retry,
                        preparation = OfflinePreparationProgress()) }
                    val result = preparer.prepare(lease, onlyRetryable = retry) { progress ->
                        update(lease) { it.copy(preparation = progress) }
                    }
                    preparationRetryable = result.retryable
                    restoreCachedHome(lease)
                    update(lease) { it.copy(preparationBlocking = false, preparationFailed = !result.complete,
                        placesLoading = false, productionLoading = false, transferLoading = false, therapyLoading = false, vaccinationLoading = false,
                        placesIssue = if (it.places == null) HomeReadIssue.NO_SNAPSHOT else it.placesIssue,
                        productionIssue = if (it.production == null) HomeReadIssue.NO_SNAPSHOT else it.productionIssue,
                        transferIssue = if (transfer != null && it.transfer == null) HomeReadIssue.NO_SNAPSHOT else it.transferIssue,
                        therapyIssue = if (therapy != null && it.therapy == null) HomeReadIssue.NO_SNAPSHOT else it.therapyIssue) }
                    refreshSavedWork()
                } else loadHome()
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                preparationRetryable = false
                update(lease) { it.copy(preparationBlocking = false, preparationFailed = true) }
                loadHome()
            }
        }
    }

    fun retryOfflineInBackground() {
        if (state.value.preparationFailed && preparationRetryable && System.currentTimeMillis() - lastPreparationAttempt >= 60_000)
            prepareOffline(force = true, onlyRetryable = true)
    }

    fun refreshSavedWork() {
        val lease = state.value.lease ?: return
        viewModelScope.launch {
            try { val saved = readSavedWork(lease); update(lease) { it.copy(savedWork = saved) } }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { /* Preserve the last known status instead of showing a false zero. */ }
        }
    }

    private suspend fun readSavedWork(lease: ScopeLease): HomeSavedWork {
        val records = withContext(Dispatchers.IO) {
            gate.check(lease)
            queue.list(lease.scope).filterNot { it.input is com.sentri.nativeapp.farrowing.FarrowingSowNoteInput }
        }
        return HomeSavedWork(
            records.count { it.record.status == CommandStatus.QUEUED },
            records.count { it.record.status == CommandStatus.IN_FLIGHT },
            records.count { it.record.status in setOf(CommandStatus.UNCERTAIN, CommandStatus.FAILED, CommandStatus.CONFLICTED) },
            records.count { it.record.status == CommandStatus.QUEUED && (it.input is com.sentri.nativeapp.farrowing.FarrowingVisitInput ||
                it.input is com.sentri.nativeapp.farrowing.FarrowingMortalityInput ||
                it.input is com.sentri.nativeapp.farrowing.FarrowingSowDeathInput ||
                it.input is com.sentri.nativeapp.farrowing.FarrowingFinishInput ||
                it.input is com.sentri.nativeapp.farrowing.FarrowingPigletDisposition ||
                it.input is com.sentri.nativeapp.farrowing.FarrowingPigletIdentityInput ||
                it.input is com.sentri.nativeapp.farrowing.FarrowingSowDispositionInput) },
        )
    }

    private fun update(lease: ScopeLease, transform: (HomeLiveState) -> HomeLiveState) {
        if (mutableState.value.lease != lease) return
        gate.check(lease)
        mutableState.update { current -> if (current.lease == lease) transform(current) else current }
    }

    private fun issue(error: Exception): HomeReadIssue = when (error) {
        is ApiFailure.Network, is AuthUnavailable -> HomeReadIssue.NETWORK
        is ApiFailure.Authentication -> HomeReadIssue.AUTHENTICATION
        is ApiFailure.Business -> HomeReadIssue.PERMISSION
        is CacheMiss -> HomeReadIssue.NO_SNAPSHOT
        is CacheInvalid, is ApiFailure.Protocol -> HomeReadIssue.INVALID_DATA
        else -> HomeReadIssue.INVALID_DATA
    }
}
