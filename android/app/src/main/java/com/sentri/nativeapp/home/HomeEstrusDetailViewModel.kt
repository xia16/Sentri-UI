package com.sentri.nativeapp.home

import com.sentri.nativeapp.pigs.cacheFirstRead
import com.sentri.nativeapp.pigs.CacheMiss
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentri.nativeapp.network.RequestContextChanged
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.pigs.ScopeGate
import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.production.EstrusTask
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.async
import com.sentri.nativeapp.production.TaskMetadata
import com.sentri.nativeapp.inspection.*

data class HomeEstrusDetailState(val lease: ScopeLease? = null, val taskId: String? = null,
    val result: CachedResult<EstrusTask?>? = null, val loading: Boolean = false,
    val failed: Boolean = false)

/** Cached task room and the same durable observation/confirmation chain used by inspection. */
class HomeEstrusDetailViewModel(private val read: suspend (ScopeLease, String) -> CachedResult<EstrusTask?>,
    private val gate: ScopeGate, private val readCached: (suspend (ScopeLease, String) -> CachedResult<EstrusTask?>)? = null,
    private val workflow: HeatTaskWorkflow? = null, private val onQueueChanged: () -> Unit = {},
    private val completion: HeatTaskCompletion? = null, private val onProductionChanged: () -> Unit = {},
    private val penRoster: (suspend (ScopeLease, String, Boolean) -> CachedResult<HomeUnitPenRoster>)? = null) : ViewModel() {
    internal val canWrite: Boolean get() = workflow != null
    internal val ending = MutableStateFlow(HeatEndUi())
    internal val local = MutableStateFlow<Map<String, HeatLocalRecord>>(emptyMap())
    private val mutable = MutableStateFlow(HomeEstrusDetailState())
    val state = mutable.asStateFlow()
    private var job: Job? = null
    private var endingJob: Job? = null

    fun open(lease: ScopeLease, taskId: String) {
        require(taskId.isNotBlank())
        try { gate.check(lease) } catch (_: RequestContextChanged) { clear(); return }
        job?.cancel()
        if (state.value.lease != lease || state.value.taskId != taskId) {
            endingJob?.cancel(); ending.value = HeatEndUi()
        }
        mutable.value = if (state.value.lease == lease && state.value.taskId == taskId)
            state.value.copy(loading = state.value.result == null, failed = false)
        else HomeEstrusDetailState(lease, taskId, loading = true)
        job = viewModelScope.launch {
            try {
                local.value = workflow?.local(lease, taskId).orEmpty()
                cacheFirstRead({ cached -> if (cached) readCached?.invoke(lease, taskId) ?: throw CacheMiss() else read(lease, taskId) }) { result ->
                gate.check(lease)
                if (mutable.value.lease == lease && mutable.value.taskId == taskId)
                    mutable.value = mutable.value.copy(result = result, loading = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: RequestContextChanged) { clear() }
            catch (_: Exception) {
                if (mutable.value.lease == lease && mutable.value.taskId == taskId)
                    mutable.value = mutable.value.copy(loading = false, failed = true)
            }
        }
    }

    internal suspend fun readPenRoster(unitId: String, cached: Boolean): CachedResult<HomeUnitPenRoster>? =
        penRoster?.invoke(requireNotNull(state.value.lease), unitId, cached)

    fun refresh() {
        val current = mutable.value
        if (current.lease != null && current.taskId != null) open(current.lease, current.taskId)
    }

    fun clear() {
        job?.cancel()
        endingJob?.cancel()
        mutable.value = HomeEstrusDetailState()
        local.value = emptyMap()
        ending.value = HeatEndUi()
    }

    suspend fun loadPig(pigId: String): EstrusQuickState = requireNotNull(workflow).load(requireNotNull(state.value.lease), requireNotNull(state.value.taskId), pigId)
    suspend fun cancelPig(pigId: String, operationId: String) {
        val lease = requireNotNull(state.value.lease)
        val taskId = requireNotNull(state.value.taskId)
        requireNotNull(workflow).cancel(lease, taskId, pigId, operationId)
        if (state.value.lease == lease && state.value.taskId == taskId) local.value = workflow.local(lease, taskId)
        onQueueChanged()
    }
    suspend fun savePig(task: TaskMetadata, pigId: String, draft: EstrusQuickDraft, refreshParent: Boolean = true): EstrusQuickResult = viewModelScope.async {
        val lease = requireNotNull(state.value.lease)
        require(state.value.taskId == task.id)
        val result = requireNotNull(workflow).save(lease, task, pigId, draft)
        if (state.value.lease == lease && state.value.taskId == task.id) {
            local.value = workflow.local(lease, task.id)
            refresh()
        }
        onQueueChanged()
        if (refreshParent && result.status == com.sentri.nativeapp.offline.CommandStatus.SYNCED) onProductionChanged()
        result
    }.await()
    internal fun refreshProductionParent() = onProductionChanged()
    internal fun reviewEnding() {
        val lease = state.value.lease ?: return
        val id = state.value.taskId ?: return
        if (ending.value.busy) return
        endingJob?.cancel()
        ending.value = HeatEndUi(loading = true)
        endingJob = viewModelScope.launch {
            try {
                val review = requireNotNull(completion).review(lease, id)
                if (state.value.lease == lease && state.value.taskId == id) ending.value = HeatEndUi(review = review)
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.taskId == id) ending.value = HeatEndUi(error = true)
            }
        }
    }
    internal fun endTask(review: HeatEndReview) {
        val lease = state.value.lease ?: return
        if (ending.value.busy || !review.ready || review != ending.value.review) return
        ending.value = ending.value.copy(busy = true, error = false)
        viewModelScope.launch {
            try {
                val result = requireNotNull(completion).finish(lease, review)
                if (state.value.lease == lease && state.value.taskId == review.task.id) {
                    ending.value = ending.value.copy(busy = false, result = result)
                    refresh()
                }
                onQueueChanged()
                if (result.status == com.sentri.nativeapp.offline.CommandStatus.SYNCED) onProductionChanged()
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.taskId == review.task.id)
                    ending.value = HeatEndUi(error = true)
                onQueueChanged()
            }
        }
    }

}

internal data class HeatEndUi(val review: HeatEndReview? = null, val loading: Boolean = false,
    val busy: Boolean = false, val error: Boolean = false, val result: HeatEndResult? = null)
