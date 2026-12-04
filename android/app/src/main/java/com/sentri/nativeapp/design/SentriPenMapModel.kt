package com.sentri.nativeapp.design

import kotlin.math.ln
import kotlin.math.pow

/** Geometry is independent of animal facts. IDs identify pens; codes are labels, never navigation keys. */
enum class PenMapLevel { NEEDS_YOU, IN_PROGRESS, PLAIN, EMPTY, HIDDEN }
enum class PenMapSide { LEFT, MIDDLE, RIGHT }
data class PenMapPen(val id: String, val code: String, val destination: String?,
    val level: PenMapLevel, val enabled: Boolean = level != PenMapLevel.EMPTY && level != PenMapLevel.HIDDEN)
data class PenMapRun(val ids: List<String>, val type: String? = null, val sizeCm: Double? = null)
data class PenMapLane(val letter: String, val runs: List<PenMapRun>)
data class PenMapCrossRow(val letter: String, val byDoor: Boolean = false, val runs: List<PenMapRun>)
data class PenMapApart(val id: String, val letter: String, val row: Int = 1)
data class PenMapLayout(val lanes: List<PenMapLane>, val rows: List<PenMapCrossRow> = emptyList(),
    val apart: List<PenMapApart> = emptyList(), val aSide: PenMapSide = PenMapSide.LEFT,
    // A legacy numbering scheme tells order, not where the door actually is.
    val entranceAt: PenMapSide? = null, val backDoorAt: PenMapSide? = null)
data class PenMapRoom(val pens: List<PenMapPen>, val layout: PenMapLayout? = null) {
    init {
        require(pens.all { it.id.isNotBlank() && it.code.isNotBlank() })
        require(pens.map { it.id }.distinct().size == pens.size)
        layout?.let {
            val placed = it.lanes.flatMap { lane -> lane.runs.flatMap(PenMapRun::ids) } +
                it.rows.flatMap { row -> row.runs.flatMap(PenMapRun::ids) } + it.apart.map { pen -> pen.id }
            require(placed.size == pens.size && placed.toSet() == pens.map { pen -> pen.id }.toSet())
            val letters = it.lanes.map(PenMapLane::letter) + it.rows.map(PenMapCrossRow::letter) +
                it.apart.map(PenMapApart::letter).distinct()
            require(letters.distinct().size == letters.size && letters.all(String::isNotBlank))
        }
    }
}

internal data class PenMapTile(val ids: List<String>, val x: Float, val y: Float, val width: Float,
    val height: Float, val label: String)
internal data class PenMapAxis(val label: String, val x: Float, val y: Float, val width: Float)
internal data class PenMapDrawing(val tiles: List<PenMapTile>, val columns: List<PenMapAxis>,
    val numbers: List<PenMapAxis>, val width: Float, val height: Float, val numberWidth: Float)

/** Ten is the initial app policy. A short tail remains its real size; groups never cross a run/type. */
internal fun penMapGroups(ids: List<String>, whole: Boolean, groupSize: Int = 10): List<List<String>> {
    require(groupSize > 0)
    return ids.chunked(if (whole) groupSize else 1)
}

internal fun penMapSizeScale(sizes: List<Double>): (Double?) -> Float {
    val valid = sizes.filter { it.isFinite() && it > 0 }
    val shortest = valid.minOrNull() ?: return { 56f }
    val ratio = valid.max() / shortest
    val power = if (ratio > 1.68) ln(1.68) / ln(ratio) else 1.0
    return { size -> if (size != null && size.isFinite() && size > 0)
        (56 * (size / shortest).pow(power)).toFloat().coerceIn(56f, 94.08f) else 56f }
}

