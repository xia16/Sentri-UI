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

    /** The day's plan, in order. Every step sits in one building; the plan walks building by building. */
    val steps: List<Step> by lazy {
        listOf(
            Step(
                1, Grouping.ByTask, FB, listOf("F3", "F4", "F5", "F6"), "Morning check", Mark.Check, Area.Routine,
                "From 06:30"
            ),
            Step(2, Grouping.ByRoom, FB, listOf("F5", "F4", "F6"), jobs = mapOf(
                "F5" to listOf(
                    job(Mark.Wean, Area.Production, "Wean", "11 sows · 128 piglets"),
                    job(Mark.Treat, Area.Health, "Treat", "2 sows · Amoxicillin")
                ),
                "F4" to listOf(job(Mark.Treat, Area.Health, "Amoxicillin", "Dose 2 · 4 pigs")),
                "F6" to listOf(
                    job(Mark.Farrow, Area.Production, "Farrowing watch", "9 of 12 farrowed"),
                    job(Mark.Piglets, Area.Production, "Piglet processing", "6 litters"),
                    job(Mark.Treat, Area.Health, "Amoxicillin", "Dose 1 · 1 sow"),
                    job(Mark.Foster, Area.Production, "Fostering", "Even out litters"),
                    job(Mark.Health, Area.Health, "Sow check", "After farrowing"),
                ),
            )),
            Step(
                3, Grouping.ByTask, GB, listOf("S1", "G1", "G2"), "Heat check", Mark.Heat, Area.Production,
                "From 08:00"
            ),
            Step(4, Grouping.ByRoom, "Nursery", listOf("N3", "N6"), jobs = mapOf(
                "N3" to listOf(job(Mark.Treat, Area.Health, "Amoxicillin", "Dose 2 · 2 pigs")),
                "N6" to listOf(
                    job(Mark.Wash, Area.Routine, "Wash", "Soak, wash, dry", "13:00"),
                    job(Mark.Arrive, Area.Production, "Ready for arrivals", "Lamps, feeders")
                ),
            )),
            Step(
                5, Grouping.ByTask, FB, listOf("F6", "F5", "F4", "F3"), "Afternoon check", Mark.Check, Area.Routine,
                "From 14:00"
            ),
            Step(6, Grouping.ByRoom, "Quarantine", listOf("Q1"), detail = "Last, for biosecurity", jobs = mapOf(
                "Q1" to listOf(job(Mark.Health, Area.Health, "Health check", "12 new gilts")),
            )),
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
    fun day() = Home.newDay(farm, steps, states, morning)

    /**
     * The same moments the canvas board shows, for screenshots and for trying things out:
     * "" a new day on the plan; "min" the plan minimised; "open:N" step N opened ahead; "open:N:K" on step N with K
     * of its rooms done; "done:N" steps up to N just finished; "end" the day done; "room:CODE" a room's page.
     * Add ":min" for the plan minimised. (Pinched all the way out is the screen's to do, not the day's.)
     */
    fun day(moment: String): Home {
        val min = moment.endsWith(":min")
        val m = moment.removeSuffix(":min")
        var done = morning
        fun finish(ns: List<Int>) {
            ns.forEach { n -> done = done + steps.first { it.n == n }.rooms.map { Visit(n, it) } }
        }
        var home: Home
        when {
            m.startsWith("open:") -> {
                val p = m.removePrefix("open:").split(":").map(String::toInt)
                if (p.size > 1) {
                    finish(steps.filter { it.n < p[0] }.map { it.n })
                    done = done + steps.first { it.n == p[0] }.rooms.take(p[1]).map { Visit(p[0], it) }
                }
                home = Home(farm, steps, states, done, open = setOf(p[0]), focus = p[0])
            }
            m.startsWith("done:") -> {
                val n = m.removePrefix("done:").toInt()
                finish(steps.filter { it.n <= n }.map { it.n })
                home = Home.newDay(farm, steps, states, done).copy(justDone = n)
            }
            m == "end" -> {
                finish(steps.map { it.n })
                home = Home.newDay(farm, steps, states, done)
            }
            else -> home = Home.newDay(farm, steps, states, done)
        }
        if (m.startsWith("room:")) home = home.openRoom(m.removePrefix("room:"))
        return if (min || m == "min") home.minimise() else home
    }
}
