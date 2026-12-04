package com.sentri.nativeapp.home

import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.vaccination.*
import org.junit.Assert.*
import org.junit.Test
import java.math.BigDecimal
import java.time.Instant

class HomeWorkbenchPreparationTest {
    private val units = (1..2).map { n -> FarmUnit("u$n", "farm", "单元$n", "Unit $n", "Z-$n-1", "AnimalHousing",
        "s$n", "$n", "分区$n", "Section $n", "Z", "区", "Zone") }
    private val places = HomePlaces.from(Locations(units, emptyList()))
    private fun vaccine(id: String, future: Boolean): VaccinationTask {
        val time = if (future) "2030-01-01T00:00:00Z" else "2026-01-01T00:00:00Z"
        val doses = units.map { unit -> VaccinationTargetDose("farm", id, unit.id, "vaccine", "brand", 1,
            "PENDING", time, null, null, null, VaccinationPig(unit.id, "farm", null, null, null, null, null,
                "ACTIVE", "${unit.locationCode}-P1", null, null, null)) }
        return VaccinationTask(id, "farm", "vaccine", "brand", if (future) "PENDING" else "IN_PROGRESS", time,
            null, null, null, null, null, null, "IM", null, null, "mL", 1, BigDecimal.ONE, 0, 0, 0, 2,
            "PLAN", null, null, null, false, null, null, null, doses)
    }
    private val state get() = HomeLiveState(
        places = CachedResult(places, DataSource.NETWORK, 1), production = CachedResult(emptyList(), DataSource.NETWORK, 1),
        transfer = CachedResult(emptyList(), DataSource.NETWORK, 1),
        vaccination = CachedResult(listOf(vaccine("current", false), vaccine("future", true)), DataSource.NETWORK, 1))
    private fun prepare(unit: FarmUnit?, now: Long) = prepareHomeWorkbench(state, places.sections.first(), unit, now, false,
        includeVaccination = true, text = { id, args -> "$id:${args.joinToString()}" })

    @Test fun unitCardsKeepOneTaskAndOnlyCountItsOwnPigsWhileScheduleRetainsFutureTasks() {
        val result = prepare(units.first(), Instant.parse("2026-11-03T00:00:00Z").toEpochMilli())
        assertEquals(listOf("vaccination:current"), result.cards.map { it.key })
        assertEquals(1, result.cards.single().count)
        assertEquals(1, result.cards.single().total)
        assertEquals(setOf("current", "future"), result.allVaccinations.map { it.task.id }.toSet())
        assertEquals(mapOf("s1" to 1, "s2" to 1), result.sectionCounts)
        assertEquals(mapOf("u1" to 1), result.unitCounts)
    }
    @Test fun aFutureTaskMovesIntoHomeAtItsStartWithoutChangingTaskIdentity() {
        val result = prepare(null, Instant.parse("2030-01-01T00:00:01Z").toEpochMilli())
        assertEquals(setOf("vaccination:current", "vaccination:future"), result.cards.map { it.key }.toSet())
        assertEquals(2, result.sectionCounts?.get("s1"))
        assertTrue(result.cards.all { it.total == 1 })
    }
    @Test fun hiddenVaccinationDoesNotEvenReadTheProvidedCatalog() {
        val unreadable = object : AbstractList<VaccinationTask>() {
            override val size: Int get() = error("Hidden vaccination catalog was inspected")
            override fun get(index: Int): VaccinationTask = error("Hidden vaccination task was read")
        }
        val input = state.copy(vaccination = CachedResult(unreadable, DataSource.NETWORK, 1))
        val result = prepareHomeWorkbench(input, places.sections.first(), units.first(), 1, false,
            includeVaccination = false, text = { id, args -> "$id:${args.joinToString()}" })
        assertNull(result.vaccinationScope)
        assertTrue(result.allVaccinations.isEmpty())
        assertTrue(result.cards.none { it.category == "vaccination" })
        assertEquals(0, result.unitCounts?.get("u1"))
    }

}
