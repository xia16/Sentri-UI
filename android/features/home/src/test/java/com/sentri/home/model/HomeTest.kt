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
        assertTrue(day.half)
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

    @Test fun closingThePlanCountsJobsAndHidesPeople() {
        val free = day.close()
        assertEquals(Mode.Free, free.mode)
        assertFalse(free.showPeople)
        // F6: five room jobs and the afternoon check
        assertEquals(MapMark.Count(6), free.mark(farm.room("F6")))
        // someone else's room shows nothing
        assertEquals(MapMark.None, free.mark(farm.room("F9")))
    }

    @Test fun pullingUpWithThePlanClosedFollowsItAgain() {
        val back = day.close().pull(true)
        assertEquals(Mode.Plan, back.mode)
        assertEquals(setOf(2), back.open)
    }

    @Test fun aFinishedStepClosesAndTheNextIsCurrent() {
        val d = listOf("F5", "F4", "F6").fold(day) { h, r -> h.finish(2, r) }
        assertEquals(3, d.current?.n)
        assertFalse(2 in d.open)
        assertNull(d.focus)
    }

    @Test fun aRoomRemembersHowHighTheDrawerWas() {
        val low = day.pull(false)
        val inRoom = low.openRoom("F4")
        assertTrue(inRoom.half)
        assertFalse(inRoom.leaveRoom().half)
        assertNull(inRoom.walk)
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
