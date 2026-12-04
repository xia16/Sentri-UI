package com.sentri.nativeapp.health

import com.sentri.nativeapp.pigs.ScopeLease
import java.math.BigDecimal

enum class ConditionCare { NO_ACTION_NEEDED, MONITOR, TREAT_IN_PLACE, MOVE_TO_HOSPITAL_PEN }
enum class ConditionStatus { ACTIVE, RECOVERED, ENTERED_IN_ERROR }
enum class ConditionKind { DISEASE, SYMPTOM }
data class PigCondition(val id: String, val pigId: String, val catalogueId: String, val kind: ConditionKind,
    val nameCn: String, val nameEn: String, val care: ConditionCare, val note: String?, val status: ConditionStatus,
    val version: Int, val startedAt: String, val closedAt: String?, val closureNote: String?,
    val recordedBy: String? = null, val closedBy: String? = null)
data class ConditionCatalogueItem(val id: String, val farmId: String?, val kind: ConditionKind,
    val nameCn: String, val nameEn: String, val categoryCn: String, val categoryEn: String,
    val source: String, val active: Boolean, val version: Int) {
    fun editable(farm: String) = farmId == farm && source != "BUILTIN" && active
}
data class HealthTask(val taskId: String, val therapyId: String, val targetId: String, val conditionId: String?,
    val prescriptionId: String?, val round: Int, val totalRounds: Int, val status: String, val removed: Boolean,
    val executedAt: String?, val scheduledAt: String?, val medicineCn: String, val medicineEn: String,
    val dosage: BigDecimal?, val unit: String?, val lotId: String? = null, val lotName: String? = null,
    val withdrawalDays: Int? = null, val withdrawalUntil: String? = null, val executedBy: String? = null) {
    // A condition's closure never removes a remaining treatment task.
    val executable get() = !removed && status == "InProgress" && round > 0 && round <= totalRounds
}
data class HealthWithdrawal(val status: String, val until: String?, val administrations: Int)
data class PigHealthWorkspace(val pigId: String, val conditions: List<PigCondition>, val tasks: List<HealthTask>, val lifecycle: String? = null,
    val withdrawal: HealthWithdrawal? = null)
data class HealthTargetDose(val pigId: String, val dosage: BigDecimal, val unit: String)
enum class HealthOperation { RECORD, EDIT, EDIT_MANY, RESOLVE, CREATE_THERAPY, COMPLETE_TASK, ADD_CATALOGUE, EDIT_CATALOGUE, ARCHIVE_CATALOGUE, ADD_BRAND }
/** inputJson is frozen before first transmission, including ID, timestamp, versions and task rounds. */
data class HealthRequest(val operation: HealthOperation, val operationId: String, val pigIds: List<String>, val inputJson: String)
enum class HealthRequestStatus { PENDING, ACCEPTED, REJECTED }
data class SavedHealthRequest(val request: HealthRequest, val status: HealthRequestStatus, val errorCode: String? = null,
    val conditionErrors: Map<String, String> = emptyMap(), val resultId: String? = null)
data class HealthSnapshot(val pigs: List<PigHealthWorkspace>, val catalogue: List<ConditionCatalogueItem>, val requests: List<SavedHealthRequest>)
interface HealthService {
    suspend fun saved(lease: ScopeLease): List<SavedHealthRequest> = emptyList()
    suspend fun load(lease: ScopeLease, pigs: List<String>): HealthSnapshot
    suspend fun submit(lease: ScopeLease, request: HealthRequest): SavedHealthRequest
}

/** Categories are bilingual tuples, not the ID of an example catalogue item. */
data class ConditionCategory(val kind: ConditionKind, val cn: String, val en: String) {
    fun label(chinese: Boolean) = if (chinese) cn.ifBlank { en } else en.ifBlank { cn }
}
fun availableConditionCategories(entries: List<ConditionCatalogueItem>): List<ConditionCategory> =
    entries.filter { it.active && (it.categoryCn.isNotBlank() || it.categoryEn.isNotBlank()) }
        .map { ConditionCategory(it.kind, it.categoryCn, it.categoryEn) }.distinct()
/** The single Name field writes only the supplied language; an English-only name remains English-only. */
fun conditionNameParts(name: String): Pair<String, String> = if (name.any { it.code in 0x3400..0x9fff }) name.trim() to "" else "" to name.trim()
