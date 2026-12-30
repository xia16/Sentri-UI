package com.sentri.home.model

/**
 * What the daily check-in records in a room, always in this order. Statuses only: tasks (farrowing watch, weaning)
 * are steps of the plan, not states of the room. Water and feed are part of the check-in, never jobs.
 */
enum class Checkin(val mark: Mark, val area: Area, val label: String) {
    ToTreat(Mark.Treat, Area.Health, "To treat"),
    Monitoring(Mark.Eye, Area.Health, "Monitoring"),
    Notes(Mark.Note, Area.Routine, "Notes"),
    Equipment(Mark.Tool, Area.Routine, "Equipment"),
    Feed(Mark.Feed, Area.Routine, "Feed"),
    Water(Mark.Water, Area.Routine, "Water"),
}

/** A batch in a room: its id, its stage and how many days in. One room can hold two. */
data class Batch(val id: String, val stage: String, val day: Int)

/**
 * A room now: the check-in's counts, the readings ("24 °C"), and its batches. Only what's there shows: a category
 * with nothing recorded is left out, and a room with nothing recorded has no state area at all.
 */
data class RoomState(
    val counts: Map<Checkin, Int> = emptyMap(),
    val readings: List<String> = emptyList(),
    val batches: List<Batch> = emptyList()
) {
    /** The categories that have anything, in the check-in's order. */
    val recorded get() = Checkin.entries.filter { (counts[it] ?: 0) > 0 }.map { it to counts.getValue(it) }

    /** The stage and its days, for a card: "Lactating · 18–19d". */
    fun stage(fallback: String): String {
        if (batches.isEmpty()) return fallback
        val days = batches.map { it.day }.sorted()
        return "${batches.first().stage} · ${days.first()}${if (days.size > 1) "–${days.last()}" else ""}d"
    }

    /** The batches, the stage and the days, on one line: "B42, B37 · Lactating · 18–19d". */
    fun summary(fallback: String): String {
        if (batches.isEmpty()) return fallback
        val ids = batches.map { it.id }.filter { it.isNotEmpty() }.joinToString(", ")
        return (if (ids.isEmpty()) "" else "$ids · ") + stage(fallback)
    }
}
