package com.sentri.heatcheck.data

import com.sentri.heatcheck.model.Change
import com.sentri.heatcheck.model.RoomState
import com.sentri.heatcheck.model.changes
import java.time.Instant
import kotlinx.coroutines.flow.Flow

/**
 * What the heat check needs from the backend. Waiting for the real one: write a class that calls your API and
 * turns its answers into these types. Throw when a call fails, for example without a connection.
 */
interface HeatCheckApi {
    /** Every room of this heat check, as it stands now. At least one. */
    suspend fun rooms(task: String): List<RoomState>

    /** Save these, in this order. The same record may come twice, after a lost connection: save it once. */
    suspend fun save(task: String, records: List<Record>)

    /** What other workers record while this one works. */
    fun changes(task: String): Flow<List<Change>>
}

/** One [change], with what the backend needs to know about it. */
data class Record(val id: String, val at: Instant, val worker: String, val change: Change)
