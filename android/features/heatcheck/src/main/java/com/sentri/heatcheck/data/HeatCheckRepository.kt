package com.sentri.heatcheck.data

import com.sentri.heatcheck.model.Change
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.with
import java.time.Instant
import java.util.UUID
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.retry
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

/** Loads and saves one heat check. Every record goes to the phone first, then to the backend. */
class HeatCheckRepository(
    private val task: String,
    private val api: HeatCheckApi,
    private val store: HeatCheckStore,
    /** Who is signed in, asked at every record. */
    private val worker: () -> String,
    private val now: () -> Instant = Instant::now,
) {
    private val storing = Mutex()
    private val sending = Mutex()
    private val waiting = MutableStateFlow(0)

    /** How many records are only on this phone. */
    val unsent: StateFlow<Int> = waiting.asStateFlow()

    /** What other workers record. This phone's own unsent records stay on top. */
    val incoming: Flow<List<Change>> = api.changes(task)
        .map { theirs -> theirs + left().map(Record::change) }
        .retry {
            delay(RETRY_MS)
            true
        }

    /** The latest from the backend, or from the phone when there is no connection. Opens on [room]. */
    suspend fun load(room: String? = null): HeatCheck {
        sync()
        val rooms = attempt { api.rooms(task).also { store.keep(task, it) } }
            .getOrElse { store.rooms(task) ?: throw it }
        return HeatCheck.start(rooms, room).with(store.records(task).map(Record::change))
    }

    suspend fun save(changes: List<Change>) {
        val records = changes.map { Record(UUID.randomUUID().toString(), now(), worker(), it) }
        // what the worker did is kept even if they leave this very moment
        withContext(NonCancellable) {
            storing.withLock { store.add(task, records) }
            left()
        }
        sync()
    }

    /** Sends what is still on the phone. Call it when the connection is back. False = some is left. */
    suspend fun sync(): Boolean = sending.withLock {
        var records = left()
        while (records.isNotEmpty() && attempt { api.save(task, records) }.isSuccess) {
            storing.withLock { store.markSent(task, records.map { it.id }) }
            records = left()
        }
        records.isEmpty()
    }

    private suspend fun left() = storing.withLock { store.unsent(task) }.also { waiting.value = it.size }

    private suspend fun <T> attempt(call: suspend () -> T): Result<T> = try {
        Result.success(call())
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        Result.failure(e)
    }

    private companion object { const val RETRY_MS = 5_000L }
}
