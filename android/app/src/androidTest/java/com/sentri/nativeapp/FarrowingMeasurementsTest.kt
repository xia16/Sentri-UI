package com.sentri.nativeapp

import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.math.BigDecimal
import java.util.UUID

class FarrowingMeasurementsTest {
    @get:Rule val compose = createComposeRule()
    @Test fun savePersistsTaskAndReadingAndUncertainWritesAreNotRepeated() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "farrowing-measure-${UUID.randomUUID()}"
        val scope = PigProfileFixture.scope
        val lease = PigProfileFixture.lease
        val pig = PigProfileFixture.pig.copy(role = "PRODUCTION_SOW", sex = "FEMALE", earTag = "A001")
        val unit = FarmUnit("unit", scope.farmId, "单元", "Unit", "Z-S-U", "AnimalHousing", "section", "S", "分娩", "Farrowing", "Z", "区", "Zone")
        val cache = SqliteSnapshotCache(context, "$name-cache")
        var queue = SqliteCommandQueue(context, name)
        try {
            val model = FarrowingTaskViewModel(FarrowingVisitDraftStore(cache, {}), {}, queue = queue,
                measurementActions = PigMeasurementActions(queue, {}))
            model.bind(lease, "task")
            var saved by mutableStateOf(false)
            compose.setContent { SentriAppTheme {
                if (!saved) FarrowingMeasurementFlow(FarrowingSharedAction(unit, listOf(pig), InspectionVerifyAction.MEASURE), model,
                    onDismiss = { error("Unexpected dismiss") }, onSaved = { action, count ->
                        assertEquals(InspectionVerifyAction.WEIGHT, action); assertEquals(1, count); saved = true
                    }) else Text("Measurement saved")
            } }
            compose.onNodeWithText(context.getString(R.string.inspection_verify_weight)).performClick()
            compose.onNodeWithTag("verify-reading-${pig.id}").performTextInput("123.4")
            compose.onNodeWithTag("verify-save").performScrollTo().performClick()
            compose.waitUntil(5_000) { saved }
            queue.close()
            queue = SqliteCommandQueue(context, name)
            val queued = queue.list(scope).single()
            val input = queued.input as RecordPigWeightsInput
            assertEquals("task", input.taskId)
            assertEquals(BigDecimal("123.4"), input.records?.single()?.weight)
            assertNotNull(input.measuredAt)
            assertEquals(CommandStatus.QUEUED, queued.record.status)
            val encoded = CommandPayloadCodec.encode(input)
            assertEquals(input, CommandPayloadCodec.decode(CommandPayloadCodec.VERSION, encoded))
            val legacy = input.copy(taskId = null)
            assertEquals(legacy, CommandPayloadCodec.decode(CommandPayloadCodec.VERSION, CommandPayloadCodec.encode(legacy)))
            var sends = 0
            val gateway = object : PigMeasurementGateway {
                override suspend fun send(input: PigMeasurementCommandInput): CommandOutcome {
                    sends++
                    if (input is RecordPigBackfatInput) error("Response lost")
                    return CommandOutcome.Success(PigMeasurementReceipt(input.operationName, input.targetPigIds.toList()).encode())
                }
            }
            val sync = PigMeasurementSync(queue, gateway, {}, { QueueContext(scope, lease.revision, true, true) })
            runBlocking { sync.sync(lease); sync.sync(lease) }
            assertEquals(1, sends)
            assertEquals(CommandStatus.SYNCED, queue.list(scope).single().record.status)
            val backfat = RecordPigBackfatInput(pig.id, BigDecimal("20"), null, taskId = "task")
            queue.enqueueMeasurements(scope, "uncertain", listOf(backfat), System.currentTimeMillis())
            runBlocking { sync.sync(lease); sync.sync(lease) }
            assertEquals(2, sends)
            assertEquals(CommandStatus.UNCERTAIN, queue.list(scope).last().record.status)
            val other = backfat.copy(pigId = "other")
            queue.enqueue(scope, "atomic:1", other.copy(millimetres = BigDecimal("19")), emptySet(), 1)
            assertThrows(IllegalArgumentException::class.java) { queue.enqueueMeasurements(scope, "atomic", listOf(backfat, other), 2) }
            assertFalse(queue.list(scope).any { it.record.operationId == "atomic:0" })
        } finally {
            queue.close(); cache.close()
            context.deleteDatabase(name); context.deleteDatabase("$name-cache")
        }
    }
}
