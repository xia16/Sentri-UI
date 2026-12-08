package com.sentri.home.model

/**
 * The daily plan up at half, or minimised to a bar. Minimised is still the plan: the bar keeps its progress and
 * what's next, and the map is given the screen to look around: each room of yours says how many jobs it has (the
 * next one in blue), nobody else is shown. A tap on the bar puts the plan back as it was.
 */
enum class Mode { Plan, Min }

/** What a room shows on the map. */
sealed interface MapMark {
    data object None : MapMark
    /**
     * Plan minimised: how many jobs the room still has today; [next] = the room you'd walk into next (blue). Small
     * rooms (or the farm view) show a dot instead.
     */
    data class Count(val jobs: Int, val next: Boolean = false) : MapMark
    /** On the plan: the room's place within the step (1, 2, 3). Steps themselves are never numbered. */
    data class Order(val n: Int, val at: Stage) : MapMark
}

/**
 * The whole of Home's state. Progress is [done]: one [Visit] per room finished in a step. A room's page ([room])
 * opens over the plan (or over the bar). [open] = steps opened in the plan; [focus] = the last one opened, which the
 * map shows. [justDone] = a step just finished: the plan rests on it, ticked, with the next one open under it, until
 * the next room is finished. Done steps stay in the plan where they were.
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
    val justDone: Int? = null,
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
        get() = if (room != null || mode == Mode.Min) null else focus?.let(::step) ?: current

    /** The room you'd walk into next: in the step you're on. */
    val nextRoom get() = current?.let(::hereIn)

    fun mark(r: Room): MapMark {
        if (mode == Mode.Min) {
            val n = openJobs(r.code)
            return if (r.mine && n > 0) MapMark.Count(n, r.code == nextRoom) else MapMark.None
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
        val s0 = current
        // minimised: your rooms with something to do in the building you're next in
        if (mode == Mode.Min && s0 != null) {
            val inBuilding = farm.roomsIn(s0.building)
            return inBuilding.filter { it.mine && openJobs(it.code) > 0 }.ifEmpty { inBuilding }.map { it.code }
        }
        focus?.let { return step(it).rooms }
        val s = current ?: return emptyList()
        return if (s.byTask) listOfNotNull(hereIn(s)) else s.rooms.filter { !roomDone(s, it) }
    }

    // ---------- events ----------

    /** Follow the plan: the drawer at half, the next step open. A new day starts here. */
    fun follow(): Home {
        val s = current
        return copy(mode = Mode.Plan, focus = s?.n, open = setOfNotNull(s?.n), room = null, justDone = null)
    }

    /** Minimise: the plan to its bar, still followed, so you can look around the map. */
    fun minimise() = copy(mode = Mode.Min, justDone = null)

    /** The bar tapped (or swiped up): the plan as you left it. */
    fun restore() = copy(mode = Mode.Plan)

    /** A step opens in place, or closes. */
    fun toggle(n: Int): Home = if (n in open) {
        val left = open - n
        copy(open = left, focus = if (focus == n) left.lastOrNull() else focus)
    } else copy(open = open + n, focus = n)

    /**
     * The drawer has two stops. Down: a room's page closes; the plan minimises. Up: the bar opens the plan again.
     */
    fun pull(up: Boolean): Home = when {
        room != null -> if (up) this else leaveRoom()
        mode == Mode.Min -> if (up) restore() else this
        else -> if (up) this else minimise()
    }

    /** A room's page, over the plan or the bar. */
    fun openRoom(code: String) = copy(room = code)

    /** ✕ on a room's page: back to the plan, or the bar, as you left it. */
    fun leaveRoom() = copy(room = null)

    /**
     * A room finished for a step. A finished step closes and stays where it is, ticked; the plan rests on it with the
     * next step open under it ([justDone]) until the next room is finished. From a room's page you go back.
     */
    fun finish(n: Int, code: String): Home {
        var d = copy(done = done + Visit(n, code), justDone = null)
        if (d.stepDone(step(n))) {
            val next = d.current
            d = d.copy(open = d.open - n + setOfNotNull(next?.n), focus = next?.n, justDone = n)
        }
        return if (d.room != null) d.leaveRoom() else d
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
