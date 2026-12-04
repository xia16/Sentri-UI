package com.sentri.heatcheck.model

import com.sentri.heatcheck.examples.exampleRoom
import com.sentri.heatcheck.ui.finding
import com.sentri.heatcheck.ui.scene
import org.junit.Assert.*
import org.junit.Test
import java.io.File

class RulesTest {
    private val assets = File("../heatcheck-examples/src/main/assets")
    private val loaded = (2..6).map { exampleRoom("gestation$it", File(assets, "gestation$it.json").readText()) }
    private val start = HeatCheck.start(loaded)
    private fun HeatCheck.room(n: Int) = copy(roomId = "gestation$n")
    private fun HeatCheck.spot(code: String, stall: Int? = null) = room.spot(room.place(code), stall)
    private fun HeatCheck.open(code: String, stall: Int? = null) = on(Event.Open(spot(code, stall)))
    private fun HeatCheck.times(n: Int, event: Event) = (1..n).fold(this) { s, _ -> s.on(event) }
    private fun HeatCheck.scan(id: String) = on(Event.Scan(sows[id]?.earTag ?: id))
    private fun HeatCheck.dueSow(code: String) = at(spot(code)).first(::isDue)
    private val oneAisle = start.room(3)

    @Test fun `totals match the canvas`() {
        assertEquals(59, start.left)
        assertEquals(5, start.inHeat)
    }

    // ---- walking
    @Test fun `a walk starts at the place you tapped`() = assertEquals("C16", start.open("C16").at?.place)

    @Test fun `at the end of a row you cross over and walk back down the other side`() {
        val last = oneAisle.room.row("A").size
        val end = oneAisle.open("A$last")
        assertFalse(end.turned)
        assertTrue((end.ahead as Ahead.To).turns)
        val over = end.on(Event.Next)
        assertEquals("B$last", over.at?.place)
        assertTrue(over.turned)
        assertEquals("B${last - 1}", over.on(Event.Next).at?.place)
        val undone = over.on(Event.Back)
        assertEquals("A$last", undone.at?.place)
        assertFalse(undone.turned)
    }

    @Test fun `turning round part way puts you at the sow across the aisle, heading back`() {
        val t = oneAisle.open("A10").times(3, Event.Next).on(Event.Turn)
        assertEquals("B13", t.at?.place)
        assertTrue(t.turned)
        assertEquals("B12", t.on(Event.Next).at?.place)
    }

    @Test fun `a whole lap passes every place once, then says the room is done`() {
        var s = oneAisle.open("A7")
        val seen = mutableListOf("A7")
        while (s.ahead is Ahead.To) {
            s = s.on(Event.Next)
            seen += s.at!!.place
        }
        assertEquals(oneAisle.room.places.map { it.code }.toSet(), seen.toSet())
        assertEquals(seen.size, seen.toSet().size)
        assertEquals(Ahead.Done, s.ahead)
        val home = s.on(Event.Next)
        assertTrue(home.home)
        assertEquals(0, home.left)
    }

    @Test fun `next means not in heat, and leaves sows outside the check alone`() {
        val g = start.open("C5")
        val due = g.sow!!
        assertTrue(start.isDue(due))
        assertEquals(Answer.No, g.on(Event.Next).answers[due.id])
        assertEquals(58, g.on(Event.Next).left)
        val out = start.open("C3")
        assertFalse(out.sow!!.inCheck)
        assertNull(out.on(Event.Next).answers[out.sow!!.id])
    }

    @Test fun `after one aisle comes the other if it has work`() {
        var s = start.open("C1")
        while (s.ahead is Ahead.To) s = s.on(Event.Next)
        assertEquals(Ahead.NextAisle(0), s.ahead)
    }

    @Test fun `recording the same answer again takes it back`() {
        val id = start.open("C16").sow!!.id
        val once = start.on(Event.Record(id, Answer.InHeat))
        assertEquals(58, once.left)
        assertEquals(6, once.inHeat)
        assertEquals(start.answers, once.on(Event.Record(id, Answer.InHeat)).answers)
    }

    @Test fun `the door you came in by is at the bottom`() {
        val in3 = start.on(Event.Enter("gestation3"))
        assertFalse(in3.turned)
        assertTrue(in3.on(Event.Enter("gestation2")).turned)
    }

    // ---- pens
    @Test fun `walking up to a pen with work in it opens it, and its end leads back to the aisle`() {
        var s = start.open("B1").on(Event.Close).on(Event.Open(start.spot("B5"))).on(Event.Turn)
        // heading down towards the pens
        s = start.open("A5").on(Event.Turn)
        var n = 0
        while (s.pen == null && n++ < 40) s = s.on(Event.Next)
        assertNotNull(s.pen)
        val pen = s.pen
        n = 0
        while (s.pen != null && n++ < 40) s = s.on(Event.Next)
        assertNull(s.pen)
        assertEquals(pen, s.aisleAt?.spot?.place)
        assertEquals(0, s.due(s.room, s.room.place(pen!!)))
    }

