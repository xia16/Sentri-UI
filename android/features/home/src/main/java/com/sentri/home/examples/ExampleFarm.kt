package com.sentri.home.examples

import com.sentri.home.model.Area
import com.sentri.home.model.Batch
import com.sentri.home.model.Box
import com.sentri.home.model.Building
import com.sentri.home.model.Checkin
import com.sentri.home.model.Decor
import com.sentri.home.model.Farm
import com.sentri.home.model.Grouping
import com.sentri.home.model.Home
import com.sentri.home.model.Job
import com.sentri.home.model.Kind
import com.sentri.home.model.Mark
import com.sentri.home.model.Person
import com.sentri.home.model.Room
import com.sentri.home.model.RoomState
import com.sentri.home.model.Step
import com.sentri.home.model.TaskCount
import com.sentri.home.model.TaskHere
import com.sentri.home.model.Tier
import com.sentri.home.model.Visit

/**
 * A made-up farm, bigger than one barn: five buildings of different shapes and sizes, 42 rooms, seven people, and a
 * day's plan of six steps. Stands in until the layout comes from the console and the plan from the scheduler.
 * The same farm and day as the canvas prototype (board HomeThirdDrawer), so the two can be compared phone by phone.
 */
object ExampleFarm {
    private const val FB = "Farrowing building 2"  // a long name on purpose: the overflow case
    private const val GB = "Gestation barn"
    private val mine = setOf("F3", "F4", "F5", "F6", "S1", "G1", "G2", "N3", "N6", "Q1")

    /** Everyone else working in each room today. Some of your own rooms have someone with you (F5, G1, N3). */
    private val people: Map<String, List<Person>> = buildMap<String, MutableList<Person>> {
        fun put(codes: String, p: String) = codes.split(" ").forEach { getOrPut(it) { mutableListOf() } += Person(p) }
        put("F1 F2 F7 F8 F5", "MW")
        put("F9 F10 F11 F12 F13 F14 F15", "TK")
        put("S2 G3 G1", "JM")
        put("N1 N2 N4 N5 N7", "PK")
        put("N3 N5", "LN")
        put("FN1 FN2 FN3 FN4", "AT")
        put("FN2 FN4", "RS")
    }

