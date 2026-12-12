package com.sentri.home.model

/**
 * The daily plan up at half, or lowered to a bar. Lowering only gives the map the screen: the step, its numbers and
 * the room in view stay as they were. A tap on the bar raises the plan as it was.
 */
enum class Mode { Plan, Min }

/** What a room shows on the map. */
sealed interface MapMark {
    data object None : MapMark
    /** Free flow: how many jobs the room still has today. Small rooms (or the farm view) show a dot instead. */
    data class Count(val jobs: Int) : MapMark
    /**
     * The step picked: the room's place within it (1, 2, 3); [Stage.Now] = the room in view (its card in the middle of
     * the row), blue and ringed. Steps themselves are never numbered.
     */
    data class Order(val n: Int, val at: Stage) : MapMark
}

/**
 * Where the map rests: [rooms] framed, as close as fits; or, once you've swiped to a room, [centre] on that room at
 * the zoom that frames [rooms]. Empty rooms: the whole farm (the day done).
 */
data class Aim(val rooms: List<String>, val centre: String? = null)

/**
 * The whole of Home's state. Progress is [done]: one [Visit] per room finished in a step. A room's page ([room])
 * opens over the plan (or over the bar).
 *
 * [focus]: the step the plan has open (one at a time) and the map shows. Tap any step to pick it: people don't always
 * go in order. [on]: the step you're on (its Start is green): the last one picked that isn't done. [at]: the room in
 * view in the step's row of cards; [swiped]: the map sits on that room rather than the whole step.
 * No step picked ([focus] null, the day not done) is free flow: any room in any order, the map showing each of your
 * rooms with work and how much. Close the open step to get there; pick a step to follow the plan again.
 * [justDone]: a step just finished; the plan rests on it with the next one open under it, until the next room.
 * [tasks]: what each task step has in each of its rooms ([TaskHere]), when known.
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
    val on: Int? = null,
    val at: String? = null,
    val swiped: Boolean = false,
    val justDone: Int? = null,
    val tasks: Map<Int, Map<String, TaskHere>> = emptyMap(),
) {
    init {
        require(steps.map { it.n }.distinct().size == steps.size) { "every step has its own number" }
    }

    fun step(n: Int) = steps.first { it.n == n }
    fun stateOf(room: String) = states[room] ?: RoomState()
    fun taskIn(s: Step, room: String) = tasks[s.n]?.get(room)
    fun roomDone(s: Step, room: String) = Visit(s.n, room) in done
    fun stepDone(s: Step) = s.rooms.all { roomDone(s, it) }
    /** The first step not finished. Null once the day is done. */
    val current get() = steps.firstOrNull { !stepDone(it) }
    /** The step you're on: the last one you picked that isn't done, else the first not done. */
    val working get() = on?.let(::step)?.takeUnless(::stepDone) ?: current
    /** Inside a step: the first room not finished, in walking order. */
    fun hereIn(s: Step) = s.rooms.firstOrNull { !roomDone(s, it) }
    /** After a step: the next not done after it in the day's order, else the first one skipped. */
    fun nextAfter(n: Int) = steps.firstOrNull { it.n > n && !stepDone(it) } ?: current
    /** After a room: the next not done after it in the step's order, else the first one skipped. */
    fun nextRoom(s: Step, code: String) =
        s.rooms.drop(s.rooms.indexOf(code) + 1).firstOrNull { !roomDone(s, it) } ?: hereIn(s)
    fun stage(s: Step) = when {
        stepDone(s) -> Stage.Done
        s == working -> Stage.Now
        else -> Stage.Later
    }
    /** The steps that come to a room today, in the plan's order. */
    fun stepsIn(room: String) = steps.filter { room in it.rooms }
    /** How many jobs a room still has today, across the plan: a step by task counts one; room jobs count each job. */
    fun openJobs(room: String) = stepsIn(room).filter { !roomDone(it, room) }.sumOf { it.jobsIn(room) }
    /** Free flow: no step picked, and the day still has work. */
    val free get() = room == null && focus == null && current != null
    /** Your rooms with work left today. */
    val workRooms get() = farm.rooms.filter { it.mine && openJobs(it.code) > 0 }

    /** The plan, building by building: a new section wherever the building changes. */
    val sections: List<Section>
        get() = steps.fold(mutableListOf<Section>()) { out, s ->
            val last = out.lastOrNull()
            if (last?.building == s.building) out[out.lastIndex] = last.copy(steps = last.steps + s)
            else out += Section(s.building, listOf(s))
            out
        }

    /** The step whose rooms the map numbers: the one picked. None in free flow or with a room open. */
    val walk: Step? get() = if (room != null) null else focus?.let(::step)

    fun mark(r: Room): MapMark {
        if (free) return openJobs(r.code).let { if (r.mine && it > 0) MapMark.Count(it) else MapMark.None }
        val s = walk ?: return MapMark.None
        val i = s.rooms.indexOf(r.code)
        if (i < 0) return MapMark.None
        val stage = when {
            roomDone(s, r.code) -> Stage.Done
            r.code == at -> Stage.Now
            else -> Stage.Later
        }
        return MapMark.Order(i + 1, stage)
    }

    /** The room in view, ringed on the map. */
    fun inView(r: Room) = walk != null && r.code == at

    /** A step picked: its rooms stay, the rest fade. */
    fun faded(r: Room) = walk?.rooms?.contains(r.code) == false

    /** Who the map shows: nobody in free flow. */
    val showPeople get() = !free

    /** Where the map rests for what the drawer is about. */
    fun aim(): Aim {
        room?.let { return Aim(listOf(it)) }
        if (free) {
            val b = working!!.building
            return Aim(workRooms.filter { it.building == b }.ifEmpty { farm.roomsIn(b) }.map { it.code })
        }
        val s = walk ?: return Aim(emptyList())
        return Aim(s.rooms, if (swiped) at else null)
    }

    /** The building the map is on while it follows the drawer (the pill names it). */
    val aimBuilding: String?
        get() = room?.let { farm.room(it).building } ?: if (free) working?.building
        else walk?.let { s -> at?.takeIf { swiped }?.let { farm.room(it).building } ?: s.building }

    // ---------- what a tick means for a task that runs over days ----------

    private fun laterRound(s: Step, code: String) =
        steps.firstOrNull { it.n > s.n && it.title == s.title && code in it.rooms }
    private fun laterStep(s: Step) = steps.firstOrNull { it.n > s.n && it.title == s.title }

    /**
     * A room done for a task step: what the tick means and what comes next. Done is for this round, or today; the
     * task itself ends when its days are up, never from the plan. A room through with the task says so.
     */
    fun doneFor(s: Step, code: String): Pair<String, String> {
        taskIn(s, code)?.after?.let { return it to "Off the ${s.title.lowercase()} from tomorrow" }
        laterRound(s, code)?.let { return "Checked" to "Next round ${it.at}" }
        val w = s.window ?: return "Checked" to ""
        return "Checked" to
            if (w.first < w.second) "Back tomorrow, day ${w.first + 1}" else "Last ${s.title.lowercase()} of this batch"
    }

    /** A done step's line: "Round 1 done · next 14:00", "Done for today · back tomorrow", "Done · 4 rooms". */
    fun doneLine(s: Step): String {
        val r = laterStep(s)
        if (r != null && s.round != null) return "Round ${s.round} done · next ${r.at}"
        val w = s.window
        if (w != null) return if (w.first < w.second) "Done for today · back tomorrow" else "Done · that was the last day"
        return "Done · " + if (s.rooms.size == 1) "1 room" else "${s.rooms.size} rooms"
    }

    // ---------- events ----------

    /** Follow the plan: the drawer at half, the next step picked. A new day starts here. */
    fun follow(): Home =
        current?.let { pick(it.n) } ?: copy(mode = Mode.Plan, room = null, focus = null, open = emptySet())

    /**
     * Pick a step, in any order: it opens (one at a time), becomes the step you're on unless it's done (a done one
     * opens for a look), and the map frames its rooms, the first to do in view.
     */
    fun pick(n: Int): Home {
        val s = step(n)
        return copy(
            mode = Mode.Plan, room = null, open = setOf(n), focus = n, at = hereIn(s) ?: s.rooms.first(),
            swiped = false, justDone = null, on = if (stepDone(s)) on else n,
        )
    }

    /** Close the open step: free flow, any room in any order. Tap a closed step: pick it. */
    fun toggle(n: Int): Home =
        if (n in open) copy(open = emptySet(), focus = null, swiped = false, justDone = null) else pick(n)

    /** A swipe along the step's row of cards settled on [code]: the room in view; the map moves to it. */
    fun swipeTo(code: String) = if (code == at && swiped) this else copy(at = code, swiped = true)

    /** Lower the plan to its bar. Nothing else changes. */
    fun minimise() = copy(mode = Mode.Min)

    /** The bar tapped (or swiped up): the plan as you left it. */
    fun restore() = copy(mode = Mode.Plan)

    /** The drawer has two stops. Down: a room's page closes; the plan lowers. Up: the bar raises the plan again. */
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
     * A room finished for a step. The next room not done in that step slides into view, the map with it. A finished
     * step stays where it is, ticked; the plan rests on it ([justDone]) with the next step not done after it open
     * under it (skipped ones come round again). In free flow you stay free. From a room's page you go back.
     */
    fun finish(n: Int, code: String): Home {
        val s = step(n)
        var d = copy(done = done + Visit(n, code), justDone = null)
        when {
            focus == null -> if (d.stepDone(s) && on == n) d = d.copy(on = d.nextAfter(n)?.n)
            d.stepDone(s) -> {
                val nx = d.nextAfter(n)
                d = d.copy(
                    open = setOfNotNull(nx?.n), on = nx?.n, focus = nx?.n, at = nx?.let(d::hereIn), swiped = false,
                    justDone = n,
                )
            }
            focus == n -> d = d.copy(at = d.nextRoom(s, code), swiped = true)
        }
        return if (d.room != null) d.leaveRoom() else d
    }

    companion object {
        /** A new day: the plan, the next step picked. */
        fun newDay(
            farm: Farm,
            steps: List<Step>,
            states: Map<String, RoomState> = emptyMap(),
            done: Set<Visit> = emptySet(),
            tasks: Map<Int, Map<String, TaskHere>> = emptyMap(),
        ) = Home(farm, steps, states, done, tasks = tasks).follow()
    }
}
