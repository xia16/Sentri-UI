package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.inspection.farrowingObservation
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class FarrowingLocalRoomProjectionTest {
    private val pig = FarrowingPig("sow", "A001", null, false, TaskPigLocation("pen", "unit", null, null),
        FarrowingResult(FarrowingStatus.NOT_FARROWING, false, 0, 0, 0, null, null, null, null, null, null,
            emptyList(), emptyList(), emptyList()))
    private val row = FarrowingRoomRow(pig, FarrowingRoomStatus.AWAITING, -2, 0, 0)
    private val source = FarrowingTaskProjection(listOf(row))
    private fun visit(id: String, counts: FarrowingVisitDraft, status: CommandStatus = CommandStatus.QUEUED) =
        PendingFarrowingVisit(id, id, 1, status, FarrowingVisitInput("task", pig.id, farrowingObservation(pig).toString(), counts))

    @Test fun savedVisitsShowAnActiveLocalCountWithoutChangingServerFacts() {
        val saved = listOf(visit("one", FarrowingVisitDraft(5, FarrowingDeaths(stillborn = 1))),
            visit("two", FarrowingVisitDraft(2, FarrowingDeaths(crushed = 2))))
        val result = source.withLocalVisits("task", mapOf(pig.id to saved))
        assertEquals(1, result.active)
        assertEquals(0, result.done)
        assertFalse(result.rows.single().overdue)
        assertEquals(5, result.rows.single().localRecording?.totals?.alive)
        assertEquals(8, result.rows.single().localRecording?.totals?.born)
        assertEquals(2, result.rows.single().localRecording?.visits)
        assertEquals(FarrowingStatus.NOT_FARROWING, result.rows.single().pig.result?.status)
        assertEquals(0, result.rows.single().recordedBornAlive)
        assertEquals(1, source.awaiting)
    }

    @Test fun anAllStillbornVisitStartsTheSessionAndWithdrawalReturnsToAwaiting() {
        val saved = visit("one", FarrowingVisitDraft(deaths = FarrowingDeaths(stillborn = 2)))
        assertEquals(1, source.withLocalVisits("task", mapOf(pig.id to listOf(saved))).active)
        val result = source.withLocalVisits("task", mapOf(pig.id to listOf(saved.copy(status = CommandStatus.CANCELLED))))
        assertEquals(1, result.awaiting)
        assertNull(result.rows.single().localRecording)
        assertEquals(source, source.withLocalVisits("task", emptyMap()))
    }

    @Test fun staleOrForeignVisitsCannotBecomeCurrentCounts() {
        val saved = visit("one", FarrowingVisitDraft(3))
        listOf(saved.copy(input = saved.input.copy(baseline = "older")),
            saved.copy(input = saved.input.copy(taskId = "other-task")),
            saved.copy(input = saved.input.copy(pigId = "other-sow")),
            saved.copy(status = CommandStatus.SYNCED)).forEach {
            assertEquals(source, source.withLocalVisits("task", mapOf(pig.id to listOf(it))))
        }
        val legacy = row.copy(pig = pig.copy(result = pig.result?.copy(status = FarrowingStatus.FARROWING)),
            status = FarrowingRoomStatus.ACTIVE)
        assertNull(FarrowingTaskProjection(listOf(legacy)).withLocalVisits("task", mapOf(pig.id to listOf(saved)))
            .rows.single().localRecording)
        val done = row.copy(status = FarrowingRoomStatus.DONE)
        assertEquals(done, FarrowingTaskProjection(listOf(done)).withLocalVisits("task", mapOf(pig.id to listOf(saved))).rows.single())
    }

    @Test fun invalidAccumulatedTotalsRemainUnknown() {
        val saved = listOf(visit("one", FarrowingVisitDraft(Int.MAX_VALUE)), visit("two", FarrowingVisitDraft(1)))
        assertEquals(source, source.withLocalVisits("task", mapOf(pig.id to saved)))
        assertEquals(source, source.withLocalVisits("task", mapOf(pig.id to listOf(
            visit("deaths", FarrowingVisitDraft(deaths = FarrowingDeaths(crushed = 1)))))))
    }
}
