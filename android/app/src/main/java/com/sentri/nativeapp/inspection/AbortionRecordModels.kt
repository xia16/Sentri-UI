package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.ProductionBatch
import com.sentri.nativeapp.production.ProductionTaskKind
import com.sentri.nativeapp.production.ProductionTaskStatus

/** Labels verified against production Figma psrxDa9LRWLdTL9XMZmWdc / 2572:19676. */
enum class AbortionCause { VIRAL_INFECTION, BACTERIAL_INFECTION, MIXED_INFECTION, STRESS_RESPONSE, FEED_ISSUE, OTHER }
internal fun abortionEligible(pig: PigProfile): Boolean = pig.lifecycle == "ACTIVE" && pig.sex != "MALE" &&
    pig.role in setOf("PRODUCTION_SOW", "BREEDER_GILT") && heatProductionStatus(pig) in setOf("MATED", "PREGNANT") &&
    pig.productionStatus !in setOf("FARROWED", "LACTATING") &&
    (pig.lastMatingAt == null || listOfNotNull(pig.lastFarrowingAt, pig.lastLactationAt).all {
        TimestampInstant.seconds(it) < TimestampInstant.seconds(pig.lastMatingAt)
    })
data class AbortionRecordContext(val pig: PigProfile, val batch: ProductionBatch?, val defaultBatch: ProductionBatch?) {
    init {
        require(pig.currentBatchId == batch?.id && (batch == null || batch.farmId == pig.farmId))
        require(defaultBatch == null || defaultBatch.farmId == pig.farmId)
    }
    val productionBatch get() = batch?.takeUnless { it.isDefaultBatch }
    val expectedBatchId get() = batch?.let { "${it.lineId}-default" }
    val exitReady get() = batch == null || defaultBatch?.let {
        it.id == expectedBatchId && it.isDefaultBatch && it.lineId == batch.lineId
    } == true
    val eligible get() = abortionEligible(pig)
    val streamIds get() = productionBatch?.tasks.orEmpty().filter {
        it.kind in setOf(ProductionTaskKind.PREGNANCY, ProductionTaskKind.FARROWING) && it.status != ProductionTaskStatus.COMPLETED
    }.map { it.id }.toSet()
}
data class AbortionRecordDraft(val cause: AbortionCause, val note: String = "") {
    init { require(note.length <= 500 && (cause != AbortionCause.OTHER || note.isNotBlank())) }
}
/** Cause is retained locally; the legacy API has no cause or note fields. */
data class RecordAbortionInput(val pigId: String, val abortionAt: String, val cause: AbortionCause, val note: String,
    val originBatchId: String?, val targetBatchId: String?, val lineId: String?, val streamIds: Set<String>,
    val expectedRole: String, val expectedStatus: String, val previousMatingAt: String?, val previousFarrowingAt: String?,
    val locationCode: String?, val unitId: String?, val sourceFarrowingTaskId: String? = null) : CommandInput {
    override val operationName get() = "RecordAbortionBatch"
    override val productionType get() = "abortion-record"
    override val taskId: String? get() = null
    override val targetPigIds get() = setOf(pigId)
    init {
        require(pigId.isNotBlank() && expectedRole in setOf("PRODUCTION_SOW", "BREEDER_GILT") && expectedStatus in setOf("MATED", "PREGNANT"))
        require(sourceFarrowingTaskId == null || sourceFarrowingTaskId.isNotBlank() &&
            sourceFarrowingTaskId in streamIds && originBatchId != null && !unitId.isNullOrBlank())
        AbortionRecordDraft(cause, note)
        TimestampAdapter.validate(abortionAt); previousMatingAt?.let(TimestampAdapter::validate); previousFarrowingAt?.let(TimestampAdapter::validate)
        require(listOfNotNull(originBatchId, targetBatchId, lineId).all(String::isNotBlank) && streamIds.all(String::isNotBlank))
        require(if(originBatchId == null) targetBatchId == null && lineId == null && streamIds.isEmpty()
            else lineId != null && targetBatchId == "${lineId}-default")
    }
}
data class AbortionRecordResult(val operationId: String, val status: CommandStatus, val input: RecordAbortionInput)
internal fun abortionPreconditions(input: RecordAbortionInput, facts: AbortionRecordContext): Boolean = facts.eligible && facts.exitReady &&
    facts.pig.id == input.pigId && facts.pig.role == input.expectedRole && heatProductionStatus(facts.pig) == input.expectedStatus &&
    facts.pig.currentBatchId == input.originBatchId && facts.expectedBatchId == input.targetBatchId && facts.batch?.lineId == input.lineId &&
    facts.streamIds == input.streamIds && facts.pig.locationCode == input.locationCode && facts.pig.location?.unitId == input.unitId &&
    abortionSameTime(input.previousMatingAt, facts.pig.lastMatingAt) && abortionSameTime(input.previousFarrowingAt, facts.pig.lastFarrowingAt)
private fun abortionSameTime(a: String?, b: String?) = a == null && b == null || pregnancySameTime(a, b)
internal fun abortionReflected(input: RecordAbortionInput, pig: PigProfile, streamsLeft: Boolean): Boolean =
    pig.id == input.pigId && pig.productionStatus == "NOT_IN_ESTRUS" && pig.currentBatchId == input.targetBatchId && streamsLeft
