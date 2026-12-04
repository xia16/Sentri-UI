package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.pigs.PigLifecycle
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class FarrowingTaskSummaryTest {
    private fun row(id: String = "sow", state: FarrowingRoomStatus = FarrowingRoomStatus.DONE,
        lifecycle: PigLifecycle = PigLifecycle.ACTIVE) = FarrowingRoomRow(
        FarrowingPig(id, "A1", null, false, TaskPigLocation("u-A1", "u", "1", "A1"),
            FarrowingResult(FarrowingStatus.COMPLETED, false, 4, 3, 99, "2026-11-10T08:00:00Z",
                "2026-11-10T09:00:00Z", null, null, null, null, emptyList(),
                listOf(PigletCount(FarrowingPigletType.HEALTHY, 12), PigletCount(FarrowingPigletType.STILLBORN, 1),
                    PigletCount(FarrowingPigletType.MUMMY, 1)), emptyList()), lifecycle = lifecycle,
            exitAt = if (lifecycle == PigLifecycle.DEAD) "2026-11-10T10:00:00Z" else null), state, null, 12, 2)

    @Test fun legacyBirthCountsNeverBecomeCurrentStockOrAssistance() {
        val facts = farrowingTaskPerformance(listOf(row()))
        assertEquals(14L, facts.born)
        assertEquals(12L, facts.bornAlive)
        assertEquals(1L, facts.mummified)
        assertNull(facts.aliveNow)
        assertNull(facts.diedAfterBirth)
        assertNull(facts.assisted)
        assertNull(facts.weightPerLitterKg)
        assertFalse(facts.balanced)
    }

    @Test fun contradictoryBirthBreakdownCannotProduceADeathRate() {
        val original = row()
        val facts = farrowingTaskPerformance(listOf(original.copy(recordedBornDead = 3)))
        assertEquals(15L, facts.born)
        assertNull(facts.stillborn)
        assertNull(facts.mummified)
    }

    @Test fun closureClassifiesADeadSowOnceEvenWhenSheHasLeftTheBatch() {
        val projection = FarrowingTaskProjection(listOf(row("alive"), row("dead", FarrowingRoomStatus.LEFT, PigLifecycle.DEAD),
            row("left", FarrowingRoomStatus.LEFT), row("unknown", FarrowingRoomStatus.UNKNOWN)))
        val outcomes = farrowingTaskOutcomes(projection)
        assertEquals(1, outcomes.finished)
        assertEquals(1, outcomes.sowDeaths)
        assertEquals(1, outcomes.unclassifiedLeft)
        assertEquals(1, outcomes.unclassified)
        assertEquals(4, outcomes.total)
        assertNull(outcomes.removedAtEnd)
        assertNull(outcomes.notInPig)
    }

    @Test fun unbalancedTransfersCannotBeDrawnAsACompleteBirthDistribution() {
        val facts = FarrowingTaskPerformance(7, 84, 97, 65, 7, 6,
            mapOf(FarrowingDeathCause.CRUSHED to 19L))
        assertEquals(13L, facts.bornDead)
        assertTrue(facts.balanced)
        assertFalse(facts.copy(aliveNow = 59).balanced)
    }
}