    val farm: Farm by lazy {
        val rooms = mutableListOf<Room>()
        fun room(code: String, name: String, kind: Kind, b: String, box: Box, about: String) =
            rooms.add(Room(code, name, kind, b, box, about, code in mine, people[code].orEmpty()))
        // Farrowing: tall and narrow, two rows of eight off a middle corridor
        for (i in 0 until 8) {
            val n = i + 1
            val m = i + 9
            room("F$n", "Farrowing $n", Kind.Farrowing, FB, Box(8f, 8f + i * 96, 84f, 90f),
                if (n == 6) "B44 · Farrowing · 1d" else "B${38 + n} · Lactating · ${30 - 3 * n}d")
            room("F$m", "Farrowing $m", Kind.Farrowing, FB, Box(108f, 8f + i * 96, 84f, 90f),
                if (m == 16) Room.EMPTY else "B${38 + m} · Lactating · ${40 - 2 * i}d")
        }
        // Gestation barn: wide, two rows of rooms of different sizes
        room("S1", "Service 1", Kind.Service, GB, Box(268f, 8f, 140f, 110f), "B47 · Service · 4d")
        room("S2", "Service 2", Kind.Service, GB, Box(414f, 8f, 140f, 110f), "B48 · Service · 1d")
        room("G1", "Gestation 1", Kind.Gestation, GB, Box(560f, 8f, 292f, 110f), "B44 · Gestating · 38d")
        room("G2", "Gestation 2", Kind.Gestation, GB, Box(268f, 132f, 290f, 110f), "B45 · Gestating · 31d")
        room("G3", "Gestation 3", Kind.Gestation, GB, Box(562f, 132f, 290f, 110f), "B46 · Gestating · 24d")
        // Quarantine: small, apart
        room("Q1", "Quarantine 1", Kind.Quarantine, "Quarantine", Box(948f, 8f, 144f, 110f), "12 gilts · 9d")
        room("Q2", "Quarantine 2", Kind.Quarantine, "Quarantine", Box(948f, 132f, 144f, 110f), Room.EMPTY)
        // Nursery: two rows of four
        for (i in 0 until 4) {
            room(
                "N${i + 1}", "Nursery ${i + 1}", Kind.Nursery, "Nursery", Box(268f + i * 88, 318f, 84f, 140f),
                "B${30 + i} · Nursery · ${6 + 4 * i}d"
            )
            val k = i + 5
            room("N$k", "Nursery $k", Kind.Nursery, "Nursery", Box(268f + i * 88, 474f, 84f, 140f),
                if (k == 6 || k == 8) Room.EMPTY else "B${34 + i} · Nursery · ${20 + 3 * i}d")
        }
        // Finisher barn: big rooms, two by three
        for (r in 0 until 3) for (c in 0 until 2) {
            val n = r * 2 + c + 1
            room("FN$n", "Finisher $n", Kind.Finisher, "Finisher barn", Box(688f + c * 208, 318f + r * 146, 196f, 140f),
                if (n >= 5) Room.EMPTY else "B${20 + n} · Finishing · ${60 + 8 * n}d")
        }
        val buildings = listOf(
            Building(FB, Box(0f, 0f, 200f, 780f)),
            Building(GB, Box(260f, 0f, 600f, 250f)),
            Building("Quarantine", Box(940f, 0f, 160f, 250f)),
            Building("Nursery", Box(260f, 310f, 364f, 312f)),
            Building("Finisher barn", Box(680f, 310f, 420f, 448f)),
        )
        val decor = mutableListOf<Decor>()
        for (r in -2..3) for (c in -2..4) {
            val b = Box(-640f + c * 420, -820f + r * 420, 400f, 400f)
            val overlaps = b.right > -60f && b.x < 1160f && b.bottom > -60f && b.y < 840f
            if (!overlaps) decor += Decor.Field(b, (r + c) % 2 == 0)
        }
        listOf(230f to 40f, 232f to 160f, 228f to 300f, 236f to 520f, 230f to 700f, 650f to 290f, 655f to 660f,
            916f to 60f, 920f to 200f, 900f to 280f, -30f to 120f, -36f to 460f, -28f to 720f, 1130f to 120f,
            1128f to 420f, 1134f to 700f, 420f to 690f, 560f to 700f)
            .forEachIndexed { i, (x, y) -> decor += Decor.Tree(x, y, 11f + (i * 7) % 8) }
        Farm("Hillside Farm", buildings, rooms, decor)
    }

    private fun job(m: Mark, a: Area, name: String, detail: String, at: String = "") = Job(m, a, name, detail, at)

    /**
     * The day's plan, in order. Every step sits in one building; the plan walks building by building. Farrowing watch
     * and Heat check run over days (day 3 of 6, day 2 of 5); Heat check is done twice today, each round its own step.
     * [last]: the heat check's last day.
     */
    private fun plan(last: Boolean): List<Step> {
        val hc = if (last) 5 to 5 else 2 to 5
        return listOf(
            Step(
                1, Grouping.ByTask, FB, listOf("F3", "F4", "F5", "F6"), "Morning check", Mark.Check, Area.Routine,
                "06:30", unit = "pens", at = "06:30"
            ),
            Step(
                2, Grouping.ByTask, FB, listOf("F6"), "Farrowing watch", Mark.Farrow, Area.Production, unit = "sows",
                window = 3 to 6, at = "08:00"
            ),
            Step(3, Grouping.ByRoom, FB, listOf("F5", "F4"), jobs = mapOf(
                "F5" to listOf(
                    job(Mark.Wean, Area.Production, "Wean", "11 sows · 128 piglets"),
                    job(Mark.Treat, Area.Health, "Treat", "2 sows · Amoxicillin")
                ),
                "F4" to listOf(job(Mark.Treat, Area.Health, "Amoxicillin", "Dose 2 · 4 pigs")),
            )),
            Step(
                4, Grouping.ByTask, GB, listOf("S1", "G1", "G2"), "Heat check", Mark.Heat, Area.Production,
                unit = "sows", window = hc, round = 1, at = "08:30"
            ),
            Step(5, Grouping.ByRoom, "Nursery", listOf("N3", "N6"), jobs = mapOf(
                "N3" to listOf(job(Mark.Treat, Area.Health, "Amoxicillin", "Dose 2 · 2 pigs")),
                "N6" to listOf(
                    job(Mark.Wash, Area.Routine, "Wash", "Soak, wash, dry", "13:00"),
                    job(Mark.Arrive, Area.Production, "Ready for arrivals", "Lamps, feeders")
                ),
            )),
            Step(
                6, Grouping.ByTask, GB, listOf("S1", "G1"), "Heat check", Mark.Heat, Area.Production, unit = "sows",
                window = hc, round = 2, at = "14:00"
            ),
            Step(
                7, Grouping.ByTask, FB, listOf("F6", "F5", "F4", "F3"), "Afternoon check", Mark.Check, Area.Routine,
                "15:00", unit = "pens", at = "15:00"
            ),
            Step(8, Grouping.ByRoom, "Quarantine", listOf("Q1"), detail = "Last, for biosecurity", jobs = mapOf(
                "Q1" to listOf(job(Mark.Health, Area.Health, "Health check", "12 new gilts")),
            )),
        )
    }

