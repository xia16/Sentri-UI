package com.sentri.heatcheck.model

import java.util.IdentityHashMap

/** Where the worker is, and every place passed since they started. */
data class Walk(val spot: Spot, val seen: Set<Spot> = setOf(spot))

/** What the button on the right does next. */
sealed interface Ahead {
    data class To(val spot: Spot, val turns: Boolean) : Ahead
    /** The pen's stalls are walked; its loose sows are left. */
    data class Loose(val count: Int) : Ahead
    /** Out of the pen, back to the aisle. */
    data object Out : Ahead
    data class NextAisle(val index: Int) : Ahead
    data object Done : Ahead
}

/**
 * A sow was looked up whose record has her somewhere else: go to her, or put her where you are. One not found
 * has no [listed] place, only where she was [seen] last.
 */
data class Ask(val sow: String, val listed: Spot?, val seen: Spot? = null) { val spot get() = listed ?: seen }

/** A line that fades. */
sealed interface Note {
    data class IsIn(val sow: String, val spot: Spot) : Note
    /** [lost] is the sow who was on record there. */
    data class Moved(val sow: String, val spot: Spot, val lost: String?) : Note
    data class NotFound(val sow: String) : Note
    /** Loose sows passed at once. */
    data class Checked(val count: Int) : Note
    data class NoPlace(val sow: String) : Note
    data class Gone(val tag: String, val how: String) : Note
    data class Unknown(val tag: String) : Note
}

/** One key among a pen's loose sows. */
sealed interface Tile {
    data class One(val sow: Sow) : Tile
    data class Group(val pigs: NoTag) : Tile
    data object Add : Tile
}

/** What to put back, sow by sow, so answers given since are kept. */
data class Undo(
    val where: Map<String, Spot?> = emptyMap(),
    val answers: Map<String, Answer?> = emptyMap(),
    val counted: Map<Spot, Map<Answer, Int>?> = emptyMap(),
)

