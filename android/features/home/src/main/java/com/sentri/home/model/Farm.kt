package com.sentri.home.model

/** A rectangle on the farm's drawing, in the farm's own units (one unit = one dp at scale 1). */
data class Box(val x: Float, val y: Float, val w: Float, val h: Float) {
    val right get() = x + w
    val bottom get() = y + h
    val cx get() = x + w / 2
    val cy get() = y + h / 2
    fun contains(px: Float, py: Float) = px in x..right && py in y..bottom
    fun union(o: Box): Box {
        val l = minOf(x, o.x)
        val t = minOf(y, o.y)
        return Box(l, t, maxOf(right, o.right) - l, maxOf(bottom, o.bottom) - t)
    }
}

/** What a room is for: it decides the room's colour on the map. */
enum class Kind { Farrowing, Service, Gestation, Nursery, Finisher, Quarantine }

/** The colour of a job's tile. */
enum class Area { Production, Health, Routine }

/** A job's icon. */
enum class Mark { Check, Wean, Treat, Water, Heat, Wash, Arrive, Health, Feed }

data class Person(val initials: String)

/** A room. [mine] = one of the rooms in your steps today; [worker] = someone else who works it. */
data class Room(
    val id: String,
    val name: String,
    val code: String,
    val kind: Kind,
    val building: String,
    val box: Box,
    val about: String,
    val mine: Boolean = false,
    val worker: Person? = null,
)

/** A building as the farm drew it. [groups] are its kinds of room, in the order its list shows them. */
data class Building(val name: String, val box: Box, val groups: List<String>)

/** Something drawn round the buildings so the farm doesn't float in empty space. Never roads or tanks. */
sealed interface Decor {
    data class Field(val box: Box, val across: Boolean) : Decor
    data class Tree(val x: Float, val y: Float, val r: Float) : Decor
}

data class Farm(val buildings: List<Building>, val rooms: List<Room>, val decor: List<Decor>) {
    private val byId = rooms.associateBy { it.id }
    fun room(id: String) = byId.getValue(id)
    fun roomsIn(building: String) = rooms.filter { it.building == building }
    /** The building at a point, or the nearest one. */
    fun buildingAt(x: Float, y: Float) = buildings.minBy { b ->
        val dx = maxOf(b.box.x - x, 0f, x - b.box.right)
        val dy = maxOf(b.box.y - y, 0f, y - b.box.bottom)
        dx * dx + dy * dy
    }
    /** The smallest side of any room: the zoom never makes it smaller than a fingertip. */
    val smallestSide get() = rooms.minOf { minOf(it.box.w, it.box.h) }
}

data class Job(val mark: Mark, val area: Area, val name: String, val detail: String)

/** A step is grouped by task (one job through several rooms) or by room (several jobs in one room). */
enum class Grouping { ByTask, ByRoom }

/**
 * One step of the day. By task: [rooms] in walking order, one job ([jobs] has one). By room: one room, its
 * [jobs] in order. A room never appears twice inside one step; it can appear in several steps.
 */
data class Step(
    val id: Int,
    val grouping: Grouping,
    val title: String,
    val mark: Mark,
    val area: Area,
    val detail: String,
    val rooms: List<String>,
    val jobs: List<Job>,
) {
    init {
        require(rooms.distinct().size == rooms.size) { "a step visits each room once" }
        require(grouping == Grouping.ByTask || rooms.size == 1) { "a step by room has one room" }
    }
    /** How many things there are to finish: rooms by task, jobs by room. */
    val parts get() = if (grouping == Grouping.ByTask) rooms.size else jobs.size
}
