package com.sentri.nativeapp.farrowing

import java.math.BigDecimal
import org.junit.Assert.*
import org.junit.Test

class FarrowingLedgerRulesTest {
    @Test fun visitSeparatesBornDeadFromDeathsThatReduceAlive() {
        val result = FarrowingLitterTotals(bornAlive = 8).preview(FarrowingVisitDraft(3,
            FarrowingDeaths(stillborn = 2, mummified = 1, crushed = 2, putDown = 1)))
        assertEquals(14, result.born)
        assertEquals(8, result.alive)
        assertEquals(3, result.deaths.bornDead)
        assertEquals(3, result.deaths.diedAfterBirth)
    }
    @Test fun repeatedPreviewNeverAccumulatesTheSameUnsavedVisit() {
        val confirmed = FarrowingLitterTotals(bornAlive = 8)
        val draft = FarrowingVisitDraft(3)
        assertEquals(11, confirmed.preview(draft).born)
        assertEquals(11, confirmed.preview(draft).born)
        assertEquals(8, confirmed.born)
    }
    @Test fun fosterMovesAliveButNeverBiologicalBorn() {
        val source = FarrowingLitterTotals(bornAlive = 12).send(3)
        val destination = FarrowingLitterTotals(bornAlive = 8).receive(3)
        assertEquals(9, source.alive)
        assertEquals(11, destination.alive)
        assertEquals(12, source.born)
        assertEquals(8, destination.born)
        assertEquals(20, source.alive + destination.alive)
    }
    @Test fun finishLocksBornButAllowsLaterMortalityAndFostering() {
        val locked = FarrowingLitterTotals(bornAlive = 12, deaths = FarrowingDeaths(stillborn = 1))
            .finish(FarrowingFinishDetails(weak = 2, deformed = 1, litterWeightKg = BigDecimal("16.5")))
        val later = locked.preview(FarrowingVisitDraft(deaths = FarrowingDeaths(scours = 2))).send(1).receive(2)
        assertEquals(13, later.lockedBorn)
        assertEquals(13, later.born)
        assertEquals(11, later.alive)
    }
    @Test fun classificationsAreDisjointAmongAliveAndHealthyIsDerived() {
        val details = FarrowingFinishDetails(weak = 2, deformed = 1)
        assertEquals(7, details.healthy(10))
        rejected { details.healthy(2) }
        rejected { FarrowingLitterTotals(bornAlive = 2).finish(details) }
    }
    @Test fun invalidOrOverflowingCountsNeverBecomeAValidLedger() {
        rejected { FarrowingVisitDraft(-1) }
        rejected { FarrowingDeaths(other = -1) }
        rejected { FarrowingLitterTotals(bornAlive = 1, deaths = FarrowingDeaths(crushed = 2)) }
        rejected { FarrowingLitterTotals(bornAlive = Int.MAX_VALUE).preview(FarrowingVisitDraft(1)) }
        rejected { FarrowingLitterTotals(bornAlive = 1).send(2) }
        rejected { FarrowingLitterTotals(bornAlive = 1).receive(0) }
    }
    @Test fun lockedBornRejectsAdditionalBirthsButAllowsAllDeathCauses() {
        val locked = FarrowingLitterTotals(bornAlive = 2).finish(FarrowingFinishDetails())
        rejected { locked.preview(FarrowingVisitDraft(1)) }
        val later = locked.preview(FarrowingVisitDraft(deaths = FarrowingDeaths(stillborn = 1, mummified = 1)))
        assertEquals(2, later.born)
        assertEquals(0, later.alive)
        rejected { locked.preview(FarrowingVisitDraft(deaths = FarrowingDeaths(stillborn = 3))) }
        rejected { locked.finish(FarrowingFinishDetails()) }
    }
    @Test fun weightRemainsOptionalAndDoesNotSilentlyRound() {
        assertNull(FarrowingFinishDetails().litterWeightKg)
        assertFalse(FarrowingFinishDetails().assisted)
        FarrowingFinishDetails(litterWeightKg = BigDecimal("12.00"))
        rejected { FarrowingFinishDetails(litterWeightKg = BigDecimal("12.34")) }
        rejected { FarrowingFinishDetails(litterWeightKg = BigDecimal("-1")) }
    }
    @Test fun deathsAboveTheUnidentifiedCountKeepIdsForReconciliation() {
        val tags = (1..3).map { com.sentri.nativeapp.production.IdentityPiglet(it, null, "P-$it", null, null) }
        val stock = FarrowingPigletStock(tags, untagged = 5)
        val remaining = stock.afterReservations(emptySet(), reservedUntagged = 0, recordedDeaths = 6)
        assertEquals(2L, remaining.total)
        assertEquals(tags, remaining.identified)
        assertTrue(remaining.needsIdCheck)
    }
    private fun rejected(block: () -> Unit) {
        try { block(); fail("Invalid ledger change was accepted") } catch (_: IllegalArgumentException) { }
    }
}
