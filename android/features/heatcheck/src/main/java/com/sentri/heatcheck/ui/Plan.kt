package com.sentri.heatcheck.ui

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import com.sentri.heatcheck.model.Edge
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Place
import com.sentri.heatcheck.model.Room
import com.sentri.heatcheck.model.Spot
import com.sentri.heatcheck.model.put
import kotlin.math.abs

// Where everything is drawn, in the board's own space: pens at their real depth beside the stalls, with their
// own stalls inside.

/**
 * What the board shows: the room's map, one aisle's two rows, or a pen's stalls or loose sows. [from] = a sow
 * was looked up from that room: the whole room she is in, small.
 */
internal data class Scene(
    val room: String,
    val aisle: Int? = null,
    val pen: String? = null,
    val loose: Boolean = false,
    val turned: Boolean = false,
    val from: String? = null,
) { fun sameSpot(scene: Scene) = copy(turned = scene.turned) == scene }

/** How much of a row a place takes: one stall is 1. */
private fun size(place: Place) = if (place.isStall) 1 else if (place.hasRows) 3 else 2
/** Stalls few enough to show inside their pen as you walk past it. */
private val Place.hasRows get() = maxOf(north, south) in 1..5
private fun Room.along(place: Place) = row(place.lane).takeWhile { it != place }.sumOf(::size)

/** This far apart, two places still show together as you walk. */
private const val TOGETHER = 4
/** A sow was looked up who is too far off to show beside where you are: the whole room shows instead. */
internal val HeatCheck.finding: Boolean get() {
    val her = ask?.spot ?: return false
    val you = at
    if (her.room != roomId || you == null || penOpen != null) return true
    val a = room.place(her.place)
    val b = room.place(you.place)
    return room.aisle(a) != room.aisle(b) || abs(room.along(a) - room.along(b)) > TOGETHER
}

internal val HeatCheck.scene: Scene get() {
    val p = penOpen
    return if (finding) ask!!.spot!!.room.let { Scene(it, turned = turnedIn(it), from = roomId) }
    else if (p != null)
        Scene(
            roomId,
            pen = p.code,
            loose = loose,
            turned = !loose && if (p == room.onlyPen) penTurned else turned,
        )
    else
        Scene(
            roomId,
            aisleAt?.let { room.aisle(room.place(it.spot.place)) }
                ?: if (room.aisles == 1 && !room.corridor) 0 else null,
            turned = turned,
        )
}

/** You are standing on a pen's floor. */
internal val HeatCheck.onFloor get() = !finding && penOpen != null && (loose || penOpen != room.onlyPen)

internal class Head(val label: String, val left: Float, val width: Float, val spots: List<Spot>)
/**
 * What lies past the rows, written on the floor there. [side] = the way to it is to the right, as the room is
 * first drawn.
 */
internal class Sign(val text: String, val side: Boolean, val y: Float)
/** A pen's wall on the map, with its gate on the [gateRight] side. */
internal class Wall(val rect: Rect, val gateRight: Boolean)

/**
 * [loose] = this is the inside of a pen: where its loose sows are. In their own tab each has a key: [slot] is
 * where the next one goes. [ground] = a pen's floor all round, its last floor being the alley between the
 * stalls. [scale] = how much smaller than life the map is.
 */
internal class Plan(
    val w: Float,
    val h: Float,
    val cards: Boolean,
    val cells: Map<Spot, Rect>,
    val floors: List<Rect>,
    val heads: List<Head>,
    val signs: List<Sign> = emptyList(),
    val walls: List<Wall> = emptyList(),
    val loose: Spot? = null,
    val slot: ((Int) -> Rect)? = null,
    val ground: Boolean = false,
    val middle: Float,
    val scale: Float = 1f,
) {
    /**
     * All of it on one screen; a long room wider than it is, to fill it. [door] = the only one to name.
     * [line] = room for a door's name.
     */
    fun fitted(width: Float, height: Float, door: String?, line: Float): Plan {
        val k = minOf(width / w, (height - line) / h, 1f)
        val kx = minOf(width / w, k * 1.7f)
        val o = Offset((width - w * kx) / 2, (height - h * k) / 2)
        fun r(rect: Rect) =
            Rect(rect.left * kx + o.x, rect.top * k + o.y, rect.right * kx + o.x, rect.bottom * k + o.y)
        return Plan(
            width,
            height,
            false,
            cells.mapValues { r(it.value) },
            floors.map(::r),
            emptyList(),
            signs.filter { door == null || it.text == door }.map {
                val far = it.y < h / 2
                val ends = floors.take(2).sortedBy { f -> f.top }
                val end = if (far) r(ends[0]).bottom else r(ends[1]).top
                Sign(it.text, it.side, end + (if (far) -.6f else .6f) * line)
            },
            walls.map { Wall(r(it.rect), it.gateRight) },
            middle = width / 2,
            scale = k,
        )
    }

    /** The same room seen from its other end. */
    fun turned(): Plan {
        fun r(rect: Rect) = Rect(w - rect.right, h - rect.bottom, w - rect.left, h - rect.top)
        return Plan(
            w,
            h,
            cards,
            cells.mapValues { r(it.value) },
            floors.map(::r),
            heads.map { Head(it.label, w - it.left - it.width, it.width, it.spots) }.reversed(),
            signs.map { Sign(it.text, it.side, h - it.y) },
            walls.map { Wall(r(it.rect), !it.gateRight) },
            loose,
            slot,
            ground,
            w - middle,
            scale,
        )
    }
}

