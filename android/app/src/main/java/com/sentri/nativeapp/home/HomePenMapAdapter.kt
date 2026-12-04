package com.sentri.nativeapp.home

import com.sentri.nativeapp.design.*

/** Keeps registered identity and location-code routes. Missing layout never creates fictitious pens. */
internal fun HomeUnitPenRoster.penMapRoom(levels: Map<String, PenMapLevel>,
    emptyPensEnterable: Boolean = false, extraCodes: List<String> = emptyList(),
    publishedLayout: PenMapLayout? = null): PenMapRoom {
    val entries = registeredPens?.map { Triple("registered:${it.id}", it.code, it.number) }
        ?: pens.map { Triple("location:${it.code}", it.code, it.number) }
    val codes = entries.mapNotNull { it.second }.toSet()
    val all = entries + extraCodes.filter { it.isNotBlank() && it !in codes }.distinct()
        .map { Triple("location:$it", it, 0) }
    val registeredById = registeredPens.orEmpty().associateBy { "registered:${it.id}" }
    val suffixes = all.map { (id, code, number) ->
        val row = registeredById[id]?.rowNumber
        if (row != null && row.matches(Regex("[A-Za-z]{1,3}")) && number > 0) row.uppercase() + number
        else code?.substringAfterLast('-')?.takeIf(String::isNotBlank) ?: number.toString()
    }
    val duplicates = suffixes.groupingBy { it }.eachCount().filterValues { it > 1 }.keys
    val occupied = pens.associate { it.code to it.pigs }
    val tiles = all.mapIndexed { index, (id, code, _) ->
        val level = levels[code] ?: if ((occupied[code] ?: 0) > 0) PenMapLevel.HIDDEN else PenMapLevel.EMPTY
        PenMapPen(id, if (suffixes[index] in duplicates) code ?: suffixes[index] else suffixes[index], code,
            level, code != null && (level !in setOf(PenMapLevel.EMPTY, PenMapLevel.HIDDEN) ||
                (emptyPensEnterable && level == PenMapLevel.EMPTY)))
    }
    // Canonical, contiguous A1… codes give numbering lanes, not doors or physical sizes.
    // A sparse or non-canonical registry keeps its actual order instead of guessing a floor plan.
    val regex = Regex("([A-Z]+)([1-9][0-9]*)")
    val coordinates = tiles.map { regex.matchEntire(it.code) }
    val lanes = if (coordinates.isNotEmpty() && coordinates.all { it != null }) {
        tiles.zip(coordinates).groupBy { it.second!!.groupValues[1] }.toSortedMap().map { (letter, values) ->
            val ordered = values.sortedBy { it.second!!.groupValues[2].toIntOrNull() ?: Int.MAX_VALUE }
            if (ordered.map { it.second!!.groupValues[2].toIntOrNull() } != (1..ordered.size).toList()) null
            else PenMapLane(letter, listOf(PenMapRun(ordered.map { it.first.id })))
        }
    } else emptyList()
    val numbered = lanes.takeIf { it.isNotEmpty() && it.all { lane -> lane != null } }
        ?.let { PenMapLayout(it.filterNotNull()) }
    // Existing row/group metadata supplies lane membership and type boundaries without a new endpoint.
    val registered = registeredPens.orEmpty()
    val rowGroups = registered.groupBy { it.rowId }
    val completeRows = registered.size == all.size && registered.isNotEmpty() && registered.all {
        !it.rowId.isNullOrBlank() && !it.rowNumber.isNullOrBlank() && !it.groupId.isNullOrBlank()
    } && rowGroups.values.all { group -> group.map { it.rowNumber }.distinct().size == 1 &&
        group.map { it.number }.distinct().size == group.size } &&
        rowGroups.values.map { it.first().rowNumber }.distinct().size == rowGroups.size
    val fromRegistry = if (completeRows) PenMapLayout(rowGroups.values.sortedBy { it.first().rowNumber }.map { group ->
        val chunks = mutableListOf<MutableList<HomeRegisteredPen>>()
        group.sortedBy { it.number }.forEach { pen ->
            if (chunks.lastOrNull()?.last()?.groupId != pen.groupId) chunks.add(mutableListOf())
            chunks.last() += pen
        }
        PenMapLane(group.first().rowNumber!!, chunks.map { chunk ->
            PenMapRun(chunk.map { "registered:${it.id}" })
        })
    }) else null
    return runCatching { PenMapRoom(tiles, publishedLayout ?: fromRegistry ?: numbered) }.getOrElse { PenMapRoom(tiles) }
}

internal fun HomeUnitPenRoster.moveDestinationMap(excludedCodes: Set<String>, incoming: Long = 1): PenMapRoom {
    if (registeredPens == null) return PenMapRoom(emptyList())
    val room = penMapRoom(emptyMap(), emptyPensEnterable = true)
    val registered = registeredPens.associateBy { it.code }
    val occupied = pens.associate { it.code to it.pigs }
    return room.copy(pens = room.pens.map { pen ->
        val capacity = registered[pen.destination]?.capacity
        val fits = capacity == null || incoming <= capacity.toLong() - (occupied[pen.destination] ?: 0)
        val available = fits && pen.destination != null && pen.destination !in excludedCodes
        pen.copy(level = if (available) PenMapLevel.PLAIN else PenMapLevel.HIDDEN, enabled = available)
    })
}
