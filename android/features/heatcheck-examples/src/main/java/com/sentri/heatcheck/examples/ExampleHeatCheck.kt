package com.sentri.heatcheck.examples

import android.content.res.AssetManager
import com.sentri.heatcheck.data.HeatCheckApi
import com.sentri.heatcheck.data.HeatCheckStore
import com.sentri.heatcheck.data.Record
import com.sentri.heatcheck.model.Answer
import com.sentri.heatcheck.model.Change
import com.sentri.heatcheck.model.Door
import com.sentri.heatcheck.model.Edge
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.NoTag
import com.sentri.heatcheck.model.Place
import com.sentri.heatcheck.model.Room
import com.sentri.heatcheck.model.RoomState
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.model.Spot
import com.sentri.heatcheck.model.changes
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow
import org.json.JSONArray
import org.json.JSONObject

// Stand-ins for the backend and the database, with made-up rooms. The tests use the rooms too.

/** Five made-up rooms. Nothing is sent anywhere. */
class ExampleHeatCheckApi(private val assets: AssetManager) : HeatCheckApi {
    /** Opens with only this many sows left to check in each room. -1 = all of them. */
    var left = -1

    override suspend fun rooms(task: String) = (2..6)
        .map { exampleRoom("gestation$it", assets.open("gestation$it.json").bufferedReader().readText()) }
        .map { if (left < 0) it else it.checkedBut(left) }

    override suspend fun save(task: String, records: List<Record>) = Unit
    override fun changes(task: String): Flow<List<Change>> = emptyFlow()
}

/** Keeps everything until the app closes. */
class MemoryHeatCheckStore : HeatCheckStore {
    private var rooms: List<RoomState>? = null
    private val records = mutableListOf<Record>()
    private val sent = mutableSetOf<String>()

    override suspend fun rooms(task: String) = rooms
    override suspend fun keep(task: String, rooms: List<RoomState>) {
        // the example backend forgets what it is sent, so the records stay
        this.rooms = rooms
    }
    override suspend fun add(task: String, records: List<Record>) { this.records += records }
    override suspend fun records(task: String) = records.toList()
    override suspend fun unsent(task: String) = records.filter { it.id !in sent }
    override suspend fun markSent(task: String, ids: List<String>) { sent += ids }
}

fun exampleRoom(id: String, text: String): RoomState {
    val o = JSONObject(text)
    fun JSONArray?.objects() = if (this == null) emptyList() else List(length(), ::getJSONObject)
    fun JSONObject.text(key: String) = if (isNull(key)) null else getString(key)
    fun sow(tag: String) = "sow-$tag"
    val lanes = o.getJSONArray("lanes").let { a -> List(a.length(), a::getString) }
    val places = o.getJSONArray("pens").objects()
        .sortedWith(compareBy({ lanes.indexOf(it.getString("lane")) }, { it.getInt("index") }))
        .map { p ->
            val code = p.getString("code")
            val stalls = o.getJSONObject("penStalls").optJSONObject(code)
            Place(
                code,
                p.getString("lane"),
                isStall = p.getString("type") == "stall",
                north = stalls?.getInt("north") ?: 0,
                south = stalls?.getInt("south") ?: 0,
                noTag = o.getJSONObject("noId").optJSONArray(code).objects().map {
                    NoTag(it.getInt("count"), it.getString("status"), it.getBoolean("toCheck"))
                },
            )
        }
    val doors = o.optJSONArray("doors").objects().map {
        Door(
            it.getString("name"),
            Edge.valueOf(it.getString("edge")),
            it.optDouble("at", .5).toFloat(),
            it.text("to"),
        )
    }
    val pigs = o.getJSONArray("pigs").objects()
    return RoomState(
        Room(id, o.getString("room"), o.getInt("target"), lanes, places, doors),
        pigs.map {
            val tag = it.getString("id")
            Sow(sow(tag), tag, it.getString("status").split(" · "), it.getBoolean("inHeatCheck"))
        },
        where = pigs.associate {
            val stall = if (it.isNull("stall")) null else it.getInt("stall")
            sow(it.getString("id")) to Spot(id, it.getString("pen"), stall)
        },
        answers = pigs.mapNotNull {
            when (it.text("answer")) {
                "In heat" -> Answer.InHeat
                "Signs" -> Answer.Signs
                else -> null
            }?.let { a -> sow(it.getString("id")) to a }
        }.toMap(),
        gone = o.optJSONArray("gone").objects().associate { it.getString("id") to it.getString("how") },
    )
}

private fun RoomState.checkedBut(left: Int): RoomState {
    val check = HeatCheck.start(listOf(this))
    val done = check.sows.values.filter { check.isDue(it) && it.id in where }.sortedBy { it.earTag }.drop(left)
    val groups = room.places.filter { it.noTag.isNotEmpty() }.map { room.spot(it) }
    return copy(
        answers = answers + done.associate { it.id to Answer.No },
        counted = groups.associateWith { emptyMap() },
    )
}