data class HeatCheck(
    val rooms: Map<String, Room>,
    val sows: Map<String, Sow>,
    /** Sows that left the farm, by ear tag: sold, dead. */
    val gone: Map<String, String>,
    val roomId: String,
    /** Where each sow is. One missing here is not found. */
    val where: Map<String, Spot>,
    val lastSeen: Map<String, Spot> = emptyMap(),
    val answers: Map<String, Answer>,
    /** Pens whose loose pigs were counted or passed as a group. */
    val counted: Map<Spot, Map<Answer, Int>> = emptyMap(),
    /** True when the room's far end is at the bottom of the screen; the same inside a pen. */
    val turned: Boolean = false,
    val penTurned: Boolean = false,
    val aisleAt: Walk? = null,
    val pen: String? = null,
    val penAt: Walk? = null,
    /**
     * An open pen shows its stalls, or its loose sows: [picked] ones are ticked, or ([counting]) [tally]
     * counts them. [fill] is the pen waiting for an ear tag.
     */
    val loose: Boolean = false,
    val picked: Set<String> = emptySet(),
    val counting: Boolean = false,
    val tally: Map<Answer, Int> = emptyMap(),
    val fill: Spot? = null,
    val ask: Ask? = null,
    val note: Note? = null,
    val undo: Undo? = null,
) {
    val room get() = rooms.getValue(roomId)
    val penOpen: Place? get() = pen?.let(room::place) ?: room.onlyPen
    val walk: Walk? get() = if (penOpen != null) penAt else aisleAt
    val at: Spot? get() = walk?.spot
    /** Nothing is picked: the task card shows. */
    val home get() = pen == null && penAt == null && aisleAt == null && !loose && ask == null
    /** Where a scanned sow would be put. */
    val here: Spot? get() = fill ?: if (loose) room.spot(penOpen!!) else at
    /** Everything on a pen's floor: its loose sows, the groups without an ear tag, and room for one more. */
    fun tiles(place: Place): List<Tile> = at(room.spot(place)).sortedBy { !it.inCheck }.map {
        Tile.One(it)
    } +
        place.noTag.map { Tile.Group(it) } +
        Tile.Add
    /** Anyone among a pen's loose sows is in the check; the same for its stalls. */
    fun checksLoose(place: Place) = at(room.spot(place)).any { it.inCheck } || place.noTag.any { it.toCheck }
    fun checksStalls(place: Place) = room.penStrip(place).all.any { l -> at(l).any { it.inCheck } }
    /** Left to check in a pen's stalls. */
    fun dueStalls(place: Place) = due(room, place) - due(room.spot(place))
    /** Working in a pen that lies as it does on the map: you walk up and down the screen everywhere else. */
    val sideways get() = penOpen != null && penOpen != room.onlyPen

    private val inSpot by lazy {
        where.entries.groupBy({ it.value }, { sows.getValue(it.key) }).mapValues { (_, l) ->
            l.sortedBy { it.earTag }
        }
    }

    fun at(spot: Spot): List<Sow> = inSpot[spot].orEmpty()
    /** The sow in a stall. */
    fun sow(spot: Spot): Sow? =
        if (rooms.getValue(spot.room).place(spot.place).isStall || spot.stall != null) at(spot).firstOrNull()
        else null
    val sow: Sow? get() = if (loose) null else at?.let(::sow)
    val notFound get() = (sows.keys - where.keys).sortedBy { sows.getValue(it).earTag }

    fun isDue(sow: Sow) = sow.inCheck && sow.id !in answers
    private fun noTag(place: Place) = place.noTag.sumOf { if (it.toCheck) it.count else 0 }
    /** Left to check at one spot: the sow in a stall, or the loose ones of a pen. */
    fun due(spot: Spot): Int = at(spot).count(::isDue) +
        if (spot.stall == null && spot !in counted) noTag(rooms.getValue(spot.room).place(spot.place)) else 0
    /** Left to check in a place, its stalls included. Every number on the map is this one. */
    fun due(room: Room, place: Place): Int =
        dues.getOrPut(place) { due(room.spot(place)) + (1..place.stalls).sumOf { due(room.spot(place, it)) } }
    private val dues = IdentityHashMap<Place, Int>()
    // worked out once, drawn many times
    private val checked = IdentityHashMap<Place, Boolean>()
    /** Whether anyone in this pen is in the check. */
    fun checks(place: Place) = checked.getOrPut(place) {
        (listOf(room.spot(place)) + (1..place.stalls).map { room.spot(place, it) }).any { l ->
            at(l).any { it.inCheck }
        }
    }

    private fun named(room: Room, place: Place, answer: Answer) =
        at(room.spot(place)).count { answers[it.id] == answer }
    /** Sows already named with this answer: a count never goes below them. */
    fun named(answer: Answer) = named(room, penOpen!!, answer)
    fun tallied(answer: Answer) = maxOf(tally[answer] ?: 0, named(answer))
    /** The ticked sows this check asks about. */
    val asked get() = picked.filter { sows.getValue(it).inCheck }.toSet()
    fun due(room: Room): Int = room.places.sumOf { due(room, it) }
    fun due(lane: String): Int = room.row(lane).sumOf { due(room, it) }
    fun pigs(place: Place): Int = at(room.spot(place)).size +
        (1..place.stalls).sumOf { at(room.spot(place, it)).size } +
        place.noTag.sumOf { it.count }
    fun count(room: Room, answer: Answer): Int = room.places.sumOf { p ->
        maxOf(named(room, p, answer), counted[room.spot(p)]?.get(answer) ?: 0) + (1..p.stalls).sumOf { n ->
            at(room.spot(p, n)).count { answers[it.id] == answer }
        }
    }

    val inHeat get() = count(room, Answer.InHeat)
    val left get() = due(room)
    /** The next room with sows left to check, going round. */
    val nextRoom: String? get() = rooms.keys.toList().let { r ->
        val i = r.indexOf(roomId)
        (r.drop(i + 1) + r.take(i)).firstOrNull { due(rooms.getValue(it)) > 0 }
    }

    /** Which way round a room lies for someone coming from this one. */
    fun turnedIn(room: String) =
        if (room == roomId) turned
        else way(room).let { w ->
            w.last().doors.any { it.to == w[w.size - 2].id && it.edge == Edge.Far }
        }

    /** The rooms you walk through to get there, this one first. */
    fun way(to: String): List<Room> {
        val ways = ArrayDeque(listOf(listOf(roomId)))
        val seen = hashSetOf(roomId)
        while (ways.isNotEmpty()) {
            val w = ways.removeFirst()
            if (w.last() == to) return w.map(rooms::getValue)
            rooms.getValue(w.last()).doors.mapNotNull { it.to }.filter { it in rooms && seen.add(it) }
                .forEach { ways += w + it }
        }
        return listOf(room, rooms.getValue(to))
    }

    // ---- walking
    private val face get() = if (penOpen != null) penTurned else turned
    private fun step(from: Spot, d: Int): Ahead.To? {
        val strip = room.strip(from)
        val row = strip.side(from)
        val i = row.indexOf(from) + d * (if (face) -1 else 1)
        if (i in row.indices) return Ahead.To(row[i], false)
        // the row's end: across the aisle and back the other way
        val over = strip.across(from).ifEmpty { return null }
        return Ahead.To(if (i < 0) over.first() else over.last(), true)
    }

    val ahead: Ahead by lazy {
        val w = walk
        val p = penOpen
        val on = if (loose || w == null) null else step(w.spot, 1)?.takeIf { it.spot !in w.seen }
        when {
            on != null -> on
            p != null && !loose && due(room.spot(p)) > 0 -> Ahead.Loose(due(room.spot(p)))
            p != null && loose ->
                firstDue(p)?.let { Ahead.To(it, false) } ?: if (pen == null) Ahead.Done else Ahead.Out
            p != null -> if (pen == null) Ahead.Done else Ahead.Out
            w == null -> Ahead.Done
            else -> {
                val here = room.aisle(room.place(w.spot.place))
                (1 until room.aisles)
                    .map { (here + it) % room.aisles }
                    .firstOrNull { i -> room.aisleStrip(i).all.any { due(room, room.place(it.place)) > 0 } }
                    ?.let { Ahead.NextAisle(it) }
                    ?: Ahead.Done
            }
        }
    }

    val behind: Ahead.To? by lazy {
        walk?.takeIf { !loose }?.let { w -> step(w.spot, -1)?.takeIf { !it.turns || it.spot in w.seen } }
    }

    /** The first stall in a pen with a sow to check, in walking order. */
    fun firstDue(place: Place): Spot? =
        room.penStrip(place).let { it.left + it.right.reversed() }.firstOrNull { due(it) > 0 }

    companion object {
        /** Opens on [room], or on the first one. */
        fun start(rooms: List<RoomState>, room: String? = null) = HeatCheck(
            rooms = rooms.associate { it.room.id to it.room },
            sows = rooms.flatMap { it.sows }.associateBy { it.id },
            gone = rooms.merged { it.gone },
            roomId = room ?: rooms.first().room.id,
            where = rooms.merged { it.where },
            answers = rooms.merged { it.answers },
            counted = rooms.merged { it.counted },
        )

        private fun <K, V> List<RoomState>.merged(of: (RoomState) -> Map<K, V>) =
            fold(emptyMap<K, V>()) { all, r -> all + of(r) }
    }
}

/** Short enough for a key: C07, or A02 · 5 for a stall in a pen. */
fun Spot.name(check: HeatCheck) =
    check.rooms.getValue(room).place(place).label + if (stall != null) " · $stall" else ""
