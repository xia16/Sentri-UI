package com.sentri.nativeapp.health

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.*
import com.sentri.nativeapp.graphql.type.*
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.pigs.ScopeLease
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONObject

class GraphqlHealthService(private val executor: GraphqlExecutor, private val outbox: HealthOutbox,
    private val check: (ScopeLease) -> Unit) : HealthService {
    private val mutex = Mutex()
    override suspend fun saved(lease: ScopeLease): List<SavedHealthRequest> = withContext(Dispatchers.IO) { check(lease); outbox.list(lease.scope) }
    override suspend fun load(lease: ScopeLease, pigs: List<String>): HealthSnapshot = withContext(Dispatchers.IO) {
        check(lease); require(pigs.isNotEmpty() && pigs.distinct().size == pigs.size)
        val farm = lease.scope.farmId
        val catalogue = executor.query(NativeConditionCatalogueQuery(farm)).rows.map {
            valid(it.farm_id == null || it.farm_id == farm)
            ConditionCatalogueItem(it.id, it.farm_id, ConditionKind.valueOf(it.kind), it.name_cn, it.name_en,
                it.category_cn, it.category_en, it.source, it.is_active, it.version)
        }
        val workspaces = pigs.map { id ->
            check(lease)
            val data = executor.query(NativePigConditionsQuery(farm, id))
            val pig = data.pigs.singleOrNull() ?: throw ApiFailure.Protocol()
            valid(pig.id == id && pig.farm_id == farm)
            val conditions = pig.conditions.map {
                valid(it.farm_id == farm && it.pig_id == id && it.id.isNotBlank() && it.version >= 0)
                it.created_by_user?.let { user -> valid(user.farm_id == farm) }
                it.closed_by_user?.let { user -> valid(user.farm_id == farm) }
                PigCondition(it.id, it.pig_id, it.catalogue_id, ConditionKind.valueOf(it.catalogue_kind), it.name_cn, it.name_en,
                    ConditionCare.valueOf(it.care), it.note, ConditionStatus.valueOf(it.status), it.version, it.started_at, it.closed_at, it.closure_note, it.created_by_user?.display_name, it.closed_by_user?.display_name)
            }
            val tasks = data.tasks.map { task ->
                valid(task.farm_id == farm && task.target_id == id)
                val therapy = task.therapy ?: throw ApiFailure.Protocol()
                valid(therapy.farm_id == farm && therapy.id == task.therapy_id && therapy.prescription_id == task.prescription_id)
                therapy.medication?.let { valid(it.farm_id == farm && it.id == therapy.medication_id) }
                therapy.prescription?.let { valid(it.farm_id == farm && it.id == task.prescription_id) }
                // Reading this query refreshes Task, Therapy, source prescription, stock, ledger and open demand together.
                therapy.inventory_plans.forEach { plan -> valid(plan.farm_id == farm); plan.stock?.let { valid(it.farm_id == farm) } }
                task.inventory_ledger.forEach { valid(it.farm_id == farm) }
                val material = therapy.inventory_material
                material?.let { valid(it.farm_id == farm && it.material_id == therapy.medication_id) }
                task.executed_by_user?.let { valid(it.farm_id == farm) }
                val materialEn = material?.attributes?.let { org.json.JSONObject(it.encoded).optString("material_name_en").takeUnless { name -> name == "null" } }.orEmpty()
                val snapshotName = task.medication_name_snapshot?.takeIf(String::isNotBlank)
                HealthTask(required(task.task_id), required(task.therapy_id), id, task.condition_id, task.prescription_id,
                    task.times ?: throw ApiFailure.Protocol(), therapy.times ?: throw ApiFailure.Protocol(),
                    required(task.status), task.is_removed ?: throw ApiFailure.Protocol(), task.executed_at, task.scheduled_at,
                    snapshotName ?: material?.name ?: therapy.medication?.name_cn.orEmpty(), snapshotName ?: materialEn.ifBlank { therapy.medication?.name_en.orEmpty() },
                    task.dosage, task.unit, task.inventory_lot_id, task.lot_name_snapshot,
                    task.withdrawal_period_days, task.withdrawal_until, task.executed_by_user?.display_name)
            }
            valid(conditions.map { it.id }.distinct().size == conditions.size)
            valid(tasks.map { Triple(it.taskId, it.targetId, it.round) }.distinct().size == tasks.size)
            PigHealthWorkspace(id, conditions, tasks, pig.lifecycle_status.rawValue, pig.withdrawal?.let {
                HealthWithdrawal(required(it.status), it.withdrawal_until, it.administration_count ?: 0)
            })
        }
        check(lease)
        HealthSnapshot(workspaces, catalogue, outbox.list(lease.scope))
    }
    override suspend fun submit(lease: ScopeLease, request: HealthRequest): SavedHealthRequest = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease)
        val previous = outbox.list(lease.scope).singleOrNull { it.request.operationId == request.operationId }
        require(previous == null || previous.request == request)
        if (previous != null && previous.status != HealthRequestStatus.PENDING) return@withLock previous
        if (previous == null) require(outbox.list(lease.scope).none { it.status == HealthRequestStatus.PENDING &&
            (it.request.pigIds.isEmpty() || request.pigIds.isEmpty() || it.request.pigIds.any(request.pigIds::contains)) })
        // Persist before calling the network; never derive new versions, rounds or timestamps on retry.
        outbox.save(lease.scope, SavedHealthRequest(request, HealthRequestStatus.PENDING))
        val receipt = when {
            previous != null && request.operation == HealthOperation.ADD_BRAND -> confirmedBrand(lease, request)
                ?: SavedHealthRequest(request, HealthRequestStatus.PENDING, "BRAND_RESULT_UNCONFIRMED")
            previous != null && request.operation in setOf(HealthOperation.CREATE_THERAPY, HealthOperation.COMPLETE_TASK) ->
                confirmedOperation(lease, request) ?: execute(request)
            else -> execute(request)
        }
        outbox.save(lease.scope, receipt)
        check(lease)
        receipt
    } }
    /** An explicit retry first checks the caller's successful server receipt, before replaying the frozen command. */
    private suspend fun confirmedOperation(lease: ScopeLease, request: HealthRequest): SavedHealthRequest? {
        val rows = executor.query(NativeHealthOperationQuery(lease.scope.farmId, request.operationId)).rows
        check(lease)
        valid(rows.size <= 1)
        val row = rows.singleOrNull() ?: return null
        valid(row.farm_id == lease.scope.farmId && row.client_operation_id == request.operationId)
        val result = JSONObject(row.result.encoded)
        valid(result.getString("client_operation_id") == request.operationId && result.getString("therapy_id").isNotBlank())
        val tasks = result.getJSONArray("task_ids")
        valid(tasks.length() > 0 && (0 until tasks.length()).all { tasks.getString(it).isNotBlank() })
        if (request.operation == HealthOperation.COMPLETE_TASK) valid((0 until tasks.length()).any {
            tasks.getString(it) == JSONObject(request.inputJson).getString("task_id")
        })
        return SavedHealthRequest(request, HealthRequestStatus.ACCEPTED)
    }
    private suspend fun confirmedBrand(lease: ScopeLease, request: HealthRequest): SavedHealthRequest? {
        val v = JSONObject(request.inputJson)
        val rows = executor.query(NativeHealthBrandReceiptQuery(lease.scope.farmId, v.getString("inventory_id"),
            v.getString("material_id"), request.operationId)).rows
        check(lease)
        valid(rows.size <= 1)
        val row = rows.singleOrNull() ?: return null
        valid(row.farm_id == lease.scope.farmId && row.inventory_id == v.getString("inventory_id") &&
            row.material_id == v.getString("material_id") && row.receipt_line_id == request.operationId && row.input_quantity?.signum() == 0)
        return SavedHealthRequest(request, HealthRequestStatus.ACCEPTED, resultId = required(row.lot_id))
    }
    private suspend fun execute(request: HealthRequest): SavedHealthRequest {
        val v = JSONObject(request.inputJson)
        valid(v.getString("client_operation_id") == request.operationId)
        val id = request.operationId
        fun text(key: String): String? = if (v.isNull(key)) null else v.getString(key)
        fun at() = v.getString("recorded_at")
        fun result(success: Boolean, echoed: String?, code: String?): SavedHealthRequest {
            valid(echoed == id)
            return SavedHealthRequest(request, if (success) HealthRequestStatus.ACCEPTED else HealthRequestStatus.REJECTED, code)
        }
        return when (request.operation) {
            HealthOperation.EDIT_MANY -> {
                val items = v.getJSONArray("items")
                val input = BiosafetyEditConditionsInput(id, (0 until items.length()).map { index ->
                    val item = items.getJSONObject(index); val patch = item.getJSONObject("patch")
                    BiosafetyConditionEditInput(item.getString("condition_id"), item.getInt("expected_version"), BiosafetyConditionPatchInput(
                        care = if (patch.has("care")) Optional.Present(BiosafetyConditionCare.valueOf(patch.getString("care"))) else Optional.Absent,
                        note = if (patch.has("note")) Optional.Present(if (patch.isNull("note")) null else patch.getString("note")) else Optional.Absent))
                }, at())
                val r = executor.mutation(NativeEditConditionsMutation(input)).biosafety.edit_conditions
                if (r.success) valid(r.items.map { it.condition_id }.toSet() == input.items.map { it.condition_id }.toSet() &&
                    r.items.size == input.items.size && r.items.all { it.pig_id in request.pigIds })
                result(r.success, r.client_operation_id, r.error_code).copy(conditionErrors = r.errors.associate { it.condition_id to it.error_code })
            }
            HealthOperation.RECORD -> {
                val pigs = v.getJSONArray("pig_ids"); val entries = v.getJSONArray("conditions")
                val input = BiosafetyRecordConditionsInput(id, (0 until entries.length()).map { index -> val c = entries.getJSONObject(index)
                    BiosafetyConditionCreateInput(BiosafetyConditionCare.valueOf(c.getString("care")), c.getString("catalogue_id"),
                        BiosafetyConditionKind.valueOf(c.getString("catalogue_kind")), Optional.Present(c.getString("note")))
                }, (0 until pigs.length()).map(pigs::getString), at())
                val r = executor.mutation(NativeRecordConditionsMutation(input)).biosafety.record_conditions
                if (r.success) valid(r.items.size == request.pigIds.size * entries.length() &&
                    r.items.map { it.condition_id }.distinct().size == r.items.size &&
                    r.items.all { it.pig_id in request.pigIds && it.condition_id.isNotBlank() } &&
                    r.items.groupingBy { it.pig_id }.eachCount() == request.pigIds.associateWith { entries.length() })
                result(r.success, r.client_operation_id, r.error_code)
            }
            HealthOperation.EDIT -> {
                val patch = v.getJSONObject("patch"); val ref = patch.optJSONObject("catalogue_ref")
                val input = BiosafetyEditConditionInput(id, v.getString("condition_id"), v.getInt("expected_version"),
                    BiosafetyConditionPatchInput(care = Optional.Present(BiosafetyConditionCare.valueOf(patch.getString("care"))),
                        catalogue_ref = ref?.let { Optional.Present(BiosafetyConditionCatalogueRefInput(it.getString("id"), BiosafetyConditionKind.valueOf(it.getString("kind")))) } ?: Optional.Absent,
                        note = Optional.Present(patch.getString("note"))), at())
                val r = executor.mutation(NativeEditConditionMutation(input)).biosafety.edit_condition
                if (r.success) valid(r.items.size == 1 && r.items.single().condition_id == input.condition_id && r.items.single().pig_id in request.pigIds)
                result(r.success, r.client_operation_id, r.error_code)
            }
            HealthOperation.RESOLVE -> {
                val items = v.getJSONArray("items")
                val r = executor.mutation(NativeResolveConditionsMutation(BiosafetyResolveConditionsInput(client_operation_id = id, items =
                    (0 until items.length()).map { items.getJSONObject(it).let { c -> BiosafetyConditionVersionInput(c.getString("condition_id"), c.getInt("expected_version")) } },
                    outcome = BiosafetyConditionStatus.valueOf(v.getString("outcome")), recorded_at = at(), note = Optional.Present(text("note"))))).biosafety.resolve_conditions
                if (r.success) valid(r.items.size == items.length() && r.items.map { it.condition_id }.toSet() == (0 until items.length()).map { items.getJSONObject(it).getString("condition_id") }.toSet())
                result(r.success, r.client_operation_id, r.error_code)
            }
            HealthOperation.CREATE_THERAPY -> {
                val therapy = v.getJSONObject("therapy"); val targets = v.getJSONArray("targets")
                val input = BiosafetyCreateTherapyInput(client_operation_id = id, recorded_at = at(), targets = (0 until targets.length()).map {
                    targets.getJSONObject(it).let { t -> BiosafetyTherapyTargetInput(target_id = t.getString("target_id"), condition_id = Optional.Present(if (t.isNull("condition_id")) null else t.getString("condition_id"))) }
                }, therapy = BiosafetyPrescriptionTherapyParamInput(dosage = therapy.getString("dosage").toBigDecimal(), medication_id = therapy.getString("medication_id"),
                    start_date = therapy.getString("start_date"), treatment_id = therapy.getString("treatment_id"), unit = therapy.getString("unit"),
                    medication_catalog_id = Optional.Present(if (therapy.isNull("medication_catalog_id")) null else therapy.getString("medication_catalog_id")),
                    times = Optional.Present(therapy.getInt("times")), interval = Optional.Present(null)), execute_immediately = Optional.Present(v.getBoolean("execute_immediately")), remark = Optional.Present(v.getString("remark")),
                    inventory_lot_id = if (v.has("inventory_lot_id")) Optional.Present(text("inventory_lot_id")) else Optional.Absent,
                    target_doses = v.optJSONArray("target_doses")?.let { doses -> Optional.Present((0 until doses.length()).map { index ->
                        val dose = doses.getJSONObject(index)
                        val amount = dose.getString("dosage").toDouble(); valid(amount.isFinite() && amount > 0)
                        BiosafetyTherapyTargetDoseInput(amount, dose.getString("target_id"), dose.getString("unit"))
                    }) } ?: Optional.Absent)
                val r = executor.mutation(NativeCreateTherapyMutation(input)).biosafety.create_therapy
                if (r.success) valid(!r.therapy_id.isNullOrBlank() && r.task_ids.isNotEmpty())
                result(r.success, r.client_operation_id, r.error_code)
            }
            HealthOperation.COMPLETE_TASK -> {
                val rounds = v.getJSONArray("rounds"); val targets = v.getJSONArray("target_ids")
                val input = BiosafetyCompleteTherapyTaskInput(completed_at = v.getString("completed_at"), task_id = v.getString("task_id"),
                    client_operation_id = Optional.Present(id), target_ids = Optional.Present((0 until targets.length()).map(targets::getString)),
                    rounds = Optional.Present((0 until rounds.length()).map { rounds.getJSONObject(it).let { r -> BiosafetyTherapyRoundInput(r.getInt("expected_round"), r.getString("target_id")) } }))
                val r = executor.mutation(NativeCompleteTherapyTargetMutation(input)).biosafety.complete_therapy_target
                valid(r.status.rawValue in setOf("SUCCESS", "FAILURE"))
                if (r.status.rawValue == "SUCCESS") valid(r.recordId == input.task_id)
                // Execution uses the legacy response envelope: task ID and errors.code, without an operation-ID echo.
                result(r.status.rawValue == "SUCCESS", id, if (r.status.rawValue == "FAILURE") r.errors.firstNotNullOfOrNull { it.code } ?: "EXECUTION_REJECTED" else null)
            }
            HealthOperation.ADD_CATALOGUE -> executor.mutation(NativeAddConditionCatalogueItemMutation(BiosafetyAddConditionCatalogueItemInput(client_operation_id = id,
                kind = BiosafetyConditionKind.valueOf(v.getString("kind")), recorded_at = at(), name_cn = Optional.Present(text("name_cn")), name_en = Optional.Present(text("name_en")),
                category_cn = if (v.has("category_cn")) Optional.Present(text("category_cn")) else Optional.Absent,
                category_en = if (v.has("category_en")) Optional.Present(text("category_en")) else Optional.Absent)))
                .biosafety.add_condition_catalogue_item.let {
                    if (it.success) valid(!it.item?.id.isNullOrBlank())
                    result(it.success, it.client_operation_id, it.error_code).copy(resultId = it.item?.id)
                }
            HealthOperation.ADD_BRAND -> {
                val line = InventoryReceiveLineInput(materialId = v.getString("material_id"), operationLineId = id,
                    brandNameZh = if (v.has("brand_cn")) Optional.Present(text("brand_cn")) else Optional.Absent,
                    brandNameEn = if (v.has("brand_en")) Optional.Present(text("brand_en")) else Optional.Absent,
                    withdrawalPeriodDays = if (v.has("withdrawal_days")) Optional.Present(v.getInt("withdrawal_days")) else Optional.Absent)
                val r = executor.mutation(NativeRegisterHealthBrandMutation(at(), v.getString("inventory_id"), line)).inventory.receiveInventory
                if (r.success) valid(r.lotIds.size == 1 && r.lotIds.single().isNotBlank())
                result(r.success, id, r.errors.firstOrNull()).copy(resultId = r.lotIds.singleOrNull())
            }
            HealthOperation.EDIT_CATALOGUE -> executor.mutation(NativeEditConditionCatalogueItemMutation(BiosafetyEditConditionCatalogueItemInput(catalogue_id = v.getString("catalogue_id"), client_operation_id = id,
                expected_version = v.getInt("expected_version"), recorded_at = at(), name_cn = Optional.Present(text("name_cn")), name_en = Optional.Present(text("name_en")))))
                .biosafety.edit_condition_catalogue_item.let { result(it.success, it.client_operation_id, it.error_code) }
            HealthOperation.ARCHIVE_CATALOGUE -> executor.mutation(NativeArchiveConditionCatalogueItemMutation(BiosafetyArchiveConditionCatalogueItemInput(v.getString("catalogue_id"), id,
                v.getInt("expected_version"), at()))).biosafety.archive_condition_catalogue_item.let { result(it.success, it.client_operation_id, it.error_code) }
        }
    }
    private fun valid(value: Boolean) { if (!value) throw ApiFailure.Protocol() }
    private fun required(value: String?): String = value?.takeIf(String::isNotBlank) ?: throw ApiFailure.Protocol()
}