/** From one stall to the next, on the map and in a row of cards. */
internal const val UNIT = 47f
internal const val ROW = 72f
private const val FAR = 14f
private const val NEAR = 58f
/**
 * Every end of every view looks the same: the rows stop, the floor runs on out of sight, and the door's name
 * is on it.
 */
private fun ends(screen: Float, far: Float, near: Float, dp: Float) = listOf(
    Rect(-900 * dp, far - 2000 * dp, screen + 900 * dp, far),
    Rect(-900 * dp, near, screen + 900 * dp, near + 2000 * dp),
)

private fun signs(room: Room, far: Float, near: Float, dp: Float) = room.doors.map {
    Sign(it.name, it.edge == Edge.Side, if (it.edge == Edge.Far) far - 21 * dp else near + 21 * dp)
}

/** [tiles] = how many keys the loose sows have. */
internal fun planOf(room: Room, scene: Scene, screen: Float, dp: Float, tiles: Int): Plan = when {
    scene.from != null -> mapPlan(room, 0f, dp)
    scene.loose -> loosePlan(room, room.place(scene.pen!!), screen, dp, tiles)
    scene.pen != null -> room.place(scene.pen).let {
        if (it == room.onlyPen) roomPen(room, it, screen, dp) else penPlan(room, it, screen, dp)
    }
    scene.aisle != null -> aislePlan(room, scene.aisle, screen, dp)
    else -> mapPlan(room, screen, dp)
}.let { if (scene.turned) it.turned() else it }

/** Two rows of cards with the aisle between, from the bottom up. */
private class Rows(val screen: Float, val dp: Float) {
    val edge = 6 * dp
    val walk = 44 * dp
    val card = (screen - 2 * edge - walk) / 2
    val tall = 64 * dp
    val gap = 8 * dp
    val aisle = Rect(edge + card + 4 * dp, 0f, edge + card + walk - 4 * dp, 0f)
    fun long(sizes: List<Int>) = sizes.sumOf { it } * (tall + gap) - gap
    fun put(cells: MutableMap<Spot, Rect>, row: List<Spot>, size: (Spot) -> Int, x: Float, bottom: Float) {
        var y = bottom
        row.forEach { s ->
            val h = size(s) * (tall + gap) - gap
            cells[s] = Rect(x, y - h, x + card, y)
            y -= h + gap
        }
    }
}

/**
 * A pen with stalls inside: its wall, the stalls on both sides, and its loose sows between them. [tall] = its
 * stalls.
 */
private fun pen(
    room: Room,
    place: Place,
    rect: Rect,
    dp: Float,
    tall: Float,
    cells: MutableMap<Spot, Rect>,
): Wall {
    val left = room.leftOfAisle(place)
    val q = rect.deflate(6.5f * dp)
    val gap = 3 * dp
    val wide = (q.width + gap) / maxOf(place.north, place.south)
    fun stall(k: Int, top: Float) =
        (if (left) q.right - (k + 1) * wide + gap else q.left + k * wide).let {
            Rect(it, top, it + wide - gap, top + tall)
        }
    repeat(place.north) { cells[room.spot(place, it + 1)] = stall(it, q.top) }
    repeat(place.south) { cells[room.spot(place, place.north + it + 1)] = stall(it, q.bottom - tall) }
    cells[room.spot(place)] = Rect(
        q.left,
        if (place.north > 0) q.top + tall + 6 * dp else q.top,
        q.right,
        if (place.south > 0) q.bottom - tall - 6 * dp else q.bottom,
    )
    return Wall(rect, left)
}

