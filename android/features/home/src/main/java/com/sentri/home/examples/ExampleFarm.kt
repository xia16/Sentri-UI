package com.sentri.home.examples

import com.sentri.home.model.Area
import com.sentri.home.model.Box
import com.sentri.home.model.Building
import com.sentri.home.model.Day
import com.sentri.home.model.Decor
import com.sentri.home.model.Farm
import com.sentri.home.model.Grouping
import com.sentri.home.model.Job
import com.sentri.home.model.Kind
import com.sentri.home.model.Mark
import com.sentri.home.model.Person
import com.sentri.home.model.Room
import com.sentri.home.model.Step

/**
 * A made-up farm, bigger than one barn: five buildings of different shapes and sizes, 42 rooms, five people.
 * Stands in until the farm's layout comes from the console.
 */
object ExampleFarm {
    val MW = Person("MW")
    val JM = Person("JM")
    val PK = Person("PK")
    val AT = Person("AT")

    private val mine = setOf("F3", "F4", "F5", "F6", "S1", "G1", "G2", "N3", "N6", "Q1")

    private fun room(code: String, name: String, kind: Kind, b: String, box: Box, about: String, worker: Person?) =
        Room(code, name, code, kind, b, box, about, code in mine, if (code in mine) null else worker)

    val farm: Farm by lazy {
        val rooms = mutableListOf<Room>()
        // Farrowing barn: tall and narrow, two rows of eight off a middle corridor
        for (i in 0 until 8) {
            val n = i + 1
            rooms += room("F$n", "Farrowing $n", Kind.Farrowing, "Farrowing barn", Box(8f, 8f + i * 96, 84f, 90f),
                "B${38 + n} · Lactating · ${30 - 3 * n}d", MW)
            val m = i + 9
            rooms += room("F$m", "Farrowing $m", Kind.Farrowing, "Farrowing barn", Box(108f, 8f + i * 96, 84f, 90f),
                if (m == 16) "Empty" else "B${38 + m} · Lactating · ${40 - 2 * i}d", if (m == 16) null else MW)
        }
        // Gestation barn: wide, two rows of rooms of different sizes
        val g = "Gestation barn"
        rooms += room("S1", "Service 1", Kind.Service, g, Box(268f, 8f, 140f, 110f), "B47 · Service · 4d", JM)
        rooms += room("S2", "Service 2", Kind.Service, g, Box(414f, 8f, 140f, 110f), "B48 · Service · 1d", JM)
        rooms += room("G1", "Gestation 1", Kind.Gestation, g, Box(560f, 8f, 292f, 110f), "B44 · Gestating · 38d", JM)
        rooms += room("G2", "Gestation 2", Kind.Gestation, g, Box(268f, 132f, 290f, 110f), "B45 · Gestating · 31d", JM)
        rooms += room("G3", "Gestation 3", Kind.Gestation, g, Box(562f, 132f, 290f, 110f), "B46 · Gestating · 24d", JM)
        // Quarantine: small, apart
        rooms += room("Q1", "Quarantine 1", Kind.Quarantine, "Quarantine", Box(948f, 8f, 144f, 110f), "12 gilts · 9d", null)
        rooms += room("Q2", "Quarantine 2", Kind.Quarantine, "Quarantine", Box(948f, 132f, 144f, 110f), "Empty", null)
        // Nursery: two rows of four
        for (i in 0 until 4) {
            rooms += room("N${i + 1}", "Nursery ${i + 1}", Kind.Nursery, "Nursery", Box(268f + i * 88, 318f, 84f, 140f),
                "B${30 + i} · Nursery · ${6 + 4 * i}d", PK)
            rooms += room("N${i + 5}", "Nursery ${i + 5}", Kind.Nursery, "Nursery", Box(268f + i * 88, 474f, 84f, 140f),
                if (i + 5 == 6 || i + 5 == 8) "Empty" else "B${34 + i} · Nursery · ${20 + 3 * i}d", if (i + 5 == 8) null else PK)
        }
        // Finisher barn: big rooms, two by three
        for (r in 0 until 3) for (c in 0 until 2) {
            val n = r * 2 + c + 1
            rooms += room("FN$n", "Finisher $n", Kind.Finisher, "Finisher barn", Box(688f + c * 208, 318f + r * 146, 196f, 140f),
                if (n >= 5) "Empty" else "B${20 + n} · Finishing · ${60 + 8 * n}d", if (n >= 5) null else AT)
        }
        val buildings = listOf(
            Building("Farrowing barn", Box(0f, 0f, 200f, 780f), listOf("Farrowing")),
            Building(g, Box(260f, 0f, 600f, 250f), listOf("Service", "Gestation")),
            Building("Quarantine", Box(940f, 0f, 160f, 250f), listOf("Quarantine")),
            Building("Nursery", Box(260f, 310f, 364f, 312f), listOf("Nursery")),
            Building("Finisher barn", Box(680f, 310f, 420f, 448f), listOf("Finisher")),
        )
        val decor = mutableListOf<Decor>()
        for (r in -2..3) for (c in -2..4) {
            val b = Box(-640f + c * 420, -820f + r * 420, 400f, 400f)
            val farm = Box(-60f, -60f, 1220f, 900f)
            val overlaps = b.right > farm.x && b.x < farm.right && b.bottom > farm.y && b.y < farm.bottom
            if (!overlaps) decor += Decor.Field(b, (r + c) % 2 == 0)
        }
        listOf(230f to 40f, 232f to 160f, 228f to 300f, 236f to 520f, 230f to 700f, 650f to 290f, 655f to 660f,
            916f to 60f, 920f to 200f, 900f to 280f, -30f to 120f, -36f to 460f, -28f to 720f, 1130f to 120f,
            1128f to 420f, 1134f to 700f, 420f to 690f, 560f to 700f)
            .forEachIndexed { i, (x, y) -> decor += Decor.Tree(x, y, 11f + (i * 7) % 8) }
        Farm(buildings, rooms, decor)
    }

