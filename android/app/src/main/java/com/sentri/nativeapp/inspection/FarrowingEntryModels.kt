package com.sentri.nativeapp.inspection

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.type.*
import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*

internal fun canEnterFarrowing(pig: PigProfile): Boolean = canRecordPregnant(pig) ||
    pig.lifecycle == "ACTIVE" && pig.sex != "MALE" && pig.role in setOf("PRODUCTION_SOW","BREEDER_GILT") &&
    pig.batch?.takeIf { it.id == pig.currentBatchId }?.tasks?.any { it.kind == "FARROWING" && it.status in setOf("PLANNED","SCHEDULED","RUNNING") } == true
internal fun farrowingEntryCandidate(batch: ProductionBatch): Boolean = pregnantJoinCandidate(batch) &&
    batch.tasks.count { it.kind == ProductionTaskKind.FARROWING && it.status in farrowingEntryStatuses } == 1
internal val farrowingEntryStatuses = setOf(ProductionTaskStatus.PLANNED,ProductionTaskStatus.SCHEDULED,ProductionTaskStatus.RUNNING)
data class FarrowingEntryContext(val pig: PigProfile, val batch: ProductionBatch?) {
    init { require(pig.currentBatchId == batch?.id && (batch == null || batch.farmId == pig.farmId)) }
    val productionBatch get() = batch?.takeUnless { it.isDefaultBatch }
    val joinAllowed get() = canRecordPregnant(pig) && productionBatch == null
    val tasks get() = productionBatch?.tasks.orEmpty().filter { it.kind == ProductionTaskKind.FARROWING && it.status in farrowingEntryStatuses }
}
data class FarrowingEntryDraft(val batchId: String, val matingAt: String, val matingDay: String, val dateOnly: Boolean,
    val boarId: String, val counts: List<PigletCount>) {
    init { require(batchId.isNotBlank() && boarId.isNotBlank());RecordDay.parse(matingDay);TimestampAdapter.validate(matingAt);FarrowingQuickDraft(counts)
        require(farrowingTotal(counts) > 0 && counts.single { it.type == FarrowingPigletType.OTHER }.count == 0) }
}
data class JoinFarrowingBatchInput(val pigId: String, override val taskId: String, val targetBatchId: String,
    val originBatchId: String?, val role: String, val expectedStatus: String, val previousMatingAt: String?, val previousFarrowingAt: String?,
    val locationCode: String?, val unitId: String?, val matingAt: String, val matingDay: String, val dateOnly: Boolean,
    val boarId: String, val recordedAt: String) : CommandInput {
    override val operationName get() = "JoinFarrowingBatch"
    override val productionType get() = "farrowing"
    override val targetPigIds get() = setOf(pigId)
    init {
        require(listOf(pigId,taskId,targetBatchId,boarId,expectedStatus).all(String::isNotBlank) && role in setOf("PRODUCTION_SOW","BREEDER_GILT"))
        require(originBatchId == null || originBatchId.isNotBlank() && originBatchId != targetBatchId)
        RecordDay.parse(matingDay);TimestampAdapter.validate(matingAt);TimestampAdapter.validate(recordedAt)
        previousMatingAt?.let(TimestampAdapter::validate);previousFarrowingAt?.let(TimestampAdapter::validate)
        require(TimestampInstant.seconds(matingAt) <= TimestampInstant.seconds(recordedAt))
    }
    fun graphql() = ProductionJoinBatchCommandStrawberryInput(batch_id=targetBatchId,pigs=Optional.Present(listOf(
        ProductionBatchPigInput(pig_id=pigId,production_status=Optional.Present(ProductionLineBreederStatus.MATED),
            extra=Optional.Present(ProductionBatchPigExtraInput(mating_extra=Optional.Present(
                ProductionBatchPigMatingExtraInput(mating_at=matingAt,mating_times=Optional.Present(1),mating_with=Optional.Present(listOf(boarId))))))))))
}
internal fun farrowingEntryPreconditions(input: JoinFarrowingBatchInput, facts: FarrowingEntryContext): Boolean = facts.joinAllowed &&
    facts.pig.id == input.pigId && facts.pig.currentBatchId == input.originBatchId && facts.pig.role == input.role && heatProductionStatus(facts.pig) == input.expectedStatus &&
    facts.pig.locationCode == input.locationCode && facts.pig.location?.unitId == input.unitId &&
    (input.previousMatingAt == null && facts.pig.lastMatingAt == null || pregnancySameTime(input.previousMatingAt,facts.pig.lastMatingAt)) &&
    (input.previousFarrowingAt == null && facts.pig.lastFarrowingAt == null || pregnancySameTime(input.previousFarrowingAt,facts.pig.lastFarrowingAt))
internal fun farrowingEntryTarget(input: JoinFarrowingBatchInput, batch: ProductionBatch): Boolean = farrowingEntryCandidate(batch) &&
    batch.id == input.targetBatchId && batch.tasks.any { it.id == input.taskId && it.kind == ProductionTaskKind.FARROWING && it.status in farrowingEntryStatuses }
data class FarrowingEntryResult(val joinOperationId: String, val joinStatus: CommandStatus, val input: JoinFarrowingBatchInput,
    val recordOperationId: String, val recordStatus: CommandStatus, val counts: List<PigletCount>)
