package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.network.TimestampAdapter
import org.json.JSONObject

enum class MatingSourceType { BOAR, SEMEN }
data class MatingSource(val type: MatingSourceType, val id: String, val label: String, val donor: String? = null) {
    val key get() = "${type.name}:$id"
}
data class MatingObservation(val count: Int?, val estrusAt: String?, val lastAt: String?, val lastWith: String?, val records: List<String>)
internal fun matingTimeKey(at: String?): String? = at?.let { TimestampInstant.seconds(it).stripTrailingZeros().toPlainString() }
internal fun matingRecordKey(record: MatingRecord): String = listOf(matingTimeKey(record.at), record.times.toString(), record.with, record.operatorId)
    .joinToString("") { value -> value?.let { "${it.length}:$it" } ?: "-1:" }
internal fun matingObservation(pig: MatingPig) = MatingObservation(pig.summary?.count, matingTimeKey(pig.summary?.estrusAt),
    matingTimeKey(pig.summary?.lastAt), pig.summary?.lastWith, pig.records.map(::matingRecordKey).sorted())
internal fun matingSourceMatches(record: MatingRecord, type: MatingSourceType, id: String) = when (type) {
    MatingSourceType.BOAR -> record.boar?.boarId == id || record.semen == null && record.with == id
    MatingSourceType.SEMEN -> record.semen?.semenId == id || record.boar == null && record.with == id
}
internal fun matingBoarEligible(pig: PigProfile) = pig.lifecycle == "ACTIVE" && pig.sex != "FEMALE" && pig.role in setOf("BREEDER_BOAR", "PRODUCTION_BOAR")
internal fun plannedMatingSources(metadata: TaskMetadata): List<MatingSource> = metadata.matingMaterials.mapNotNull { material ->
    val tag = material.boarEarTag?.takeIf(String::isNotBlank) ?: material.boarEarNotch?.takeIf(String::isNotBlank)
    when {
        material.semenId != null && (material.count == null || material.count > 0) ->
            MatingSource(MatingSourceType.SEMEN, material.semenId, material.semenId, tag)
        material.semenId == null && material.boarId != null -> MatingSource(MatingSourceType.BOAR, material.boarId, tag ?: material.boarId)
        else -> null
    }
}.filter { !it.id.startsWith("local-semen-batch:") && !it.id.startsWith("local-semen-storage:") }.distinctBy { it.key }

data class MatingQuickContext(val metadata: TaskMetadata, val task: MatingTask, val pig: PigProfile, val cached: Boolean = false) {
    init { require(metadata.id == task.id && metadata.kind == ProductionTaskKind.MATING && metadata.farmId == task.farmId &&
        metadata.batch.id == task.batchId && pig.farmId == task.farmId) }
    val row get() = task.pigs.singleOrNull { it.id == pig.id }
    val eligible get() = task.status in setOf("RUNNING", "SCHEDULED") && metadata.status in setOf(ProductionTaskStatus.RUNNING, ProductionTaskStatus.SCHEDULED) &&
        pig.lifecycle == "ACTIVE" && pig.sex != "MALE" && pig.role in setOf("PRODUCTION_SOW", "BREEDER_GILT") && pig.currentBatchId == task.batchId &&
        metadata.pigs.any { it.id == pig.id && !it.disabled } && row?.let { !it.disabled && it.location?.locationCode == pig.locationCode && it.location?.unitId == pig.location?.unitId } == true
    val plannedSources get() = plannedMatingSources(metadata)
    private fun configuration(name: String): Double? = metadata.batch.profile?.let { profile -> runCatching {
        val number = JSONObject(profile.encoded).optJSONObject("estrus_detection")?.opt(name) as? Number
        number?.toDouble()?.takeIf { it.isFinite() && it >= 0 }
    }.getOrNull() }
    val targetCount: Int? get() = configuration("mating_times")?.takeIf { it >= 1 && it <= Int.MAX_VALUE && it % 1 == 0.0 }?.toInt()
    val intervalHours: Double? get() = configuration("mating_interval_hours")
}

data class RecordMatingInput(override val taskId: String, val pigId: String, val batchId: String, val expectedRole: String,
    val locationCode: String?, val unitId: String?, val sourceType: MatingSourceType, val sourceId: String,
    val occurredAt: String, val baseline: MatingObservation, val previousOperation: String? = null, val confirmHeat: Boolean = false) : CommandInput {
    override val operationName get() = "RecordMating"
    override val productionType get() = "mating"
    override val targetPigIds get() = setOf(pigId)
    init {
        require(listOf(taskId, pigId, batchId, expectedRole, sourceId).all(String::isNotBlank))
        require(previousOperation == null || previousOperation.isNotBlank())
        require(!sourceId.startsWith("local-semen-batch:") && !sourceId.startsWith("local-semen-storage:"))
        require(baseline.count == null || baseline.count >= 0); TimestampAdapter.validate(occurredAt)
    }
}
data class MatingQuickDraft(val source: MatingSource, val confirmHeat: Boolean = false, val extra: Boolean = false)