    @Test fun `inside a pen you go up one side, turn, and come down the other`() {
        val s = start.room(5).open("B1", 10)
        val over = s.on(Event.Next)
        assertEquals(20, over.at?.stall)
        assertTrue(over.penTurned)
        assertEquals(19, over.on(Event.Next).at?.stall)
    }

    @Test fun `a pen to your left has its far wall on your right`() {
        val b = start.room(5).room
        assertEquals(11, b.penStrip(b.place("A1")).left.first().stall)
        assertEquals(1, b.penStrip(b.place("B1")).left.first().stall)
    }

    @Test fun `a pen without stalls is its loose list`() {
        val s = start.open("A1")
        if (start.pigs(start.room.place("A1")) > 0) assertTrue(s.loose)
        assertTrue(start.open("A4").loose)
    }

    @Test fun `every number on the map is what is left, and gets to nothing`() {
        val b = start.room(5).room
        b.places.forEach { p ->
            assertEquals(
                start.due(b, p),
                start.where.filter { it.value.place == p.code && it.value.room == b.id }.keys.count {
                    start.isDue(start.sows.getValue(it))
                },
            )
        }
    }

    @Test fun `leaving the loose list passes all that are left in it, with one undo`() {
        val s = start.room(5).open("A1").on(Event.OpenLoose)
        val spot = s.spot("A1")
        val n = s.due(spot)
        assertTrue(n > 1)
        val one = s.at(spot).first(s::isDue).id
        val some = s.on(Event.Pick(one)).on(Event.RecordPicked(Answer.InHeat))
        assertEquals(n - 1, some.due(spot))
        val done = some.on(Event.Next)
        assertEquals(0, done.due(spot))
        assertEquals(Note.Checked(n - 1), done.note)
        val back = done.on(Event.TakeBack)
        assertEquals(n - 1, back.due(spot))
        assertEquals(Answer.InHeat, back.answers[one])
    }

    @Test fun `a pig counted in heat is not among those passed`() {
        val s = start.open("B3").on(Event.OpenLoose).on(Event.Counting(true)).on(Event.Tally(Answer.InHeat, 1))
        assertEquals(Note.Checked(s.due(s.spot("B3")) - 1), s.on(Event.Next).note)
    }

    @Test fun `counting starts from the sows already named and counts towards the target`() {
        val s = start.open("A3")
        assertTrue(s.loose)
        val c = s.on(Event.Counting(true)).on(Event.Tally(Answer.InHeat, 1)).on(Event.Tally(Answer.InHeat, 1))
        val done = c.on(Event.Next)
        assertEquals(start.inHeat + 2, done.inHeat)
        assertEquals(0, done.due(done.room, done.room.place("A3")))
        assertEquals(0, s.on(Event.Counting(true)).on(Event.Tally(Answer.Signs, -1)).tally[Answer.Signs])
    }

    // ---- a pen's two tabs
    private val pen = start.open("B3")
    private val place = pen.room.place("B3")
    @Test fun `a pen opens on its stalls, at the first sow to check, and the stall you tapped wins`() {
        assertFalse(pen.loose)
        assertTrue(pen.isDue(pen.sow!!))
        val last = pen.room.penStrip(place).all.last()
        assertEquals(last, start.on(Event.Open(last)).at)
    }

    @Test fun `with its stalls done, a pen opens on its loose sows`() {
        val stalls = pen.room.penStrip(place).all.flatMap(pen::at).filter(pen::isDue)
        val s = start.copy(answers = start.answers + stalls.associate { it.id to Answer.No })
        assertTrue(s.due(s.spot("B3")) > 0)
        assertTrue(s.open("B3").loose)
    }

    @Test fun `the tabs add up to the number on the map, and keep your place`() {
        assertEquals(pen.due(pen.room, place), pen.dueStalls(place) + pen.due(pen.spot("B3")))
        val next = pen.on(Event.Next)
        assertEquals(next.at, next.on(Event.OpenLoose).on(Event.OpenStalls).at)
    }

    @Test fun `walking a pen does its stalls, then its loose sows, then leads out`() {
        var s = pen
        var n = 0
        while (!s.loose && n++ < 20) s = s.on(Event.Next)
        assertTrue(s.loose)
        assertEquals(0, s.dueStalls(place))
        val out = s.on(Event.Next)
        assertNull(out.pen)
        assertEquals(0, out.due(out.room, place))
    }

    @Test fun `done with the loose sows first leads back to the stalls`() {
        val s = pen.on(Event.OpenLoose).on(Event.Next)
        assertFalse(s.loose)
        assertEquals(pen.at, s.at)
    }

