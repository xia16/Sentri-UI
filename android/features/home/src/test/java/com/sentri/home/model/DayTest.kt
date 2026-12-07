package com.sentri.home.model

import com.sentri.home.examples.ExampleFarm
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class DayTest {
    private val day = ExampleFarm.day()

    @Test fun nextIsTheFirstStepNotDone() {
        assertEquals(2, day.next?.id)
        assertEquals(listOf(3, 4, 5, 6, 7), day.later.map { it.id })
        assertEquals(listOf(1), day.doneSteps.map { it.id })
    }

    @Test fun aRoomCanBeVisitedBySeveralSteps() {
        assertEquals(listOf(1, 4, 6), day.stepsIn("F4").map { it.id })
        assertFalse(day.roomFinished("F4"))
        assertTrue(day.stepsIn("F16").isEmpty())
    }

    @Test fun byTaskWalksTheRoomsInOrderAndFinishes() {
        var d = day.choose(3).start(3)
        assertEquals("S1", d.here(d.step(3)))
        assertEquals("G1", d.after(d.step(3)))
        assertEquals(listOf("S1", "G1"), d.target())
        d = d.doneHere()
        assertEquals("G1", d.here(d.step(3)))
        d = d.doneHere().doneHere()
        assertTrue(d.isDone(d.step(3)))
        assertEquals(Focus.Day, d.focus)
    }

    @Test fun byRoomFinishesWhenEveryJobIsTicked() {
        var d = day.start(2)
        d = d.toggleJob(0).toggleJob(2)
        assertFalse(d.isDone(d.step(2)))
        d = d.toggleJob(2).toggleJob(2).toggleJob(1)
        assertTrue(d.isDone(d.step(2)))
        assertEquals(Focus.Day, d.focus)
        assertEquals(3, d.next?.id)
    }

    @Test fun backLeavesDoingForTheStepThenTheDay() {
        val d = day.choose(4).start(4)
        assertEquals(Focus.Chosen(4), d.back().focus)
        assertEquals(Focus.Day, d.back().back().focus)
    }

    @Test fun theMapFramesWhatIsInFocus() {
        assertEquals(listOf("F5"), day.target())
        assertEquals(listOf("F4", "N3"), day.choose(4).target())
        assertEquals(listOf("Q2"), day.openRoom("Q2").target())
    }

    @Test fun aStepVisitsEachRoomOnce() {
        val bad = runCatching { Step(9, Grouping.ByTask, "x", Mark.Check, Area.Routine, "", listOf("F1", "F1"), emptyList()) }
        assertTrue(bad.isFailure)
        assertNull(day.copy(finished = day.steps.associate { it.id to (it.rooms + it.jobs.indices.map(Int::toString)).toSet() }).next)
    }
}
