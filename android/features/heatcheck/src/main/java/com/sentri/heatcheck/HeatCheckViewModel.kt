package com.sentri.heatcheck

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentri.heatcheck.data.HeatCheckRepository
import com.sentri.heatcheck.model.Change
import com.sentri.heatcheck.model.Event
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.changes
import com.sentri.heatcheck.model.on
import com.sentri.heatcheck.model.with
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** Holds the state of one heat check, and hands everything the worker does to the [repository]. */
class HeatCheckViewModel(
    private val repository: HeatCheckRepository,
    /** The room to open on. Null = the first. */
    private val room: String? = null,
) : ViewModel() {
    /** Null until the rooms are read. */
    var state by mutableStateOf<HeatCheck?>(null)
        private set

    /** The rooms could not be read: not from the backend, and not from the phone. */
    var failed by mutableStateOf(false)
        private set

    init { load() }

    fun load() {
        failed = false
        viewModelScope.launch {
            try {
                state = repository.load(room)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                failed = true
                return@launch
            }
            repository.incoming.collect { state = state?.with(it) }
        }
    }

    fun on(event: Event) {
        val before = state ?: return
        val after = before.on(event)
        state = after
        save(changes(before, after))
    }

    /** The check is over, for every room. */
    fun finish() = save(listOf(Change.Finished))

    private fun save(changes: List<Change>) {
        if (changes.isNotEmpty()) viewModelScope.launch { repository.save(changes) }
    }
}
