package com.sentri.nativeapp.inspection

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.type.ProductionPregnancyRecordItemStrawberryInput
import com.sentri.nativeapp.graphql.type.ProductionRecordPregnancyBatchCommandStrawberryInput
import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import java.text.SimpleDateFormat
import java.util.*

internal fun canRecordPregnant(pig: PigProfile): Boolean = pig.lifecycle=="ACTIVE" && pig.sex!="MALE" && when(pig.role) {
    "PRODUCTION_SOW" -> heatProductionStatus(pig) in setOf("NOT_IN_ESTRUS","IN_ESTRUS","MATED","PREGNANT")
    "BREEDER_GILT" -> heatProductionStatus(pig)=="FATTENING"
    else -> false
}
data class PregnantRecordContext(val pig: PigProfile, val batch: ProductionBatch?) {
    init { require(pig.currentBatchId == batch?.id && (batch == null || batch.farmId == pig.farmId)) }
    val productionBatch get() = batch?.takeUnless { it.isDefaultBatch }
    val eligible get() = canRecordPregnant(pig) && productionBatch == null
}
internal fun pregnantJoinCandidate(batch: ProductionBatch): Boolean = !batch.isDefaultBatch &&
    batch.status in setOf(ProductionBatchStatus.PLANNING, ProductionBatchStatus.STARTED) &&
    batch.tasks.any { it.kind == ProductionTaskKind.MATING && it.status == ProductionTaskStatus.COMPLETED } &&
    batch.tasks.any { it.kind == ProductionTaskKind.FARROWING && it.status in setOf(ProductionTaskStatus.PLANNED, ProductionTaskStatus.SCHEDULED, ProductionTaskStatus.RUNNING) }
internal fun reliablePregnancyMatingAt(pig: PigProfile, now: Long = System.currentTimeMillis()): String? = pig.lastMatingAt?.takeIf { at -> runCatching {
    val value = TimestampInstant.seconds(at)
    value <= java.math.BigDecimal.valueOf(now, 3) && listOfNotNull(pig.lastFarrowingAt, pig.lastLactationAt).all { value > TimestampInstant.seconds(it) }
}.getOrDefault(false) }
internal fun pregnancyMatingDay(at: String): String = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT)
    .format(Date(TimestampInstant.seconds(at).movePointRight(3).toLong()))
internal fun pregnancyMatingAtForDay(day: String, seed: String?): Pair<String, Boolean> {
    require(Regex("\\d{4}-\\d{2}-\\d{2}").matches(day))
    if (seed != null && pregnancyMatingDay(seed) == day) return seed to false
    val formatter = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply { isLenient = false }
    val date = requireNotNull(formatter.parse(day)); require(formatter.format(date) == day)
    return SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.ROOT).apply { timeZone = TimeZone.getTimeZone("UTC") }.format(date) to true
}
data class RecordPregnantInput(val pigId: String, val matingAt: String, val matingDay: String, val dateOnly: Boolean,
    val recordedAt: String, val originBatchId: String?, val targetBatchId: String?, val expectedRole: String,
    val expectedStatus: String, val previousMatingAt: String?, val locationCode: String?, val unitId: String?) : CommandInput {
    override val operationName get() = "RecordPregnancyBatch"
    override val productionType get() = "pregnancy-record"
    override val taskId: String? get() = null
    override val targetPigIds get() = setOf(pigId)
    init {
        require(pigId.isNotBlank() && expectedRole.isNotBlank() && expectedStatus.isNotBlank())
        require(listOfNotNull(originBatchId,targetBatchId).all(String::isNotBlank))
        RecordDay.parse(matingDay)
        TimestampAdapter.validate(matingAt); TimestampAdapter.validate(recordedAt); previousMatingAt?.let(TimestampAdapter::validate)
        require(TimestampInstant.seconds(matingAt) <= TimestampInstant.seconds(recordedAt))
    }
    fun graphql() = ProductionRecordPregnancyBatchCommandStrawberryInput(records = Optional.Present(listOf(
        ProductionPregnancyRecordItemStrawberryInput(pig_id = pigId, mating_at = Optional.Present(matingAt), next_batch_id = Optional.Present(targetBatchId)))))
}
data class PregnantRecordDraft(val matingAt: String, val matingDay: String, val dateOnly: Boolean, val batchId: String? = null)
data class PregnantRecordResult(val operationId: String, val status: CommandStatus, val input: RecordPregnantInput)
internal fun pregnantRecordPreconditions(input: RecordPregnantInput, facts: PregnantRecordContext): Boolean = facts.eligible &&
    facts.pig.id == input.pigId && facts.pig.role == input.expectedRole && heatProductionStatus(facts.pig) == input.expectedStatus &&
    facts.pig.currentBatchId == input.originBatchId && facts.pig.locationCode == input.locationCode && facts.pig.location?.unitId == input.unitId &&
    (input.previousMatingAt == null && facts.pig.lastMatingAt == null || pregnancySameTime(input.previousMatingAt,facts.pig.lastMatingAt))
internal fun pregnantRecordReflected(input: RecordPregnantInput, pig: PigProfile): Boolean = pig.id == input.pigId &&
    pig.productionStatus == "PREGNANT" && pregnancySameTime(input.matingAt,pig.lastMatingAt) && pig.currentBatchId == (input.targetBatchId ?: input.originBatchId)