    val steps: List<Step> by lazy { plan(last = false) }

    /** What each task has in each room: the round's size and progress, and what's there now (urgent first). */
    val tasks: Map<Int, Map<String, TaskHere>> by lazy {
        fun pens(n: Int, treat: Int, eye: Int, checked: Int = 0) = TaskHere(
            n, listOfNotNull(
                TaskCount(Tier.Urgent, treat, "to treat").takeIf { treat > 0 },
                TaskCount(Tier.Watch, eye, "monitoring").takeIf { eye > 0 }), checked
        )
        fun c(t: Tier, n: Int, w: String) = TaskCount(t, n, w)
        mapOf(
            1 to mapOf("F3" to pens(24, 0, 0), "F4" to pens(20, 2, 3, 10), "F5" to pens(22, 1, 0), "F6" to pens(12, 0, 2)),
            2 to mapOf("F6" to TaskHere(3, listOf(c(Tier.Urgent, 1, "overdue"), c(Tier.Now, 2, "due"), c(Tier.Done, 9, "farrowed")))),
            4 to mapOf(
                "S1" to TaskHere(9, listOf(c(Tier.Now, 9, "to check"), c(Tier.Done, 3, "in heat"))),
                "G1" to TaskHere(4, listOf(c(Tier.Now, 2, "to check"), c(Tier.Watch, 1, "signs"), c(Tier.Done, 4, "in heat")), 2),
                "G2" to TaskHere(1, listOf(c(Tier.Now, 1, "to check"), c(Tier.Done, 8, "in heat")), after = "All 9 in heat"),
            ),
            6 to mapOf(
                "S1" to TaskHere(7, listOf(c(Tier.Now, 7, "to check"), c(Tier.Watch, 2, "signs"), c(Tier.Done, 3, "in heat"))),
                "G1" to TaskHere(4, listOf(c(Tier.Now, 3, "to check"), c(Tier.Watch, 1, "signs"), c(Tier.Done, 5, "in heat"))),
            ),
            7 to mapOf("F6" to pens(12, 0, 2), "F5" to pens(22, 1, 0), "F4" to pens(20, 2, 3), "F3" to pens(24, 0, 0)),
        )
    }

    /** What the check-in has recorded per room, in [Checkin] order. F3 has nothing; F4 a little of everything. */
    private val recorded = mapOf(
        "F3" to listOf(0, 0, 0, 0, 0, 0), "F4" to listOf(2, 3, 1, 1, 0, 0), "F5" to listOf(1, 0, 0, 0, 1, 0),
        "F6" to listOf(0, 2, 0, 0, 0, 0), "S1" to listOf(0, 0, 0, 0, 0, 0), "G1" to listOf(1, 0, 2, 0, 0, 0),
        "G2" to listOf(0, 0, 0, 0, 0, 0), "N3" to listOf(3, 1, 0, 0, 0, 1), "N6" to listOf(0, 0, 0, 0, 0, 0),
        "Q1" to listOf(0, 4, 1, 0, 0, 0),
    )

