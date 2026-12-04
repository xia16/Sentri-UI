package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*

internal fun heatProductionStatus(pig: PigProfile): String? = pig.breederProductionStatus ?: pig.productionStatus
internal fun canRecordHeat(pig: PigProfile): Boolean = pig.lifecycle == "ACTIVE" && pig.sex != "MALE" && when (pig.role) {
    "PRODUCTION_SOW" -> heatProductionStatus(pig) in setOf("NOT_IN_ESTRUS", "IN_ESTRUS", "MATED", "PREGNANT")
    "BREEDER_GILT" -> heatProductionStatus(pig) == "FATTENING"
    else -> false
}
data class HeatRecordContext(val pig: PigProfile, val batch: ProductionBatch?) {
    init { require(pig.currentBatchId == batch?.id); require(batch == null || pig.farmId == batch.farmId) }
    val productionBatch get() = batch?.takeUnless { it.isDefaultBatch }
    val watched get() = productionBatch?.tasks?.any { it.kind in setOf(ProductionTaskKind.ESTRUS, ProductionTaskKind.MATING,
        ProductionTaskKind.FARROWING, ProductionTaskKind.LACTATION) && it.status != ProductionTaskStatus.COMPLETED } == true
    val offersJoin get() = productionBatch == null || !watched
    val supportsJoin get() = productionBatch == null
    val offersReturn get() = watched && heatProductionStatus(pig) in setOf("IN_ESTRUS", "MATED", "PREGNANT")
    val supportsReturn get() = offersReturn && heatProductionStatus(pig) in setOf("MATED", "PREGNANT")
}
internal fun heatJoinCandidate(batch: ProductionBatch): Boolean = !batch.isDefaultBatch &&
    batch.status in setOf(ProductionBatchStatus.PLANNING, ProductionBatchStatus.STARTED) &&
    batch.tasks.any { it.kind == ProductionTaskKind.MATING && it.status in setOf(ProductionTaskStatus.PLANNED, ProductionTaskStatus.SCHEDULED, ProductionTaskStatus.RUNNING) }

internal fun heatRecordReflected(input: RecordHeatInput, pig: PigProfile): Boolean = pig.id == input.pigId &&
    pregnancySameTime(input.estrusAt, pig.lastEstrusAt) && pig.currentBatchId == when (input.mode) {
        HeatRecordMode.RECORD_ONLY -> input.originBatchId
        else -> input.targetBatchId
    }
internal fun heatRecordPreconditions(input: RecordHeatInput, context: HeatRecordContext): Boolean {
    val pig = context.pig
    if (!canRecordHeat(pig) || pig.id != input.pigId || pig.role != input.expectedRole ||
        heatProductionStatus(pig) != input.expectedStatus || pig.currentBatchId != input.originBatchId ||
        pig.locationCode != input.locationCode || !(input.previousEstrusAt == null && pig.lastEstrusAt == null || pregnancySameTime(input.previousEstrusAt, pig.lastEstrusAt))) return false
    return when (input.mode) {
        HeatRecordMode.RECORD_ONLY -> true
        HeatRecordMode.JOIN_BATCH -> context.offersJoin && context.supportsJoin
        HeatRecordMode.RETURN_TO_DEFAULT -> context.supportsReturn && input.targetBatchId == "${context.productionBatch?.lineId}-default"
    }
}