    @Test fun `back leaves the pen from either tab`() {
        assertTrue(pen.on(Event.Close).home)
        assertTrue(pen.on(Event.OpenLoose).on(Event.Close).home)
    }

    @Test fun `an empty stall is filled by a scan`() {
        val g = pen.sow!!
        val free = pen.copy(where = pen.where - g.id)
        assertNull(free.sow)
        assertEquals(pen.at, free.scan(g.id).where[g.id])
    }

    @Test fun `a sow added to the loose ones is ticked`() {
        val id = start.sow(start.spot("C8"))!!.id
        val s = pen.on(Event.OpenLoose).on(Event.Fill(pen.spot("B3"))).scan(id)
        assertEquals(pen.spot("B3"), s.where[id])
        assertEquals(setOf(id), s.picked)
        assertNull(s.fill)
    }

    @Test fun `a sow outside the check can be found but not answered for`() {
        val g = start.sows.values.first {
            !it.inCheck &&
                start.where[it.id]?.let { w ->
                    w.stall == null && !start.rooms.getValue(w.room).place(w.place).isStall
                } == true
        }
        val s = start.scan(g.id)
        assertEquals(setOf(g.id), s.picked)
        assertNull(s.on(Event.RecordPicked(Answer.InHeat)).answers[g.id])
    }

    // ---- where a sow is
    @Test fun `scanned where the record says`() {
        val s = start.open("C8")
        val r = s.scan(s.sow!!.id)
        assertEquals(Note.IsIn(s.sow!!.id, s.at!!), r.note)
        assertNull(r.ask)
    }

    @Test fun `scanned from the map goes to her`() {
        val id = start.sow(start.spot("C8"))!!.id
        assertEquals("C8", start.scan(id).at?.place)
    }

    @Test fun `the next one along moves on`() {
        val s = start.open("C7")
        val r = s.scan(s.sow(s.spot("C8"))!!.id)
        assertNull(r.ask)
        assertEquals("C8", r.at?.place)
    }

    @Test fun `listed somewhere else asks, and both answers work`() {
        val s = start.open("C5")
        val was = s.sow!!.id
        val id = s.sow(s.spot("C8"))!!.id
        val q = s.scan(id)
        assertEquals(Ask(id, s.spot("C8")), q.ask)
        assertEquals("C8", q.on(Event.GoToHer).at?.place)
        val put = q.on(Event.PutHerHere)
        assertEquals(s.spot("C5"), put.where[id])
        assertEquals(listOf(was), put.notFound)
        assertEquals(Note.Moved(id, s.spot("C5"), was), put.note)
        assertEquals(s.where, put.on(Event.TakeBack).where)
        val walkedOn = q.on(Event.Open(s.spot("C6")))
        assertNotNull(walkedOn.ask)
        // tap the stall you're at, then put her here
        assertEquals(s.spot("C6"), walkedOn.on(Event.PutHerHere).where[id])
    }

    @Test fun `an answer given after a move survives its undo`() {
        val s = start.open("C4")
        val id = s.sow(s.spot("C8"))!!.id
        val put = s.scan(id)
        assertEquals(s.spot("C4"), put.where[id])
        val undone = put.on(Event.Record(id, Answer.Signs)).on(Event.TakeBack)
        assertEquals(s.spot("C8"), undone.where[id])
        assertEquals(Answer.Signs, undone.answers[id])
    }

    @Test fun `not here, then found again`() {
        val s = start.open("C5")
        val id = s.sow!!.id
        val gone = s.on(Event.NotHere)
        assertNull(gone.sow)
        assertEquals(listOf(id), gone.notFound)
        assertEquals(Ask(id, null, s.at), gone.on(Event.Close).scan(id).ask)
        assertEquals(s.at, gone.on(Event.Close).scan(id).on(Event.GoToHer).at)
        val found = gone.open("C4").scan(id)
        assertEquals(s.spot("C4"), found.where[id])
        assertTrue(found.notFound.isEmpty())
        assertEquals(Ask(id, null, s.at), gone.open("C6").scan(id).ask)
    }

    @Test fun `looking a sow up never moves her`() {
        val s = start.open("C5").on(Event.NotHere)
        val id = s.sow(s.spot("C8"))!!.id
        val q = s.on(Event.Find(id))
        assertEquals(Ask(id, s.spot("C8")), q.ask)
        assertEquals(s.where, q.where)
        assertEquals("C8", q.on(Event.GoToHer).at?.place)
        assertEquals(s.copy(note = null), q.on(Event.Out).copy(note = null))
    }