    /** A second batch in a room: Farrowing 4 holds two. */
    private val extraBatch = mapOf("F4" to Batch("B37", "Lactating", 19))

    /** Each room now: made up from its code until the check-in's records come in. */
    val states: Map<String, RoomState> by lazy {
        farm.rooms.associate { r ->
            val h = r.code.sumOf { it.code }
            val n = recorded[r.code] ?: listOf(if (h % 3 == 2) 1 else 0, if (h % 4 == 1) 2 else 0, h % 2, 0, 0, 0)
            val parts = r.about.split(" · ")
            val batches = when {
                r.empty -> emptyList()
                parts[0].matches(Regex("B\\d+")) -> listOf(Batch(parts[0], parts[1], parts[2].trimEnd('d').toInt()))
                else -> listOf(Batch("", r.kind.name, parts[1].trimEnd('d').toInt()))
            }
            r.code to RoomState(
                Checkin.entries.zip(n).toMap(),
                listOf("${22 + h % 4} °C", "RH ${55 + h % 8}%", "NH₃ ${4 + h % 5} ppm"),
                batches + listOfNotNull(extraBatch[r.code]?.takeIf { batches.isNotEmpty() }),
            )
        }
    }

    /** 07:40: the morning check done. */
    private val morning by lazy { steps.first().rooms.map { Visit(1, it) }.toSet() }

    /** The day as it stands at 07:40, opened on the plan. */
    fun day() = Home.newDay(farm, steps, states, morning, tasks)

    /**
     * The same moments the canvas board shows, for screenshots and for trying things out:
     * "" a new day on the plan; "dawn[:CODE]" the morning check still on (swiped to CODE); "open:N" step N picked
     * (skipping ahead); "open:N:K" on step N with K of its rooms done; "swipe:N:CODE" swiped to a room; "fin:N:CODE"
     * one room of step N done; "done:N" steps up to N just finished; "did:N" step N done out of order; "free" free
     * flow (the open step closed); "end" the day done; "room:CODE" a room's page. Add ":min" for the plan lowered;
     * start with "last/" for the heat check's last day.
     */
    fun day(moment: String): Home {
        val lastDay = moment.startsWith("last/")
        val min = moment.endsWith(":min")
        val m = moment.removePrefix("last/").removeSuffix(":min")
        val plan = if (lastDay) plan(last = true) else steps
        val p = m.split(":")
        var done = if (p[0] == "dawn") emptySet() else morning
        fun finish(ns: List<Int>) {
            ns.forEach { n -> done = done + plan.first { it.n == n }.rooms.map { Visit(n, it) } }
        }
        fun before(n: Int) = finish(plan.filter { it.n < n }.map { it.n })
        val base = { Home(farm, plan, states, done, tasks = tasks) }
        var home: Home = when (p[0]) {
            "open" -> {
                if (p.size > 2) {
                    before(p[1].toInt())
                    done = done + plan.first { it.n == p[1].toInt() }.rooms.take(p[2].toInt()).map { Visit(p[1].toInt(), it) }
                }
                base().pick(p[1].toInt())
            }
            "swipe" -> base().pick(p[1].toInt()).swipeTo(p[2])
            "fin" -> {
                before(p[1].toInt())
                done = done + Visit(p[1].toInt(), p[2])
                base().pick(p[1].toInt()).swipeTo(p[2])
            }
            "done" -> {
                finish(plan.filter { it.n <= p[1].toInt() }.map { it.n })
                base().follow().copy(justDone = p[1].toInt())
            }
            "did" -> {
                finish(listOf(p[1].toInt()))
                base().let { h -> h.nextAfter(p[1].toInt())?.let { h.pick(it.n) } ?: h.follow() }.copy(justDone = p[1].toInt())
            }
            "end" -> {
                finish(plan.map { it.n })
                base().follow()
            }
            "dawn" -> base().follow().let { h -> if (p.size > 1) h.swipeTo(p[1]) else h }
            "free" -> base().follow().let { h -> h.toggle(h.focus!!) }
            else -> base().follow()
        }
        if (p[0] == "room") home = home.openRoom(p[1])
        return if (min || m == "min") home.minimise() else home
    }
}
