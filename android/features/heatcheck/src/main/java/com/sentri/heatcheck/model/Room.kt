package com.sentri.heatcheck.model

/** No = checked, not in heat: what Next records. */
enum class Answer { InHeat, Signs, No }

/** [about] is what to show under her tag, the most telling first: Gilt, 2nd heat, 210d. */
data class Sow(val id: String, val earTag: String, val about: List<String>, val inCheck: Boolean) {
    /** What the worker reads off her ear. */
    val tag get() = shortTag(earTag)
    val status = about.joinToString(" · ")
    /** For a narrow card: only the first and the last. */
    val short = if (about.size > 2) "${about.first()} ${about.last()}" else about.joinToString(" ")
}

fun shortTag(earTag: String) = earTag.takeLast(4)

/** Pigs without an ear tag, counted as a group. */
data class NoTag(val count: Int, val status: String, val toCheck: Boolean)

/** Where a sow can be: a stall in a row (C5), a stall inside a pen (B1, 4), or loose in a pen (B1). */
data class Spot(val room: String, val place: String, val stall: Int? = null) {
    val pen get() = copy(stall = null)
}

/** A stall, or a pen with [north] and [south] stalls inside, numbered from the gate. */
data class Place(
    val code: String,
    val lane: String,
    val isStall: Boolean,
    val north: Int = 0,
    val south: Int = 0,
    val noTag: List<NoTag> = emptyList(),
) {
    /** C7 reads C07, so codes line up. */
    val label = code.take(1) + code.drop(1).padStart(2, '0')
    val stalls get() = north + south
}

/**
 * Near = below the first stalls, Far = beyond the last ones, Side = in the right-hand wall, [at] of the way
 * up.
 */
enum class Edge { Near, Far, Side }
data class Door(val name: String, val edge: Edge, val at: Float, val to: String?)

/** What stands on both sides of you as you walk, from the end you came in by. */
data class Strip(val left: List<Spot>, val right: List<Spot>) {
    fun side(spot: Spot) = if (spot in left) left else right
    fun across(spot: Spot) = if (spot in left) right else left
    val all get() = left + right
    /** Where you come in. */
    val first get() = left.firstOrNull() ?: right.first()
}

class Room(
    val id: String,
    val name: String,
    val target: Int,
    val lanes: List<String>,
    val places: List<Place>,
    val doors: List<Door>,
) {
    private val byCode = places.associateBy { it.code }
    fun place(code: String) = byCode.getValue(code)
    fun spot(place: Place, stall: Int? = null) = Spot(id, place.code, stall)
    fun row(lane: String) = places.filter { it.lane == lane }
    /** Two rows share an aisle: A and B, then C and D. */
    fun aisle(place: Place) = lanes.indexOf(place.lane) / 2
    val aisles = (lanes.size + 1) / 2
    /** A room that is one pen opens on its sows. */
    val onlyPen = places.singleOrNull()?.takeIf { !it.isStall }
    /** A corridor of big pens has no rows of stalls: the map stays, and you work inside a pen. */
    val corridor = onlyPen == null && places.none { it.isStall }
    fun leftOfAisle(place: Place) = lanes.indexOf(place.lane) % 2 == 0

    private val aisleStrips = List(aisles) { i ->
        Strip(
            row(lanes[2 * i]).map { spot(it) },
            lanes.getOrNull(2 * i + 1)?.let { l -> row(l).map { spot(it) } }.orEmpty(),
        )
    }

    private val penStrips = places.filter { !it.isStall }.associate { p ->
        val n = List(p.north) { spot(p, it + 1) }
        val s = List(p.south) { spot(p, p.north + it + 1) }
        // walking in to the left, the far wall is on your right
        p.code to if (p == onlyPen || !leftOfAisle(p)) Strip(n, s) else Strip(s, n)
    }

    fun aisleStrip(i: Int) = aisleStrips[i]
    fun strip(spot: Spot) =
        if (spot.stall != null) penStrips.getValue(spot.place) else aisleStrips[aisle(place(spot.place))]
    fun penStrip(place: Place) = penStrips.getValue(place.code)
}

/**
 * One room as it stands now. Sows missing from [where] are not found; those in [gone], by ear tag, have left
 * the farm.
 */
data class RoomState(
    val room: Room,
    val sows: List<Sow>,
    val where: Map<String, Spot>,
    val answers: Map<String, Answer> = emptyMap(),
    val counted: Map<Spot, Map<Answer, Int>> = emptyMap(),
    val gone: Map<String, String> = emptyMap(),
)