    @Test fun `close by she shows in the rows, further off on the small map`() {
        val s = start.open("C5")
        fun find(check: HeatCheck, code: String) = s.on(Event.Find(check.sow(check.spot(code))!!.id))
        assertFalse(find(s, "C8").finding)
        assertTrue(find(s, "C20").finding)
        assertTrue(find(s, "A16").finding)
        val away = start.room(4)
        val q = find(away, "C8")
        assertEquals(away.roomId, q.scene.room)
        assertEquals(listOf("gestation2", "gestation3", "gestation4"), q.way(q.scene.room).map { it.id })
        assertEquals(away.roomId, q.on(Event.GoToHer).roomId)
    }

    @Test fun `sold, dead and unknown tags move nothing`() {
        assertEquals(Note.Gone("000412", "Sold"), start.open("C5").scan("000412").note)
        assertEquals(Note.Unknown("999999"), start.scan("999999").note)
    }

    @Test fun `with the loose list open a scan ticks her, or goes to her stall`() {
        val s = start.room(5).open("B1").on(Event.OpenLoose)
        val loose = s.at(s.spot("B1")).last()
        assertTrue(loose.id in s.scan(loose.id).picked)
        val stall = s.room.penStrip(s.room.place("B1")).all.first { s.sow(it) != null }
        val r = s.scan(s.sow(stall)!!.id)
        assertFalse(r.loose)
        assertEquals(stall, r.at)
        val other = s.at(s.spot("A1")).first().id
        val q = s.scan(other)
        assertEquals(Ask(other, s.spot("A1")), q.ask)
        assertEquals(s.spot("B1"), q.on(Event.PutHerHere).where[other])
    }

    @Test fun `dragging only lands in a free stall, or loose in the pen`() {
        val s = start.room(5).open("B1")
        val strip = s.room.penStrip(s.room.place("B1")).all
        val free = strip.first { s.sow(it) == null }
        val full = strip.first { s.sow(it) != null }
        val g = s.at(s.spot("B1")).first().id
        assertEquals(free, s.on(Event.Move(g, free)).where[g])
        assertEquals(s.where, s.on(Event.Move(g, full)).where)
        val sow = s.sow(full)!!.id
        assertEquals(s.spot("B1"), s.on(Event.Move(sow, s.spot("B1"))).where[sow])
    }

    @Test fun `moving a sow back a stall does not end the aisle`() {
        val s = start.room(2).open("C5")
        val m = s.on(Event.Move(s.sow!!.id, s.spot("C4")))
        assertEquals(s.spot("C4"), m.at)
        assertEquals(s.at, (m.ahead as Ahead.To).spot)
    }

    @Test fun `out always goes one level`() {
        val aisle = start.room(2).open("C1")
        assertTrue(aisle.on(Event.Out).home)
        val pen = aisle.open("B3")
        val out = pen.on(Event.OpenLoose).on(Event.Out)
        assertNull(out.penOpen)
        assertEquals(aisle.at, out.at)
        assertTrue(out.on(Event.Out).home)
        assertTrue(start.room(2).open("B3").on(Event.Out).home)
        assertTrue(start.room(6).open("P1", 5).on(Event.Out).home)
    }

    @Test fun `a room that is one pen opens on its sows`() {
        val s = start.room(6)
        assertTrue(s.home)
        assertNotNull(s.penOpen)
        val w = s.open("P1", 5)
        assertEquals(5, w.at?.stall)
        assertTrue(w.on(Event.Close).home)
    }

    @Test fun `every tag can be found from any room`() = start.sows.keys.forEach { id ->
        val s = start.scan(id).let { if (it.ask != null) it.on(Event.GoToHer) else it }
        val w = start.where.getValue(id)
        assertEquals(w.room, s.roomId)
        assertEquals(id, s.sow?.id ?: s.picked.single())
    }

    // ---- what is recorded
    @Test fun `every step records exactly what it changed, and undo takes it back`() {
        val sow = start.dueSow("C16")
        val answered = start.open("C16").on(Event.Record(sow.id, Answer.InHeat))
        assertEquals(listOf(Change.Answered(sow.id, Answer.InHeat)), changes(start, answered))
        assertEquals(emptyList<Change>(), changes(answered, answered.on(Event.Close)))
        val missing = answered.on(Event.NotHere)
        assertEquals(listOf(Change.Moved(sow.id, null)), changes(answered, missing))
        assertEquals(listOf(Change.Moved(sow.id, start.spot("C16"))), changes(missing, missing.on(Event.TakeBack)))
    }

    @Test fun `another phone gets to the same records from the changes alone`() {
        val sow = start.dueSow("C16")
        val pen = start.room.places.first { it.noTag.isNotEmpty() }
        val here = start.open("C16").on(Event.Record(sow.id, Answer.Signs)).on(Event.NotHere)
            .open(pen.code).on(Event.OpenLoose).on(Event.Next)
        val there = start.with(changes(start, here))
        assertEquals(here.answers, there.answers)
        assertEquals(here.where, there.where)
        assertEquals(here.counted, there.counted)
    }
}
