package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.inspection.farrowingObservation
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.DataScope
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class FarrowingPostFinishTest {
    private val pig = FarrowingPig("sow", "A001", null, false, TaskPigLocation("pen", "unit", null, null),
        FarrowingResult(FarrowingStatus.NOT_FARROWING, false, 0, 0, 0, null, null, null, null, null, null,
            emptyList(), emptyList(), emptyList()))
    private val row = FarrowingRoomRow(pig, FarrowingRoomStatus.ACTIVE, 0, 0, 0)
    private val baseline = farrowingObservation(pig).toString()
    private val finish = FarrowingFinishInput("task", pig.id, baseline, 5, 4, FarrowingFinishDetails())
    private val death = FarrowingVisitInput("task", pig.id, baseline,
        FarrowingVisitDraft(deaths = FarrowingDeaths(crushed = 1)), afterFinish = true)
    private val move = FarrowingPigletDisposition("task", pig.id, farrowingStockBaseline(baseline), 4,
        emptyList(), 2, FarrowingPigletDestination.Pen("unit", 1, "P1"))
    private fun command(input: CommandInput, id: String = input.operationName,
        status: CommandStatus = CommandStatus.QUEUED) = QueuedCommand(CommandRecord(id, "op-$id",
        DataScope("dev", "oauth", "user", "farm"), input.operationName, createdAtMillis = 10, status = status), input)

    @Test fun deathAndPigletWorkDependOnTheMatchingLocalFinish() {
        val rows = listOf(command(finish, "finish"))
        val identity = FarrowingPigletIdentityInput("task", pig.id, farrowingStockBaseline(baseline), 4,
            null, "P001", null, null, null)
        val mortality = FarrowingMortalityInput("task", pig.id, farrowingStockBaseline(baseline), 4,
            emptyList(), 1, PigletMortalityCause.CRUSHED)
        val sowDeath = FarrowingSowDeathInput("task", pig.id, baseline, FarrowingSowDeathCause.FOUND_DEAD, null)
        listOf(death, move, identity, mortality, sowDeath).forEach {
            CommandDependencies.validateNew(it, emptySet(), rows)
            assertEquals(setOf("finish"), CommandDependencies.required(it, rows))
        }
    }

    @Test fun finishDoesNotAllowNewBirthsOtherTasksOrChangedSnapshots() {
        val rows = listOf(command(finish))
        listOf(death.copy(afterFinish = false), death.copy(taskId = "other"), death.copy(baseline = "stale"),
            FarrowingVisitInput("task", pig.id, baseline, FarrowingVisitDraft(1)),
            move.copy(baseline = "stale"), finish).forEach { input ->
            assertThrows(IllegalArgumentException::class.java) { CommandDependencies.validateNew(input, emptySet(), rows) }
        }
    }

    @Test fun deathsAndSelectionsCannotSpendTheSamePigletsInEitherOrder() {
        val rows = listOf(command(finish), command(death), command(move))
        CommandDependencies.validateNew(death, emptySet(), rows)
        val twoDeaths = death.copy(counts = FarrowingVisitDraft(deaths = FarrowingDeaths(crushed = 2)))
        assertThrows(IllegalArgumentException::class.java) { CommandDependencies.validateNew(twoDeaths, emptySet(), rows) }
        assertThrows(IllegalArgumentException::class.java) { CommandDependencies.validateNew(move, emptySet(), rows) }
        assertThrows(IllegalArgumentException::class.java) {
            CommandDependencies.validateNew(move.copy(unidentifiedOnRecord = 9), emptySet(), listOf(command(finish)))
        }
        assertEquals(rows.mapTo(hashSetOf()) { it.record.id }, CommandDependencies.required(death, rows))
    }

    @Test fun localPigletStockStaysAtFinishWhileDeathsReduceAvailableStock() {
        val rows = listOf(command(finish), command(death))
        assertEquals(4, farrowingPigletStock(row, "task", rows)?.untagged)
        assertEquals(1L, rows.farrowingRecordedDeaths("task", pig.id))
        assertEquals(0L, listOf(command(death, status = CommandStatus.CANCELLED)).farrowingRecordedDeaths("task", pig.id))
        assertThrows(IllegalArgumentException::class.java) {
            farrowingPigletStock(row.copy(pig = pig.copy(result = pig.result?.copy(status = FarrowingStatus.FARROWING))), "task", rows)
        }
    }

    @Test fun postFinishDeathPreservesBornAndUpdatesTheLocalLitter() {
        val births = FarrowingVisitInput("task", pig.id, baseline, FarrowingVisitDraft(4, FarrowingDeaths(stillborn = 1)))
        val visits = listOf(births, death).mapIndexed { index, input ->
            PendingFarrowingVisit("$index", "$index", index.toLong(), CommandStatus.QUEUED, input)
        }
        val litter = requireNotNull(localFarrowingLitter(row, visits))
        assertEquals(5, litter.born)
        assertEquals(3, litter.alive)
        assertEquals(2, litter.deaths.total)
    }

    @Test fun postFinishStillbornAndMummifiedPersistAndShareTheRemainingStock() {
        val late = death.copy(counts = FarrowingVisitDraft(deaths = FarrowingDeaths(stillborn = 1, mummified = 1)))
        val rows = listOf(command(finish), command(late), command(move))
        assertEquals(2L, rows.farrowingRecordedDeaths("task", pig.id))
        assertThrows(IllegalArgumentException::class.java) { CommandDependencies.validateNew(death, emptySet(), rows) }
        val births = death.copy(counts = FarrowingVisitDraft(4, FarrowingDeaths(stillborn = 1)), afterFinish = false)
        val visits = listOf(births, late).mapIndexed { index, input ->
            PendingFarrowingVisit("$index", "$index", index.toLong(), CommandStatus.QUEUED, input)
        }
        val litter = requireNotNull(localFarrowingLitter(row, visits))
        assertEquals(5, litter.born)
        assertEquals(2, litter.alive)
        assertEquals(3, litter.deaths.bornDead)
    }
}
