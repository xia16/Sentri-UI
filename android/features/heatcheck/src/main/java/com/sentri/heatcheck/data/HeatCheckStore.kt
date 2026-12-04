package com.sentri.heatcheck.data

import com.sentri.heatcheck.model.RoomState

/**
 * What stays on the phone, so a worker can go on without a connection. Waiting for the real one: write a class
 * that keeps this in the app's database.
 */
interface HeatCheckStore {
    /** The rooms as last kept. Null = never loaded on this phone. */
    suspend fun rooms(task: String): List<RoomState>?

    /** Replaces the rooms, and forgets the sent records: the rooms have them now. Both or neither. */
    suspend fun keep(task: String, rooms: List<RoomState>)

    suspend fun add(task: String, records: List<Record>)

    /** Every record since the rooms were kept, sent or not, oldest first. */
    suspend fun records(task: String): List<Record>

    /** The ones still to send, oldest first. */
    suspend fun unsent(task: String): List<Record>

    suspend fun markSent(task: String, ids: List<String>)
}
