package com.sentri.home.model

/**
 * Following the daily plan, or working freely. A new day opens on the plan. ✕ closes it: the map is the page, each
 * room says how many jobs it has, nobody else is shown, and one button brings the plan back on what's next.
 */
enum class Mode { Plan, Free }

/** What a room shows on the map. */
sealed interface MapMark {
    data object None : MapMark
    /** Plan closed: how many jobs the room still has today. Small rooms (or the farm view) show a dot instead. */
    data class Count(val jobs: Int) : MapMark
    /** On the plan: the room's place within the step (1, 2, 3). Steps themselves are never numbered. */
    data class Order(val n: Int, val at: Stage) : MapMark
}

/**
 * The whole of Home's state. Progress is [done]: one [Visit] per room finished in a step. A room's page ([room])
 * opens over the day and remembers how high the drawer was. [open] = steps opened in the plan; [focus] = the last
 * one opened, which the map shows. [half] = the drawer pulled up to half; at a third it doesn't scroll.
 */
data class Home(
    val farm: Farm,
    val steps: List<Step>,
    val states: Map<String, RoomState> = emptyMap(),
    val done: Set<Visit> = emptySet(),
    val mode: Mode = Mode.Plan,
    val room: String? = null,
    val open: Set<Int> = emptySet(),
    val focus: Int? = null,
    val half: Boolean = false,
    val halfBefore: Boolean = false,
) {
    init {
        require(steps.map { it.n }.distinct().size == steps.size) { "every step has its own number" }
    }

    fun step(n: Int) = steps.first { it.n == n }
    fun stateOf(room: String) = states[room] ?: RoomState()
    fun roomDone(s: Step, room: String) = Visit(s.n, room) in done
    fun stepDone(s: Step) = s.rooms.all { roomDone(s, it) }
    /** The step you're on: the first not finished. Null once the day is done. */
    val current get() = steps.firstOrNull { !stepDone(it) }
    /** Inside a step: the first room not finished, in walking order. */
    fun hereIn(s: Step) = s.rooms.firstOrNull { !roomDone(s, it) }
    fun stage(s: Step) = when {
        stepDone(s) -> Stage.Done
        s == current -> Stage.Now
        else -> Stage.Later
    }
    /** The steps that come to a room today, in the plan's order. */
    fun stepsIn(room: String) = steps.filter { room in it.rooms }
    /** How many jobs a room still has today, across the plan: a step by task counts one; room jobs count each job. */
    fun openJobs(room: String) = stepsIn(room).filter { !roomDone(it, room) }.sumOf { it.jobsIn(room) }

    /** The plan, building by building: a new section wherever the building changes. */
    val sections: List<Section>
        get() = steps.fold(mutableListOf<Section>()) { out, s ->
            val last = out.lastOrNull()
            if (last?.building == s.building) out[out.lastIndex] = last.copy(steps = last.steps + s)
            else out += Section(s.building, listOf(s))
            out
        }

    /**
     * The step whose rooms the map numbers: the one opened last, else the one you're on. None with the plan closed or a
     * room open.
     */
    val walk: Step?
        get() = if (room != null || mode == Mode.Free) null else focus?.let(::step) ?: current

    fun mark(r: Room): MapMark {
        if (mode == Mode.Free) {
            return if (r.mine && openJobs(r.code) > 0) MapMark.Count(openJobs(r.code)) else MapMark.None
        }
        val s = walk ?: return MapMark.None
        val i = s.rooms.indexOf(r.code)
        if (i < 0) return MapMark.None
        val at = when {
            roomDone(s, r.code) -> Stage.Done
            r.code == hereIn(s) -> Stage.Now
            else -> Stage.Later
        }
        return MapMark.Order(i + 1, at)
    }

    /** A step opened: its rooms stay, the rest fade. */
    fun faded(r: Room) = focus != null && room == null && mode == Mode.Plan && walk?.rooms?.contains(r.code) == false

    /** Who the map shows: people only while you follow the plan. */
    val showPeople get() = mode == Mode.Plan

    /** The rooms the map frames for what the drawer is about. Empty = the whole farm (the day is done). */
    fun subject(): List<String> {
        room?.let { return listOf(it) }
        focus?.let { return step(it).rooms }
        val s = current ?: return emptyList()
        if (mode == Mode.Free) {
            val inBuilding = farm.roomsIn(s.building)
            return inBuilding.filter { it.mine && openJobs(it.code) > 0 }.ifEmpty { inBuilding }.map { it.code }
        }
        return if (s.byTask) listOfNotNull(hereIn(s)) else s.rooms.filter { !roomDone(s, it) }
    }

    // ---------- events ----------

    /** Follow the plan: the drawer at half, the next step open. A new day starts here. */
    fun follow(): Home {
        val s = current
        return copy(mode = Mode.Plan, half = true, focus = s?.n, open = setOfNotNull(s?.n), room = null)
    }

    /** ✕: close the plan and work freely. */
    fun close() = copy(mode = Mode.Free, half = false, focus = null, open = emptySet(), room = null)

    /** A step opens in place, or closes. Opening brings the drawer up to half, so it can scroll. */
    fun toggle(n: Int): Home = if (n in open) {
        val left = open - n
        copy(open = left, focus = if (focus == n) left.lastOrNull() else focus)
    } else copy(open = open + n, focus = n, half = true)

    /** Pull the drawer to half or let it back to a third. With the plan closed, pulling it up follows the plan. */
    fun pull(up: Boolean): Home = when {
        room == null && mode == Mode.Free -> if (up) follow() else this
        else -> copy(half = up)
    }

    /** A room's page, over the day. */
    fun openRoom(code: String) = copy(room = code, half = true, halfBefore = if (room == null) half else halfBefore)

    /** Back from a room's page to the day, the drawer as it was. */
    fun leaveRoom() = copy(room = null, half = halfBefore)

    /** A room finished for a step. A finished step closes; from a room's page you go back to the day. */
    fun finish(n: Int, code: String): Home {
        val d = copy(done = done + Visit(n, code))
        val s = step(n)
        val closed = if (d.stepDone(s)) d.copy(open = d.open - n, focus = if (d.focus == n) null else d.focus) else d
        return if (closed.room != null) closed.leaveRoom() else closed
    }

    companion object {
        /** A new day: the plan, the next step open. */
        fun newDay(
            farm: Farm,
            steps: List<Step>,
            states: Map<String, RoomState> = emptyMap(),
            done: Set<Visit> = emptySet()
        ) =
            Home(farm, steps, states, done).follow()
    }
}
