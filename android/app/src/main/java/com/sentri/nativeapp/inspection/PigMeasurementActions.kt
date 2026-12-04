package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.pigs.ScopeLease
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.math.BigDecimal
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

internal val measurementActions = setOf(InspectionVerifyAction.WEIGHT, InspectionVerifyAction.BACKFAT,
    InspectionVerifyAction.TEMPERATURE)
internal fun backfatEligible(pig: PigProfile) = pig.lifecycle == "ACTIVE" && pig.sex != "MALE" &&
    pig.role in setOf("BREED", "SOW", "GILT", "PRODUCTION_SOW", "BREEDER_GILT")

/** Preserves the original observation time and task provenance, independently of upload time. */
internal fun measurementCommands(taskId: String, pigs: List<PigProfile>, input: VerifyInput,
    at: Long): List<PigMeasurementCommandInput> {
    require(taskId.isNotBlank() && input.action in measurementActions && input.pigIds.isNotEmpty())
    require(input.pigIds.distinct().size == input.pigIds.size && pigs.map { it.id }.distinct().size == pigs.size)
    val subjects = pigs.associateBy { it.id }
    val selected = input.pigIds.map { requireNotNull(subjects[it]) }
    require(selected.all { it.lifecycle == "ACTIVE" })
    require(input.note.length <= 500)
    val remark = input.note.trim().takeIf(String::isNotEmpty)
    fun value(id: String) = requireNotNull(input.readings[id]?.toBigDecimalOrNull()).also { require(it > BigDecimal.ZERO) }
    val stamp = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
        .apply { timeZone = TimeZone.getTimeZone("UTC") }.format(Date(at))
    return when (input.action) {
        InspectionVerifyAction.WEIGHT -> listOf(RecordPigWeightsInput(selected.map {
            PigWeightItem(it.id, value(it.id), it.earTag, it.locationCode)
        }, null, stamp, taskId, remark))
        InspectionVerifyAction.BACKFAT -> selected.map {
            require(backfatEligible(it))
            RecordPigBackfatInput(it.id, value(it.id), null, stamp, it.locationCode,
                remark, taskId)
        }
        InspectionVerifyAction.TEMPERATURE -> {
            require(selected.size == 1)
            val pig = selected.single()
            listOf(RecordPigTemperatureInput(pig.id, value(pig.id), TemperatureUnit.Celsius, stamp,
                pig.earTag, pig.location?.penLocation, taskId = taskId, remark = remark))
        }
        else -> error("Unsupported measurement")
    }
}

class PigMeasurementActions(private val queue: SqliteCommandQueue, private val check: (ScopeLease) -> Unit,
    private val onSaved: (ScopeLease, QueuedCommand) -> Unit = { _, _ -> }) {
    internal suspend fun save(lease: ScopeLease, task: String, pigs: List<PigProfile>, input: VerifyInput,
        operationId: String, at: Long): List<QueuedCommand> = withContext(Dispatchers.IO) {
        check(lease)
        require(pigs.all { it.farmId == lease.scope.farmId })
        val commands = measurementCommands(task, pigs, input, at)
        check(lease)
        val saved = queue.enqueueMeasurements(lease.scope, operationId, commands, at)
        saved.forEach { runCatching { onSaved(lease, it) } }
        saved
    }
}
