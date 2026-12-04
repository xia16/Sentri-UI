package com.sentri.nativeapp.health

import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.therapy.PrescriptionTherapyInput
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/** Only explicit user changes create a new operation. Retry always uses the saved HealthRequest. */
object HealthRequests {
    private fun request(operation: HealthOperation, pigs: List<String>, at: String, body: JSONObject): HealthRequest {
        TimestampAdapter.validate(at)
        require(pigs.distinct().size == pigs.size && pigs.all(String::isNotBlank))
        val id = UUID.randomUUID().toString()
        body.put("client_operation_id", id)
        body.put(if (operation == HealthOperation.COMPLETE_TASK) "completed_at" else "recorded_at", at)
        return HealthRequest(operation, id, pigs.toList(), body.toString())
    }
    fun record(pigs: List<String>, entries: List<ConditionCatalogueItem>, care: ConditionCare, note: String, at: String): HealthRequest {
        require(pigs.isNotEmpty() && entries.isNotEmpty() && entries.all { it.active })
        require(entries.map { it.kind to it.id }.distinct().size == entries.size)
        return request(HealthOperation.RECORD, pigs, at, JSONObject().put("pig_ids", JSONArray(pigs))
            .put("conditions", JSONArray(entries.map { JSONObject().put("catalogue_id", it.id).put("catalogue_kind", it.kind.name)
                .put("care", care.name).put("note", note) })))
    }
    fun edit(condition: PigCondition, entry: ConditionCatalogueItem, care: ConditionCare, note: String, at: String): HealthRequest {
        val sameReference = condition.catalogueId == entry.id && condition.kind == entry.kind
        require(condition.status == ConditionStatus.ACTIVE && (entry.active || sameReference))
        val patch = JSONObject().put("care", care.name).put("note", note)
        if (!sameReference) patch.put("catalogue_ref", JSONObject().put("id", entry.id).put("kind", entry.kind.name))
        return request(HealthOperation.EDIT, listOf(condition.pigId), at, JSONObject().put("condition_id", condition.id)
            .put("expected_version", condition.version).put("patch", patch))
    }
    /** Care and note edits retain the original catalogue identity, even if its item is retired or absent. */
    fun editCare(condition: PigCondition, care: ConditionCare, note: String, at: String): HealthRequest {
        require(condition.status == ConditionStatus.ACTIVE)
        return request(HealthOperation.EDIT, listOf(condition.pigId), at, JSONObject().put("condition_id", condition.id)
            .put("expected_version", condition.version).put("patch", JSONObject().put("care", care.name).put("note", note)))
    }
    fun resolve(conditions: List<PigCondition>, outcome: ConditionStatus, note: String, at: String): HealthRequest {
        require(conditions.isNotEmpty() && conditions.all { it.status == ConditionStatus.ACTIVE } && outcome != ConditionStatus.ACTIVE)
        require(conditions.map { it.id }.distinct().size == conditions.size)
        return request(HealthOperation.RESOLVE, conditions.map { it.pigId }.distinct(), at, JSONObject().put("outcome", outcome.name)
            .put("note", note).put("items", JSONArray(conditions.map { JSONObject().put("condition_id", it.id).put("expected_version", it.version) })))
    }
    /** Preserve each case's note when the worker only changes Care. One atomic command for all changed cases. */
    fun editCareMany(conditions: List<PigCondition>, care: ConditionCare?, note: String?, at: String): HealthRequest {
        require(conditions.isNotEmpty() && conditions.map { it.id }.distinct().size == conditions.size)
        require(conditions.all { it.status == ConditionStatus.ACTIVE })
        return request(HealthOperation.EDIT_MANY, conditions.map { it.pigId }.distinct(), at, JSONObject().put("items", JSONArray(conditions.map { c ->
            val patch = JSONObject()
            care?.let { patch.put("care", it.name) }
            note?.let { patch.put("note", it) }
            JSONObject().put("condition_id", c.id).put("expected_version", c.version).put("patch", patch)
        })))
    }
    fun treatment(pig: String, condition: PigCondition?, therapy: PrescriptionTherapyInput, at: String, note: String = ""): HealthRequest {
        return treatment(listOf(pig), listOfNotNull(condition).associateBy { it.pigId }, therapy, at, note)
    }
    /** Fixed targets, lot and per-pig amounts are persisted together before the first send. */
    fun treatment(pigs: List<String>, conditions: Map<String, PigCondition>, therapy: PrescriptionTherapyInput, at: String, note: String = "",
        lotId: String? = null, targetDoses: List<HealthTargetDose> = emptyList()): HealthRequest {
        require(pigs.isNotEmpty() && conditions.all { (pig, condition) -> pig in pigs && condition.pigId == pig && condition.status == ConditionStatus.ACTIVE })
        require(therapy.dosage.signum() > 0 && therapy.unit.isNotBlank())
        require(lotId == null || lotId.isNotBlank())
        require(targetDoses.map { it.pigId }.distinct().size == targetDoses.size && targetDoses.all { it.pigId in pigs && it.dosage.signum() > 0 && it.unit.isNotBlank() })
        val body = JSONObject()
            .put("targets", JSONArray(pigs.map { pig -> JSONObject().put("target_id", pig).put("condition_id", conditions[pig]?.id ?: JSONObject.NULL) }))
            .put("therapy", JSONObject().put("treatment_id", therapy.treatmentId).put("medication_id", therapy.medicationId)
                .put("medication_catalog_id", therapy.medicationCatalogId ?: JSONObject.NULL).put("dosage", therapy.dosage.toPlainString())
                .put("unit", therapy.unit).put("start_date", at).put("times", 1).put("interval", JSONObject.NULL))
            .put("execute_immediately", true).put("remark", note)
        lotId?.let { body.put("inventory_lot_id", it) }
        if (targetDoses.isNotEmpty()) body.put("target_doses", JSONArray(targetDoses.map { JSONObject().put("target_id", it.pigId)
            .put("dosage", it.dosage.toPlainString()).put("unit", it.unit) }))
        return request(HealthOperation.CREATE_THERAPY, pigs, at, body)
    }
    fun complete(task: HealthTask, at: String): HealthRequest {
        require(task.executable && task.round > 0)
        return request(HealthOperation.COMPLETE_TASK, listOf(task.targetId), at, JSONObject().put("task_id", task.taskId)
            .put("target_ids", JSONArray(listOf(task.targetId))).put("rounds", JSONArray().put(JSONObject()
                .put("target_id", task.targetId).put("expected_round", task.round))))
    }
    fun catalogue(entry: ConditionCatalogueItem?, kind: ConditionKind, cn: String, en: String, farm: String, archive: Boolean, at: String, category: ConditionCategory? = null): HealthRequest {
        require(entry == null || entry.editable(farm))
        require(!archive || entry != null)
        require(archive || cn.isNotBlank() || en.isNotBlank())
        require(entry != null || category != null && category.kind == kind && (category.cn.isNotBlank() || category.en.isNotBlank()))
        val body = JSONObject()
        if (entry == null) requireNotNull(category).let { c ->
            if (c.cn.isNotBlank()) body.put("category_cn", c.cn)
            if (c.en.isNotBlank()) body.put("category_en", c.en)
        }
        val operation = if (entry == null) { body.put("kind", kind.name); HealthOperation.ADD_CATALOGUE }
            else { body.put("catalogue_id", entry.id).put("expected_version", entry.version)
                if (archive) HealthOperation.ARCHIVE_CATALOGUE else HealthOperation.EDIT_CATALOGUE }
        if (!archive) body.put("name_cn", cn.trim().ifBlank { null } ?: JSONObject.NULL).put("name_en", en.trim().ifBlank { null } ?: JSONObject.NULL)
        return request(operation, emptyList(), at, body)
    }
    fun brand(materialId: String, cn: String, en: String, withdrawalDays: Int?, at: String): HealthRequest {
        require(materialId.isNotBlank() && (cn.isNotBlank() || en.isNotBlank()))
        require(withdrawalDays == null || withdrawalDays >= 0)
        val body = JSONObject().put("inventory_id", "MAIN").put("material_id", materialId)
        if (cn.isNotBlank()) body.put("brand_cn", cn.trim())
        if (en.isNotBlank()) body.put("brand_en", en.trim())
        withdrawalDays?.let { body.put("withdrawal_days", it) }
        // quantity=0 is invalid. Omission registers a zero-balance lot without inventing stock/location.
        return request(HealthOperation.ADD_BRAND, emptyList(), at, body)
    }

}