private fun aislePlan(room: Room, open: Int, screen: Float, dp: Float): Plan {
    val g = Rows(screen, dp)
    val cells = LinkedHashMap<Spot, Rect>()
    val size = { s: Spot -> size(room.place(s.place)) }
    val st = room.aisleStrip(open)
    val h = (FAR + 42 + NEAR) * dp + listOf(st.left, st.right).maxOf { r -> g.long(r.map(size)) }
    val bottom = h - NEAR * dp
    repeat(room.aisles) { i ->
        val off = (i - open) * screen
        room.aisleStrip(i).let {
            g.put(cells, it.left, size, off + g.edge, bottom)
            g.put(cells, it.right, size, off + g.edge + g.card + g.walk, bottom)
        }
    }
    val walls = room.places.filter { it.hasRows }.mapNotNull { p ->
        cells.remove(room.spot(p))?.let { pen(room, p, it, dp, 56 * dp, cells) }
    }
    val mid = g.aisle.center.x
    return Plan(
        screen,
        h,
        true,
        cells,
        ends(screen, (FAR + 34) * dp, h - (NEAR - 8) * dp, dp) +
            g.aisle.copy(top = (FAR + 33) * dp, bottom = h - (NEAR - 9) * dp),
        listOf(Head(room.lanes[2 * open], g.edge, g.card, st.left)) +
            listOfNotNull(
                room.lanes.getOrNull(2 * open + 1)?.let {
                    Head(it, g.edge + g.card + g.walk, g.card, st.right)
                }
            ),
        signs(room, (FAR + 34) * dp, h - (NEAR - 8) * dp, dp),
        walls,
        middle = mid,
    )
}

/**
 * A pen lies as it does on the map, only bigger: its stalls on both sides of the alley, the gate where you
 * came in. A long one slides sideways.
 */
private fun penPlan(room: Room, place: Place, screen: Float, dp: Float): Plan {
    val edge = 8 * dp
    val pad = 9 * dp
    val gap = 6 * dp
    val tall = 146 * dp
    val alley = 56 * dp
    val card = (screen - 2 * (edge + pad) - 3 * gap) / 4
    val wide = maxOf(place.north, place.south) * (card + gap) - gap + 2 * pad
    val right = room.leftOfAisle(place)
    val row = tall + 2 * pad
    val top = if (place.north > 0) row else pad
    val h = top + alley + if (place.south > 0) row else pad
    val x0 = if (right) maxOf(screen - edge - wide, edge) else edge
    val cells = LinkedHashMap<Spot, Rect>()
    fun put(first: Int, n: Int, y: Float) = repeat(n) { k ->
        val x = if (right) x0 + wide - pad - (k + 1) * (card + gap) + gap else x0 + pad + k * (card + gap)
        cells[room.spot(place, first + k)] = Rect(x, y, x + card, y + tall)
    }
    put(1, place.north, pad)
    put(place.north + 1, place.south, top + alley + pad)
    val way =
        Rect(x0 + (if (right) 3 else -2) * dp, top, x0 + wide - (if (right) -2 else 3) * dp, top + alley)
    val w = maxOf(screen, wide + 2 * edge)
    return Plan(
        w,
        h + edge,
        true,
        cells,
        listOf(way),
        emptyList(),
        walls = listOf(Wall(Rect(x0, 0f, x0 + wide, h), right)),
        loose = room.spot(place),
        ground = true,
        middle = w / 2,
    )
}

/** A pen's loose sows, two keys to a row, for a full status. */
private fun loosePlan(room: Room, place: Place, screen: Float, dp: Float, tiles: Int): Plan {
    val edge = 8 * dp
    val pad = 9 * dp
    val gap = 8 * dp
    val tall = 64 * dp
    val card = (screen - 2 * (edge + pad) - gap) / 2
    val slot = { i: Int ->
        Rect(0f, 0f, card, tall).translate(edge + pad + i % 2 * (card + gap), pad + i / 2 * (tall + gap))
    }

    val h = slot(tiles - 1).bottom + pad
    return Plan(
        screen,
        h + edge,
        true,
        emptyMap(),
        emptyList(),
        emptyList(),
        walls = listOf(Wall(Rect(edge, 0f, screen - edge, h), false)),
        loose = room.spot(place),
        slot = slot,
        ground = true,
        middle = screen / 2,
    )
}

