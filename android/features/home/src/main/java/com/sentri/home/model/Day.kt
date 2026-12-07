package com.sentri.home.model

/** What Home is showing. */
sealed interface Focus {
    /** Nothing chosen: the day's steps, the map at rest. */
    data object Day : Focus
    /** A step tapped: its rooms (by task, numbered) or its jobs (by room). */
    data class Chosen(val step: Int) : Focus
    /** A step started: the room you are in now and the one after. */
    data class Doing(val step: Int) : Focus
    /** A room tapped on the map or in the building list. */
    data class InRoom(val room: String) : Focus
}

/**
 * The whole of Home's state. [finished] holds, per step, the parts done: room ids for a step by task, job
 * indexes (as text) for a step by room. The order of the day is the order of [steps]; it never lives on the map.
 */
data class Day(
    val farm: Farm,
    val steps: List<Step>,
    val finished: Map<Int, Set<String>> = emptyMap(),
    val focus: Focus = Focus.Day,
    val listOpen: Boolean = false,
) {
    fun step(id: Int) = steps.first { it.id == id }
    fun doneParts(s: Step) = finished[s.id].orEmpty()
    fun isDone(s: Step) = doneParts(s).size >= s.parts
    val doneSteps get() = steps.filter(::isDone)
    /** The first step not done: what Home offers to start. */
    val next get() = steps.firstOrNull { !isDone(it) }
    /** Steps after [next], in order. */
    val later get() = steps.filter { !isDone(it) && it != next }
    fun number(s: Step) = steps.indexOf(s) + 1

    fun roomDone(s: Step, room: String) = room in doneParts(s)
    fun jobDone(s: Step, job: Int) = job.toString() in doneParts(s)
    /** By task, while doing: the first room not done, in walking order. */
    fun here(s: Step) = s.rooms.firstOrNull { !roomDone(s, it) }
    /** By task, while doing: the room after [here]. */
    fun after(s: Step): String? {
        val left = s.rooms.filter { !roomDone(s, it) }
        return left.getOrNull(1)
    }
    /** The steps that visit a room today, in the day's order: a room can be visited more than once. */
    fun stepsIn(room: String) = steps.filter { room in it.rooms }
    /** A room with visits today and all of them done. */
    fun roomFinished(room: String) = stepsIn(room).let { v -> v.isNotEmpty() && v.all { roomDone(it, room) || isDone(it) } }

    /** The rooms the map should frame for what is in focus. */
    fun target(): List<String> = when (val f = focus) {
        Focus.Day -> next?.rooms.orEmpty()
        is Focus.Chosen -> step(f.step).rooms
        is Focus.Doing -> step(f.step).let { s ->
            if (s.grouping == Grouping.ByRoom) s.rooms else listOfNotNull(here(s), after(s)).ifEmpty { s.rooms }
        }
        is Focus.InRoom -> listOf(f.room)
    }

    // ---------- events ----------
    fun choose(id: Int) = copy(focus = Focus.Chosen(id), listOpen = false)
    fun openRoom(id: String) = copy(focus = Focus.InRoom(id), listOpen = false)
    fun start(id: Int) = copy(focus = Focus.Doing(id), listOpen = false)
    fun toggleList() = copy(listOpen = !listOpen)
    fun back() = when (val f = focus) {
        is Focus.Doing -> copy(focus = Focus.Chosen(f.step))
        else -> copy(focus = Focus.Day)
    }

    /** By task: the room you are in is done. The last room finishes the step and Home goes back to the day. */
    fun doneHere(): Day {
        val f = focus as? Focus.Doing ?: return this
        val s = step(f.step)
        val room = here(s) ?: return this
        val d = copy(finished = finished + (s.id to doneParts(s) + room))
        return if (d.isDone(s)) d.copy(focus = Focus.Day) else d
    }

    /** By room: tick a job, or untick it. Ticking the last one finishes the step. */
    fun toggleJob(i: Int): Day {
        val f = focus as? Focus.Doing ?: return this
        val s = step(f.step)
        val key = i.toString()
        val parts = doneParts(s).let { if (key in it) it - key else it + key }
        val d = copy(finished = finished + (s.id to parts))
        return if (d.isDone(s)) d.copy(focus = Focus.Day) else d
    }
}
