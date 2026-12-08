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
    }

    @Test fun onThePlanRoomsCarryTheirOrderWithinTheStep() {
        // step 2 (room jobs): F5, F4, F6 in that order; F5 is next
        assertEquals(MapMark.Order(1, Stage.Now), day.mark(farm.room("F5")))
        assertEquals(MapMark.Order(2, Stage.Later), day.mark(farm.room("F4")))
        assertEquals(MapMark.None, day.mark(farm.room("F3")))
        val after = day.finish(2, "F5")
        assertEquals(MapMark.Order(1, Stage.Done), after.mark(farm.room("F5")))
        assertEquals(MapMark.Order(2, Stage.Now), after.mark(farm.room("F4")))
    }

    @Test fun minimisingCountsJobsHidesPeopleAndMarksTheNextRoom() {
        val min = day.pull(false)
        assertEquals(Mode.Min, min.mode)
        assertFalse(min.showPeople)
        assertNull(min.walk)
        // F6: five room jobs and the afternoon check
        assertEquals(MapMark.Count(6), min.mark(farm.room("F6")))
        // F5 is the room you'd walk into next
        assertTrue((min.mark(farm.room("F5")) as MapMark.Count).next)
        // someone else's room shows nothing
        assertEquals(MapMark.None, min.mark(farm.room("F9")))
    }

    @Test fun theBarPutsThePlanBackAsItWas() {
        val looked = day.toggle(4).pull(false).pull(true)
        assertEquals(Mode.Plan, looked.mode)
        assertEquals(setOf(2, 4), looked.open)
        assertEquals(4, looked.focus)
    }

    @Test fun aFinishedStepStaysInViewWithTheNextOpenUnderIt() {
        val d = listOf("F5", "F4", "F6").fold(day) { h, r -> h.finish(2, r) }
        assertEquals(3, d.current?.n)
        assertEquals(setOf(3), d.open)
        assertEquals(3, d.focus)
        assertEquals(2, d.justDone)
        // the next room finished: the plan moves on
        assertNull(d.finish(3, "S1").justDone)
    }

    @Test fun aRoomClosesBackToWhereYouWere() {
        val fromBar = day.minimise().openRoom("F4")
        assertNull(fromBar.walk)
        assertEquals(Mode.Min, fromBar.pull(false).mode)
        assertNull(fromBar.leaveRoom().room)
        assertEquals(Mode.Plan, day.openRoom("F4").leaveRoom().mode)
    }

    @Test fun theMapFramesWhatTheDrawerIsAbout() {
        assertEquals(listOf("F5", "F4", "F6"), day.subject())
        assertEquals(listOf("S1", "G1", "G2"), day.toggle(3).subject())
        assertEquals(listOf("F4"), day.openRoom("F4").subject())
    }

    @Test fun thePlanGoesBuildingByBuilding() {
        assertEquals(
            listOf("Farrowing building 2", "Gestation barn", "Nursery", "Farrowing building 2", "Quarantine"),
            day.sections.map { it.building }
        )
    }

    @Test fun roomJobsOnlyLiveInThePlan() {
        val s = day.step(2)
        assertEquals(Step.ROOM_JOBS, s.title)
        assertEquals(8, s.jobCount)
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