/** A room that is one pen: its rows run up the screen like an aisle's. */
private fun roomPen(room: Room, place: Place, screen: Float, dp: Float): Plan {
    val g = Rows(screen, dp)
    val cells = LinkedHashMap<Spot, Rect>()
    val st = room.penStrip(place)
    val far = (FAR + 34) * dp
    val h = (FAR + 42 + NEAR) * dp + maxOf(g.long(st.left.map { 1 }), g.long(st.right.map { 1 }))
    val near = h - (NEAR - 8) * dp
    g.put(cells, st.left, { 1 }, g.edge, h - NEAR * dp)
    g.put(cells, st.right, { 1 }, g.edge + g.card + g.walk, h - NEAR * dp)
    val floor = Rect(
        if (st.left.isEmpty()) g.edge else g.aisle.left,
        far - dp,
        if (st.right.isEmpty()) screen - g.edge else g.aisle.right,
        near + 1,
    )
    return Plan(
        screen,
        h,
        true,
        cells,
        ends(screen, far, near, dp) + floor,
        emptyList(),
        signs(room, far, near, dp),
        loose = room.spot(place),
        middle = floor.center.x,
    )
}

/** The map never shrinks below the size you can read: a wider room slides sideways. */
private fun mapPlan(room: Room, screen: Float, dp: Float): Plan {
    val unit = UNIT
    val gap = 7f
    val stallsOnly = room.places.all { it.isStall }
    val aisle = if (stallsOnly) 38f else 46f
    val edge = 12f
    val between = 10f
    fun big(place: Place) = maxOf(place.north, place.south) > 5
    fun deep(place: Place) =
        if (place.isStall) 62f - (if (stallsOnly) 5 else 0)
        else if (big(place)) maxOf(place.north, place.south) * 29f + 13 else 125f
    fun tall(place: Place) = if (place.isStall) unit else if (big(place)) 264f + 9 else 4 * unit
    val depth = room.lanes.map { l -> room.row(l).maxOf(::deep) }
    val need = 2 * edge + room.aisles * (aisle + 2 * 7) + (room.aisles - 1) * between + depth.sum()
    val spare = maxOf(0f, screen / dp - need) / room.lanes.size
    val stallW = if (stallsOnly) 57f + spare else 62f
    val laneW = depth.map { it + spare }
    val top = FAR + 42
    val h = top + NEAR + room.lanes.maxOf { l -> room.row(l).sumOf { tall(it).toDouble() } }.toFloat()
    val base = h - NEAR
    val cells = LinkedHashMap<Spot, Rect>()
    val floors = ArrayList<Rect>()
    val heads = ArrayList<Head>()
    val walls = ArrayList<Wall>()
    var x = edge
    room.lanes.forEachIndexed { i, l ->
        val left = i % 2 == 0
        var y = base
        room.row(l).forEach { p ->
            val w = if (p.isStall) stallW else deep(p) + spare
            val t = tall(p) - gap
            val x0 = if (left) x + laneW[i] - w else x
            val r = Rect(x0, y - t, x0 + w, y)
            if (p.stalls == 0) cells[room.spot(p)] = r
            else walls += pen(room, p, r, 1f, if (big(p)) 88f else 52f, cells)
            y -= t + gap
        }
        if (!room.corridor) heads += Head(l, x, laneW[i], room.row(l).map { room.spot(it) })
        x += laneW[i]
        if (left) {
            floors += Rect(x + 7, top - 9, x + 7 + aisle, base + 9)
            x += aisle + 14
        } else x += between
    }

    val w = maxOf(x - between + edge, screen / dp)
    val mid = floors.take(room.aisles).let { (it.first().left + it.last().right) / 2 }
    fun up(rect: Rect) = Rect(rect.left * dp, rect.top * dp, rect.right * dp, rect.bottom * dp)
    return Plan(
        w * dp,
        h * dp,
        false,
        cells.mapValues { up(it.value) },
        ends(w * dp, (top - 8) * dp, (base + 8) * dp, dp) + floors.map(::up),
        heads.map { Head(it.label, it.left * dp, it.width * dp, it.spots) },
        signs(room, (top - 8) * dp, (base + 8) * dp, dp),
        walls.map { Wall(up(it.rect), it.gateRight) },
        middle = mid * dp,
    )
}
