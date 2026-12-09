package com.sentri.home.model

import com.sentri.home.examples.ExampleFarm
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class HomeTest {
    private val day = ExampleFarm.day()
    private val farm = day.farm

    @Test fun aNewDayOpensOnThePlanWithTheNextStepOpen() {
        assertEquals(Mode.Plan, day.mode)
        assertEquals(2, day.current?.n)
        assertEquals(setOf(2), day.open)
        assertEquals("F6", day.at)
    }

    @Test fun onAStepRoomsCarryTheirOrderAndTheRoomInViewIsBlue() {
        val h = day.pick(4)
        assertEquals(MapMark.Order(1, Stage.Now), h.mark(farm.room("S1")))
        assertEquals(MapMark.Order(2, Stage.Later), h.mark(farm.room("G1")))
        assertEquals(MapMark.None, h.mark(farm.room("F3")))
        assertTrue(h.faded(farm.room("F3")))
        val swiped = h.swipeTo("G1")
        assertEquals(MapMark.Order(1, Stage.Later), swiped.mark(farm.room("S1")))
        assertEquals(MapMark.Order(2, Stage.Now), swiped.mark(farm.room("G1")))
        assertTrue(swiped.inView(farm.room("G1")))
        assertEquals(Aim(listOf("S1", "G1", "G2"), "G1"), swiped.aim())
    }

    @Test fun anyStepCanBePickedOutOfOrder() {
        val h = day.toggle(4)
        assertEquals(setOf(4), h.open)
        assertEquals(4, h.focus)
        assertEquals(4, h.working?.n)
        assertEquals(Aim(listOf("S1", "G1", "G2")), h.aim())
        assertEquals("Gestation barn", h.aimBuilding)
    }

    @Test fun finishingARoomSlidesTheNextIntoView() {
        val h = day.pick(4).finish(4, "S1")
        assertEquals("G1", h.at)
        assertTrue(h.swiped)
        // finishing out of order wraps round to the one skipped
        val skipped = day.pick(4).swipeTo("G1").finish(4, "G1").finish(4, "G2")
        assertEquals("S1", skipped.at)
    }

    @Test fun minimisingOnlyLowersThePlan() {
        val h = day.pick(4).swipeTo("G1")
        val min = h.pull(false)
        assertEquals(Mode.Min, min.mode)
        assertEquals(h.walk, min.walk)
        assertEquals(h.aim(), min.aim())
        assertEquals(h.copy(mode = Mode.Plan), min.pull(true))
    }

    @Test fun closingTheOpenStepIsFreeFlow() {
        val free = day.toggle(2)
        assertTrue(free.free)
        assertTrue(free.open.isEmpty())
        assertNull(free.walk)
        assertFalse(free.showPeople)
        // F5: two room jobs and the afternoon check; someone else's room shows nothing
        assertEquals(MapMark.Count(3), free.mark(farm.room("F5")))
        assertEquals(MapMark.None, free.mark(farm.room("F9")))
        // finishing in free flow stays free; picking a step follows the plan again
        assertTrue(free.finish(2, "F6").free)
        assertFalse(free.toggle(4).free)
    }

    @Test fun aFinishedStepStaysInViewWithTheNextOpenUnderIt() {
        val d = day.finish(2, "F6")
        assertEquals(setOf(3), d.open)
        assertEquals(3, d.focus)
        assertEquals(2, d.justDone)
        assertNull(d.finish(3, "F5").justDone)
    }

    @Test fun doneIsForTheRoundOrTheDayNeverTheTask() {
        val d = listOf("S1", "G1", "G2").fold(day.pick(4)) { h, r -> h.finish(4, r) }
        val hc = d.step(4)
        assertEquals("Round 1 done · next 14:00", d.doneLine(hc))
        assertEquals("Checked" to "Next round 14:00", d.doneFor(hc, "S1"))
        assertEquals("All 9 in heat" to "Off the heat check from tomorrow", d.doneFor(hc, "G2"))
        assertEquals("Done for today · back tomorrow", d.doneLine(d.step(2)))
        assertEquals("Day 3 of 6 · 08:00", d.step(2).line)
    }

    @Test fun aRoomClosesBackToWhereYouWere() {
        val fromBar = day.minimise().openRoom("F4")
        assertNull(fromBar.walk)
        assertEquals(Mode.Min, fromBar.pull(false).mode)
        assertNull(fromBar.leaveRoom().room)
        assertEquals(Mode.Plan, day.openRoom("F4").leaveRoom().mode)
        assertEquals(Aim(listOf("F4")), day.openRoom("F4").aim())
    }

    @Test fun thePlanGoesBuildingByBuilding() {
        assertEquals(
            listOf("Farrowing building 2", "Gestation barn", "Nursery", "Gestation barn", "Farrowing building 2", "Quarantine"),
            day.sections.map { it.building }
        )
    }

    @Test fun roomJobsOnlyLiveInThePlan() {
        val s = day.step(3)
        assertEquals(Step.ROOM_JOBS, s.title)
        assertEquals(3, s.jobCount)
    }

    @Test fun aRoomShowsOnlyWhatsRecorded() {
        assertEquals(emptyList<Pair<Checkin, Int>>(), day.stateOf("F3").recorded)
        assertEquals(
            listOf(Checkin.ToTreat, Checkin.Monitoring, Checkin.Notes, Checkin.Equipment),
            day.stateOf("F4").recorded.map { it.first }
        )
        assertEquals("B42, B37 · Lactating · 18–19d", day.stateOf("F4").summary(""))
    }
}
