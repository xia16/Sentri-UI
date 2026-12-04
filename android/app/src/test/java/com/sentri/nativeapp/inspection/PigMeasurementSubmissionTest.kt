package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.pigs.PigProfile
import org.junit.Assert.*
import org.junit.Test
import java.math.BigDecimal

class PigMeasurementSubmissionTest {
    private fun pig(id: String) = PigProfile(id = id, farmId = "farm", earTag = id, earNotch = null, extendedEarTag = null,
        role = "PRODUCTION_SOW", sex = "FEMALE", lifecycle = "ACTIVE", origin = "SELFBRED", locationCode = "A1",
        birthday = null, entryDate = null, remark = null, weight = null, parity = null, breedType = null,
        breederCode = null, teatCount = null, firstEstrusAt = null, lastEstrusAt = null, lastFarrowingAt = null,
        lastLactationAt = null, lastMatingAt = null, productionStatus = null, currentBatchId = null,
        breederProductionStatus = null, batch = null, semen = null, location = null, health = null, deathImages = null)
    private val pigs = listOf(pig("a"), pig("b"))

    @Test fun weightKeepsEverySelectedReadingAndTheOriginalObservationTime() {
        val input = VerifyInput(InspectionVerifyAction.WEIGHT, listOf("b", "a"), readings = mapOf("a" to "98.25", "b" to "103.7"))
        val result = measurementCommands("task", pigs, input, 1_000).single() as RecordPigWeightsInput
        assertEquals(listOf("b", "a"), result.records?.map { it.pigId })
        assertEquals(listOf(BigDecimal("103.7"), BigDecimal("98.25")), result.records?.map { it.weight })
        assertEquals("1970-01-01T00:00:01.000Z", result.measuredAt)
        assertEquals("task", result.taskId)
        assertEquals(setOf("pig:a", "pig:b"), result.groupKeys)
    }

    @Test fun backfatAcceptsNativeSowRolesAndKeepsItsSupportedNote() {
        val input = VerifyInput(InspectionVerifyAction.BACKFAT, listOf("a", "b"), readings = mapOf("a" to "18", "b" to "20"), note = " check ")
        val result = measurementCommands("task", pigs, input, 1_000).map { it as RecordPigBackfatInput }
        assertEquals(listOf("a", "b"), result.map { it.pigId })
        assertTrue(result.all { it.taskId == "task" && it.remark == "check" })
        assertTrue(backfatEligible(pigs.first().copy(role = "BREEDER_GILT")))
        assertFalse(backfatEligible(pigs.first().copy(role = "PRODUCTION_BOAR", sex = "MALE")))
    }

    @Test fun rejectsMissingOrInactivePigsAndUnsupportedPayloadsBeforeSaving() {
        val valid = VerifyInput(InspectionVerifyAction.WEIGHT, listOf("a"), readings = mapOf("a" to "100"))
        listOf(valid.copy(pigIds = listOf("missing")), valid.copy(pigIds = listOf("a", "a")),
            valid.copy(readings = mapOf("a" to "-1")), valid.copy(note = "a".repeat(501)),
            valid.copy(action = InspectionVerifyAction.TEMPERATURE, pigIds = listOf("a", "b"), readings = mapOf("a" to "38", "b" to "38")))
            .forEach { input -> assertThrows(IllegalArgumentException::class.java) { measurementCommands("task", pigs, input, 1_000) } }
        assertThrows(IllegalArgumentException::class.java) { measurementCommands("task", listOf(pigs.first().copy(lifecycle = "DEAD")), valid, 1_000) }
    }
}
