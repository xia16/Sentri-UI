package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test
import java.time.Instant

class FarrowingFosterFilterTest {
    private val now = Instant.parse("2026-11-09T01:00:00Z").toEpochMilli()
    private fun row(id: String, unit: String = "unit", stock: Int = 2) = FarrowingRoomRow(
        FarrowingPig(id, id, null, false, TaskPigLocation("pen", unit, null, "A1"),
            FarrowingResult(FarrowingStatus.COMPLETED, false, 0, 0, stock, "2026-11-08T16:30:00Z",
                "2026-11-08T17:00:00Z", null, null, null, null, emptyList(), listOf(PigletCount(FarrowingPigletType.HEALTHY, 4)), emptyList())),
        FarrowingRoomStatus.DONE, null, 4, 0)
    private val source = row("source")

    @Test fun aFarrowedSowWithNoPigletsCanReceiveButCannotSupplyPiglets() {
        val empty = row("empty", stock = 0)
        val list = listOf(source, empty, row("other"))
        assertEquals(listOf("empty", "other"), farrowingFosterCandidates(source, list, false, now, "Asia/Shanghai").map { it.row.pig.id })
        assertEquals(listOf("other"), farrowingFosterCandidates(source, list, true, now, "Asia/Shanghai").map { it.row.pig.id })
        val dead = empty.copy(pig = empty.pig.copy(lifecycle = com.sentri.nativeapp.pigs.PigLifecycle.DEAD))
        assertTrue(farrowingFosterCandidates(source, listOf(dead), false, now, "Asia/Shanghai").isEmpty())
    }
    @Test fun litterAgeUsesTheFarmDateAndInventoryDoesNotBecomeAlive() {
        val sow = row("sow", stock = 8)
        val local = farrowingFosterCandidates(source, listOf(sow), false, now, "Asia/Shanghai").single()
        val utc = farrowingFosterCandidates(source, listOf(sow), false, now, "UTC").single()
        assertEquals(0, local.days)
        assertEquals(1, utc.days)
        assertNull(local.alive)
        assertFalse(FarrowingFosterFilter(null, aliveMax = 8).matches(local))
    }
    @Test fun tagSearchReachesOtherUnitsButPenSearchKeepsTheFilter() {
        val sow = FarrowingFosterCandidate(row("OTHER-001", "other-unit"), 2, null)
        val filter = FarrowingFosterFilter("unit")
        assertFalse(filter.matches(sow))
        assertTrue(filter.matchesSearch(sow, "other-001"))
        assertFalse(filter.matchesSearch(sow, "A1"))
        assertTrue(filter.copy(unitId = null).matchesSearch(sow, "A1"))
    }
    @Test fun rangesKeepUnknownsOnlyWhenUnrestrictedAndTreatTheLastBucketAsOpenEnded() {
        val unknown = FarrowingFosterCandidate(row("unknown"), null, null)
        val older = FarrowingFosterCandidate(row("old"), 12, 20)
        val all = FarrowingFosterFilter(null)
        assertTrue(all.matches(unknown))
        assertFalse(all.copy(dayMax = 3).matches(unknown))
        assertTrue(all.copy(dayMin = 7, aliveMin = 16).matches(older))
        assertFalse(all.copy(dayMax = 6).matches(older))
    }
}
