package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.pigs.PigProfile

/** The legacy endpoint consumes cumulative categories, never visit increments. */
data class FarrowingObservation(val status: FarrowingStatus, val counts: List<PigletCount>, val firstAt: String?, val lastAt: String?,
    val stock: Int, val adopt: Int, val foster: Int, val identities: List<String>, val records: List<String>)
internal fun farrowingCounts(counts: List<PigletCount>) = FarrowingPigletType.entries.map { type -> PigletCount(type, counts.singleOrNull { it.type == type }?.count ?: 0) }
internal fun farrowingTotal(counts: List<PigletCount>): Int = counts.fold(0) { n, count -> Math.addExact(n, count.count) }
internal fun farrowingRecordKey(record: FarrowingRecord): String = listOf(record.id.toString(), matingTimeKey(record.submittedAt), record.aliveCount.toString(), record.deadCount.toString(), record.operatorId)
    .joinToString("") { it?.let { value -> "${value.length}:$value" } ?: "-1:" }
internal fun farrowingObservation(row: FarrowingPig): FarrowingObservation = requireNotNull(row.result).let { result ->
    FarrowingObservation(result.status, farrowingCounts(result.counts), matingTimeKey(result.firstAt), matingTimeKey(result.lastAt), result.noIdentityCount,
        result.adoptCount, result.fosterCount, result.identities.map { listOf(it.sequence, it.birthWeight?.stripTrailingZeros()?.toPlainString(), it.earTag, it.earNotch, it.sex).joinToString("|") }.sorted(),
        result.records.map(::farrowingRecordKey).sorted())
}
data class FarrowingQuickContext(val metadata: TaskMetadata, val task: FarrowingTask, val pig: PigProfile, val cached: Boolean = false) {
    init { require(metadata.id == task.id && metadata.kind == ProductionTaskKind.FARROWING && metadata.farmId == task.farmId && metadata.batch.id == task.batchId && pig.farmId == task.farmId) }
    val row get() = task.pigs.singleOrNull { it.id == pig.id }
    val eligible get() = metadata.status in setOf(ProductionTaskStatus.RUNNING, ProductionTaskStatus.SCHEDULED, ProductionTaskStatus.PLANNED) && task.status in setOf("RUNNING", "SCHEDULED", "PLANNED") &&
        pig.lifecycle == "ACTIVE" && pig.sex != "MALE" && pig.role in setOf("PRODUCTION_SOW", "BREEDER_GILT") && pig.currentBatchId == task.batchId &&
        metadata.pigs.any { it.id == pig.id && !it.disabled } && row?.let { !it.disabled && it.result?.disabled == false &&
            it.result.ledger == null && it.result.status != FarrowingStatus.COMPLETED && it.location.locationCode == pig.locationCode && it.location.unitId == pig.location?.unitId } == true
}
data class FarrowingQuickDraft(val counts: List<PigletCount>, val completed: Boolean = false) {
    init { require(counts.size == FarrowingPigletType.entries.size && counts.map { it.type }.toSet() == FarrowingPigletType.entries.toSet()); farrowingTotal(counts) }
}
data class RecordFarrowingInput(override val taskId: String, val pigId: String, val batchId: String, val role: String,
    val locationCode: String?, val unitId: String?, val occurredAt: String, val counts: List<PigletCount>, val completed: Boolean,
    val baseline: FarrowingObservation?, val previousOperation: String? = null, val joinOperation: String? = null) : CommandInput {
    override val operationName get() = "RecordTaskFarrowing"
    override val productionType get() = "farrowing"
    override val targetPigIds get() = setOf(pigId)
    init {
        require(listOf(taskId, pigId, batchId).all(String::isNotBlank) && role in setOf("PRODUCTION_SOW", "BREEDER_GILT")); TimestampAdapter.validate(occurredAt)
        require(previousOperation == null || previousOperation.isNotBlank())
        FarrowingQuickDraft(counts, completed)
        require(counts == farrowingCounts(counts))
        require(if(joinOperation == null) baseline != null else baseline == null && joinOperation.isNotBlank() && previousOperation == null)
        baseline?.let {
            require(it.counts == farrowingCounts(it.counts) && it.status != FarrowingStatus.COMPLETED)
            require(farrowingCountsIncrease(it.counts,counts))
        }
        require(farrowingTotal(counts) > 0) // A zero snapshot otherwise silently completes in the legacy API.
    }
}
internal fun farrowingCountsIncrease(before: List<PigletCount>, after: List<PigletCount>): Boolean =
    FarrowingPigletType.entries.all { type -> after.single { it.type == type }.count >= before.single { it.type == type }.count }
internal fun farrowingReadback(input: RecordFarrowingInput, before: FarrowingObservation, row: FarrowingPig): Boolean {
    val result = row.result?.takeIf { it.ledger == null } ?: return false
    val after = farrowingObservation(row)
    if(after.counts != farrowingCounts(input.counts) || after.status != (if(input.completed) FarrowingStatus.COMPLETED else FarrowingStatus.FARROWING)) return false
    if(after.lastAt != matingTimeKey(input.occurredAt) || after.firstAt != (before.firstAt ?: matingTimeKey(input.occurredAt))) return false
    if(!after.records.containsAll(before.records)) return false
    val new = result.records.filter { farrowingRecordKey(it) !in before.records }.singleOrNull() ?: return false
    val alive = input.counts.filter { it.type in setOf(FarrowingPigletType.HEALTHY, FarrowingPigletType.WEAK, FarrowingPigletType.MALFORMED) }.sumOf { it.count }
    val dead = farrowingTotal(input.counts) - alive
    return pregnancySameTime(new.submittedAt, input.occurredAt) && new.aliveCount == alive && new.deadCount == dead
}
