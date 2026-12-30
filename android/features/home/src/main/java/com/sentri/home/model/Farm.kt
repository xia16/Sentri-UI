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

/** What a room is for: it decides the room's colour on the map and the colour of its building's rail in the plan. */
enum class Kind { Farrowing, Service, Gestation, Nursery, Finisher, Quarantine }

/** The colour of a job's tile. */
enum class Area { Production, Health, Routine }

/** An icon. Jobs and the daily check-in's categories each have one. */
enum class Mark {
    Check, Wean, Treat, Water, Heat, Wash, Arrive, Health, Feed, Foster, Farrow, Piglets, Tool, Eye, Note
}

/** Someone working on the farm today, shown by their initials. */
data class Person(val initials: String)

/**
 * A room. [mine] = one of the rooms in your plan today. [people] = everyone else working in it today; one of your
 * own rooms can have someone with you. [about] = the batch line the farm keeps: "B43 · Lactating · 15d", or "Empty".
 */
data class Room(
    val code: String,
    val name: String,
    val kind: Kind,
    val building: String,
    val box: Box,
    val about: String,
    val mine: Boolean = false,
    val people: List<Person> = emptyList(),
) {
    val empty get() = about == EMPTY

    companion object {
        const val EMPTY = "Empty"
    }
}

/** A building as the farm drew it. */
data class Building(val name: String, val box: Box) {
    /**
     * The short form the farm view uses when the name doesn't fit: initials and any number
     * ("Farrowing building 2" = "FB2").
     */
    val short get() =
        name.split(Regex("\\s+")).joinToString("") { w -> if (w.any(Char::isDigit)) w else w.first().uppercase() }
}

/** Something drawn round the buildings so the farm doesn't float in empty space. Never roads or tanks. */
sealed interface Decor {
    data class Field(val box: Box, val across: Boolean) : Decor
    data class Tree(val x: Float, val y: Float, val r: Float) : Decor
}

data class Farm(val name: String, val buildings: List<Building>, val rooms: List<Room>, val decor: List<Decor>) {
    private val byCode = rooms.associateBy { it.code }
    fun room(code: String) = byCode.getValue(code)
    fun roomsIn(building: String) = rooms.filter { it.building == building }
    fun kindOf(building: String) = rooms.first { it.building == building }.kind
    /** Everything built, as one box: what the farm view fits on screen. */
    val all get() = buildings.map { it.box }.reduce(Box::union)
    /** The building at a farm point, or the nearest one. */
    fun buildingAt(x: Float, y: Float) = buildings.minBy { b ->
        val dx = maxOf(b.box.x - x, 0f, x - b.box.right)
        val dy = maxOf(b.box.y - y, 0f, y - b.box.bottom)
        dx * dx + dy * dy
    }
    fun roomAt(x: Float, y: Float) = rooms.firstOrNull { it.box.contains(x, y) }
    /** The smallest side of any room: zooming keeps it big enough to tap. */
    val smallestSide get() = rooms.minOf { minOf(it.box.w, it.box.h) }
}