    val steps = listOf(
        Step(1, Grouping.ByTask, "Morning check", Mark.Check, Area.Routine, "From 06:30",
            listOf("F3", "F4", "F5", "F6"), listOf(Job(Mark.Check, Area.Routine, "Morning check", "Every sow up, fed, drinking"))),
        Step(2, Grouping.ByRoom, "Farrowing 5", Mark.Wean, Area.Production, "B43 · Lactating · 15d", listOf("F5"),
            listOf(Job(Mark.Wean, Area.Production, "Wean", "11 sows · 128 piglets"),
                Job(Mark.Treat, Area.Health, "Treat", "2 sows · Amoxicillin"),
                Job(Mark.Water, Area.Routine, "Water check", "Drinkers in every pen"))),
        Step(3, Grouping.ByTask, "Heat check", Mark.Heat, Area.Production, "From 08:00",
            listOf("S1", "G1", "G2"), listOf(Job(Mark.Heat, Area.Production, "Heat check", "Back-pressure test"))),
        Step(4, Grouping.ByTask, "Amoxicillin", Mark.Treat, Area.Health, "Dose 2 · 6 pigs",
            listOf("F4", "N3"), listOf(Job(Mark.Treat, Area.Health, "Amoxicillin", "Dose 2"))),
        Step(5, Grouping.ByRoom, "Nursery 6", Mark.Wash, Area.Routine, "Empty · arrivals tomorrow", listOf("N6"),
            listOf(Job(Mark.Wash, Area.Routine, "Wash", "Soak, wash, dry"),
                Job(Mark.Arrive, Area.Production, "Ready for arrivals", "Heat lamps, feeders, water"))),
        Step(6, Grouping.ByTask, "Afternoon check", Mark.Check, Area.Routine, "From 14:00",
            listOf("F6", "F5", "F4", "F3"), listOf(Job(Mark.Check, Area.Routine, "Afternoon check", "Every sow up, fed, drinking"))),
        Step(7, Grouping.ByRoom, "Quarantine 1", Mark.Health, Area.Health, "Last today: biosecurity", listOf("Q1"),
            listOf(Job(Mark.Health, Area.Health, "Health check", "12 new gilts"),
                Job(Mark.Feed, Area.Routine, "Feed", "Gilt developer"))),
    )

    /** The day as it stands at 07:40: the morning check done. */
    fun day() = Day(farm, steps, finished = mapOf(1 to setOf("F3", "F4", "F5", "F6")))
}