/** Coordinates in dp. Only real pens produce tiles: a hole or the end of a shorter lane stays blank. */
internal fun penMapDrawing(room: PenMapRoom, availableWidth: Float, whole: Boolean,
    groupSize: Int = 10): PenMapDrawing {
    val pens = room.pens.associateBy(PenMapPen::id)
    val tiles = mutableListOf<PenMapTile>()
    val columns = mutableListOf<PenMapAxis>()
    val numbers = mutableListOf<PenMapAxis>()
    var dropLaneLetters = false
    fun label(ids: List<String>, lane: String? = null, width: Float): String {
        if (ids.size == 1) return pens.getValue(ids.first()).code
        val first = pens.getValue(ids.first()).code
        val last = pens.getValue(ids.last()).code
        val suffix = if (lane != null && last.startsWith(lane)) last.removePrefix(lane) else last
        val range = "$first–$suffix"
        return if (lane != null && dropLaneLetters && first.startsWith(lane))
            "${first.removePrefix(lane)}–$suffix" else range
    }
    val layout = room.layout
    if (layout == null) {
        // Ordered registry, no made-up A–D lanes or entrance when there is no physical layout.
        val across = if (whole) 2 else 4
        val minimum = maxOf(56f, (room.pens.maxOfOrNull { it.code.length } ?: 0) * 9f + 12)
        val width = availableWidth.coerceAtLeast(across * minimum + (across - 1) * 8f)
        val tileWidth = (width - (across - 1) * 8) / across
        val groups = penMapGroups(room.pens.map(PenMapPen::id), whole, groupSize)
        groups.forEachIndexed { index, ids ->
            tiles += PenMapTile(ids, index % across * (tileWidth + 8), index / across * 64f,
                tileWidth, 56f, label(ids, width = tileWidth))
        }
        return PenMapDrawing(tiles, columns, numbers, width,
            (tiles.maxOfOrNull { it.y + it.height } ?: 0f), 0f)
    }
    val allRuns = layout.lanes.flatMap(PenMapLane::runs) + layout.rows.flatMap(PenMapCrossRow::runs)
    val size = penMapSizeScale(allRuns.mapNotNull(PenMapRun::sizeCm))
    val uniform = allRuns.map { size(it.sizeCm) }.distinct().size <= 1 && layout.rows.isEmpty() && layout.apart.isEmpty()
    val numberWidth = if (uniform && !whole) 30f else 0f
    val letters = (layout.lanes.map(PenMapLane::letter) + layout.apart.map(PenMapApart::letter).distinct())
        .let { if (layout.aSide == PenMapSide.RIGHT) it.reversed() else it }.ifEmpty { listOf("") }
    val minimum = maxOf(56f, (room.pens.maxOfOrNull { it.code.length } ?: 0) * 9f + 12)
    val width = (availableWidth - numberWidth).coerceAtLeast(letters.size * minimum + (letters.size - 1) * 8)
    val tileWidth = (width - (letters.size - 1) * 8) / letters.size
    dropLaneLetters = whole && layout.lanes.any { lane -> lane.runs.any { run ->
        penMapGroups(run.ids, true, groupSize).any { ids -> label(ids, lane.letter, tileWidth).length * 8 > tileWidth - 12 }
    } }
    letters.forEachIndexed { index, letter -> columns += PenMapAxis(letter, index * (tileWidth + 8), 0f, tileWidth) }
    var y = 0f
    fun cross(row: PenMapCrossRow) {
        row.runs.forEach { run ->
            val groups = penMapGroups(run.ids, whole, groupSize)
            val lines = (groups.size + 3) / 4
            val perLine = if (lines == 0) 1 else (groups.size + lines - 1) / lines
            groups.chunked(perLine).forEach { line ->
                val w = (width - (perLine - 1) * 8) / perLine
                line.forEachIndexed { index, ids ->
                    val col = if (layout.aSide == PenMapSide.RIGHT) perLine - index - 1 else index
                    tiles += PenMapTile(ids, col * (w + 8), y, w, size(run.sizeCm), label(ids, width = w))
                }
                y += size(run.sizeCm) + 8
            }
        }
    }
    layout.rows.filter(PenMapCrossRow::byDoor).forEach { cross(it); y += 8 }
    val laneStart = y
    layout.lanes.forEach { lane ->
        val x = letters.indexOf(lane.letter) * (tileWidth + 8)
        var laneY = laneStart
        lane.runs.forEach { run ->
            penMapGroups(run.ids, whole, groupSize).forEach { ids ->
                tiles += PenMapTile(ids, x, laneY, tileWidth, size(run.sizeCm), label(ids, lane.letter, tileWidth))
                laneY += size(run.sizeCm) + 8
            }
        }
        y = maxOf(y, laneY)
    }
    layout.apart.forEach { pen ->
        val beside = layout.lanes.firstOrNull()?.runs?.flatMap(PenMapRun::ids)?.getOrNull(pen.row - 1)
        val penY = tiles.firstOrNull { beside in it.ids }?.y ?: (laneStart + (pen.row - 1) * 64)
        tiles += PenMapTile(listOf(pen.id), letters.indexOf(pen.letter) * (tileWidth + 8), penY,
            tileWidth, 56f, pens.getValue(pen.id).code)
        y = maxOf(y, penY + 64)
    }
    if (uniform && !whole) {
        val depth = layout.lanes.maxOfOrNull { it.runs.sumOf { run -> run.ids.size } } ?: 0
        val tileHeight = size(allRuns.firstOrNull()?.sizeCm)
        repeat(depth) { index -> numbers += PenMapAxis((index + 1).toString(), 0f,
            index * (tileHeight + 8), 22f) }
    }
    layout.rows.filterNot(PenMapCrossRow::byDoor).forEach { y += 8; cross(it) }
    return PenMapDrawing(tiles, columns, numbers, width, (y - 8).coerceAtLeast(0f), numberWidth)
}
