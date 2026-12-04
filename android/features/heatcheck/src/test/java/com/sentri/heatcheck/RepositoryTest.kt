package com.sentri.heatcheck

import com.sentri.heatcheck.data.HeatCheckApi
import com.sentri.heatcheck.data.HeatCheckRepository
import com.sentri.heatcheck.data.HeatCheckStore
import com.sentri.heatcheck.data.Record
import com.sentri.heatcheck.model.Answer
import com.sentri.heatcheck.model.Change
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Place
import com.sentri.heatcheck.model.Room
import com.sentri.heatcheck.model.RoomState
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.model.Spot
import com.sentri.heatcheck.model.changes
import com.sentri.heatcheck.model.with
import java.io.IOException
import java.time.Instant
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.onSubscription
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class RepositoryTest {
    private val heat = Change.Answered("a", Answer.InHeat)
    private val backend = Backend()
    private val phone = Phone()
    private fun repository() = HeatCheckRepository("task", backend, phone, { "worker" }, { Instant.EPOCH })

    @Test fun `what is recorded reaches the backend once, with its time and worker`() = runBlocking {
        val r = repository()
        r.load()
        r.save(listOf(heat))
        r.sync()
        assertEquals(listOf(heat), backend.saved.map(Record::change))
        assertEquals("worker", backend.saved.single().worker)
        assertEquals(0, r.unsent.value)
    }

    @Test fun `without a connection nothing is lost, and it goes out in order later`() = runBlocking {
        repository().load()
        backend.online = false
        val r = repository()
        r.save(listOf(heat))
        r.save(listOf(Change.Answered("a", null)))
        r.save(listOf(Change.Answered("a", Answer.Signs)))
        assertEquals(3, r.unsent.value)
        assertFalse(r.sync())
        // closed and opened again, still without a connection
        assertEquals(Answer.Signs, repository().load().answers["a"])
        backend.online = true
        assertTrue(repository().sync())
        val sent = backend.saved.map { (it.change as Change.Answered).answer }
        assertEquals(listOf(Answer.InHeat, null, Answer.Signs), sent)
    }

    @Test fun `sent and then offline, it still shows`() = runBlocking {
        val r = repository()
        r.load()
        r.save(listOf(heat))
        backend.online = false
        assertEquals(Answer.InHeat, repository().load().answers["a"])
    }

    @Test fun `never loaded and no connection is an error`() {
        backend.online = false
        assertThrows(IOException::class.java) { runBlocking { repository().load() } }
    }

    @Test fun `another worker's record does not undo one that still has to be sent`() = runBlocking {
        val r = repository()
        val check = r.load()
        backend.online = false
        r.save(listOf(heat))
        val incoming = r.incoming.first()
        assertEquals(Answer.InHeat, check.with(incoming).answers["a"])
        assertEquals(Answer.No, check.with(incoming).answers["b"])
    }
}

private class Backend : HeatCheckApi {
    var online = true
    val saved = mutableListOf<Record>()
    private val theirs = MutableSharedFlow<List<Change>>()
    private val stalls = listOf("A1", "A2").map { Place(it, "A", isStall = true) }
    private val room = Room("r", "Gestation", 1, listOf("A"), stalls, emptyList())

    private fun connect() { if (!online) throw IOException("no connection") }
    override suspend fun rooms(task: String): List<RoomState> {
        connect()
        val sows = listOf("a", "b").map { Sow(it, "00000$it", listOf("Weaned", "5d"), true) }
        val start = RoomState(room, sows, mapOf("a" to Spot("r", "A1"), "b" to Spot("r", "A2")))
        return listOf(start.copy(answers = HeatCheck.start(listOf(start)).with(saved.map(Record::change)).answers))
    }
    override suspend fun save(task: String, records: List<Record>) {
        connect()
        saved += records
    }
    override fun changes(task: String) = theirs.onSubscription {
        emit(listOf(Change.Answered("a", Answer.No), Change.Answered("b", Answer.No)))
    }
}

private class Phone : HeatCheckStore {
    private var rooms: List<RoomState>? = null
    private val records = mutableListOf<Record>()
    private val sent = mutableSetOf<String>()
    override suspend fun rooms(task: String) = rooms
    override suspend fun keep(task: String, rooms: List<RoomState>) {
        this.rooms = rooms
        records.removeAll { it.id in sent }
    }
    override suspend fun add(task: String, records: List<Record>) { this.records += records }
    override suspend fun records(task: String) = records.toList()
    override suspend fun unsent(task: String) = records.filter { it.id !in sent }
    override suspend fun markSent(task: String, ids: List<String>) { sent += ids }
}
