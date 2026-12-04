package com.sentri.nativeapp.production

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.farrowing.FarrowingSowAudit
import com.sentri.nativeapp.farrowing.objects
import com.sentri.nativeapp.farrowing.FarrowingVisitDraft
import com.sentri.nativeapp.pigs.ScopedSnapshotReads
import com.sentri.nativeapp.pigs.SnapshotCache
import com.sentri.nativeapp.farrowing.FarrowingFinishDetails
import com.sentri.nativeapp.graphql.*
import com.sentri.nativeapp.graphql.type.*
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.network.JsonValue
import com.sentri.nativeapp.pigs.ScopeLease
import org.json.JSONArray
import org.json.JSONObject

internal data class LedgerWriteKey(val task: String, val sow: String, val operation: String, val version: Int, val at: String)

internal data class LedgerCandidate(val sow: String, val task: String, val stage: String)

internal class FarrowingLedgerApi(private val executor: GraphqlExecutor, cache: SnapshotCache? = null,
    private val check: (ScopeLease) -> Unit) {
    private val snapshots = cache?.let { ScopedSnapshotReads(it, check) }

    suspend fun operators(lease: ScopeLease, ids: Set<String>): Map<String, String> = scoped(lease) {
        ids.chunked(70).flatMap { executor.query(NativeFarrowingOperatorsQuery(lease.scope.farmId, it)).farm_view_user }
            .mapNotNull { row -> row.display_name?.takeIf(String::isNotBlank)?.let { row.id to it } }.toMap()
    }

    private suspend fun auditPage(lease: ScopeLease, pig: String, offset: Int): List<FarrowingSowAudit> = scoped(lease) {
        val entity = JSONObject().put("entity_type", "pig").put("entity_id", pig)
        executor.query(NativeFarrowingSowAuditQuery(JsonValue(entity.toString()), offset)).production.audit_logs
            .filter { it.farm_id == lease.scope.farmId }.mapNotNull { row ->
                val kind = row.event_type ?: return@mapNotNull null
                FarrowingSowAudit(row.id, kind, row.timestamp, row.operator_detail?.display_name, JSONObject(row.data.encoded))
            }
    }

    suspend fun audit(lease: ScopeLease, pig: String, cacheOnly: Boolean): List<FarrowingSowAudit> =
        snapshots?.read(lease, "farrowing_sow_audit_non_note", pig, cacheOnly,
            fetch = { auditPage(lease, pig, 0) },
            encode = { JSONArray(it.map(FarrowingSowAudit::encode)).toString() },
            decode = { JSONArray(it).objects().map(FarrowingSowAudit::decode) },
            validate = { require(it.distinctBy(FarrowingSowAudit::id).size == it.size) })?.value.orEmpty()

    suspend fun sowDeathReceipt(lease: ScopeLease, pig: String, operation: String): Boolean =
        auditPage(lease, pig, 0).any { it.kind == "PigDeathReported" && it.reportId == operation }
    suspend fun uploadDeathPhoto(lease: ScopeLease, data: String): Pair<String, String> = scoped(lease) {
        val result = executor.mutation(NativeUploadPigDeathImageMutation(
            ProductionUploadPigDeathImageCommandStrawberryInput(data))).production.upload_pig_death_image
        if (result.status.rawValue != "SUCCESS") throw LedgerRejected("farrowing_photo_upload_failed")
        require(result.file_key.isNotBlank() && result.file_url.isNotBlank())
        result.file_key to result.file_url
    }

    suspend fun reportSowDeath(lease: ScopeLease, pig: String, operation: String, reason: String,
        urls: List<String>): Unit = scoped(lease) {
        val result = executor.mutation(NativeReportPigDeathMutation(ProductionReportPigDeathCommandStrawberryInput(
            pigs = Optional.Present(listOf(ProductionDeathPigStrawberryInput(
                pig_id = Optional.Present(pig), death_reason = Optional.Present(reason),
                death_images = Optional.Present(urls), report_id = Optional.Present(operation)))))), operation)
            .production.report_pig_death
        if (result.status.rawValue != "SUCCESS") throw LedgerRejected("farrowing_sow_death_rejected")
    }

    suspend fun target(lease: ScopeLease): java.math.BigDecimal? = scoped(lease) {
        val rows = executor.query(NativeFarrowingDashboardTargetQuery(lease.scope.farmId)).dashboard.production_targets
            .filter { it.kpi_key == "avg_born_alive" && it.stage == "Farrowing" }
        require(rows.all { it.farm_id == null || it.farm_id == lease.scope.farmId })
        val row = rows.singleOrNull { it.farm_id == lease.scope.farmId } ?: rows.singleOrNull { it.farm_id == null }
        row?.target_value?.takeIf { it.isFinite() && it >= 0 }?.let { java.math.BigDecimal.valueOf(it) }
    }

    suspend fun candidates(lease: ScopeLease, task: String): List<LedgerCandidate> = scoped(lease) {
        val rows = JSONArray(executor.query(NativeFarrowingFosterCandidatesQuery(task)).production.farrowing_foster_candidates.encoded)
        (0 until rows.length()).map(rows::getJSONObject).filter { it.getBoolean("eligible") }.map {
            LedgerCandidate(it.getString("pig_id"), it.getString("task_id"), it.getString("stage"))
        }.also { require(it.distinctBy(LedgerCandidate::sow).size == it.size) }
    }

    suspend fun processingStock(lease: ScopeLease, task: String, sow: String): List<LogicalPigletLocation>? = scoped(lease) {
        val rows = executor.query(NativePigletLogicalStockQuery(task, sow, lease.scope.farmId)).groups
        require(rows.size <= 1)
        rows.singleOrNull()?.let { row ->
            require(row.task_id == task && row.pig_id == sow)
            row.logical_piglets.map {
                require(it.task_id == task && it.pig_id == sow)
                LogicalPigletLocation(it.logical_id, it.ear_tag, it.ear_notch, it.location_code)
            }.also { rows -> val ids = rows.mapNotNull { it.id }; require(ids.distinct().size == ids.size) }
        }
    }

    suspend fun context(lease: ScopeLease, task: String): JSONObject? = scoped(lease) {
        executor.query(NativeFarrowingLedgerContextQuery(task)).production.farrowing_context?.let {
            JSONObject(it.encoded).also { row -> require(row.getString("task_id") == task) }
        }
    }

    suspend fun receipt(lease: ScopeLease, key: LedgerWriteKey): JsonValue? = scoped(lease) {
        executor.query(NativeFarrowingOperationReceiptQuery(key.task, key.sow, key.operation))
            .production.farrowing_operation?.also { verifyReceipt(it, key) }
    }

    suspend fun submit(lease: ScopeLease, key: LedgerWriteKey, visit: FarrowingVisitDraft?,
        finish: FarrowingFinishDetails?, photos: List<String> = emptyList()): JsonValue = scoped(lease) {
        require((visit == null) != (finish == null))
        val result = executor.mutation(NativeFarrowingLedgerSubmitMutation(
            ProductionSubmitFarrowingPigletCommandStrawberryInput(key.task, key.sow, key.operation, key.version, key.at,
                is_completed = finish != null, counts = Optional.Present(visit?.let(::counts)),
                finish = Optional.Present(finish?.let {
                    ProductionFarrowingFinishInput(it.weak, it.deformed, it.assisted, Optional.Present(it.litterWeightKg?.toDouble()))
                }), photos = Optional.Absent.takeIf { photos.isEmpty() } ?: Optional.Present(photos))),
            key.operation).production.submit_farrowing_piglet
        accepted(result.status.rawValue, result.errors.firstOrNull()?.let { it.code?.takeIf { code -> code.startsWith("farrowing_") } ?: it.err_msg }, result.record, key)
    }

    suspend fun death(lease: ScopeLease, key: LedgerWriteKey, visit: FarrowingVisitDraft, tags: List<String>?, notches: List<String>?,
        photos: List<String> = emptyList()): JsonValue = scoped(lease) {
        require(visit.bornAlive == 0 && !visit.empty)
        val result = executor.mutation(NativeFarrowingLedgerDeathMutation(ProductionReportFarrowingPigletDeathInput(
            key.task, key.sow, key.operation, key.version, key.at, counts(visit), Optional.Present(tags),
            Optional.Present(notches), Optional.Present(photos.takeIf { it.isNotEmpty() }))), key.operation)
            .production.report_farrowing_piglet_death
        accepted(result.status.rawValue, result.errors.firstOrNull()?.let { it.code?.takeIf { code -> code.startsWith("farrowing_") } ?: it.err_msg }, result.record, key)
    }

    suspend fun move(lease: ScopeLease, key: LedgerWriteKey, from: String, to: String, untagged: Int,
        tags: List<String>, notches: List<String>): JsonValue = scoped(lease) {
        require(from.isNotBlank() && to.isNotBlank() && from != to && untagged >= 0)
        val result = executor.mutation(NativeFarrowingLedgerMoveMutation(ProductionMoveFarrowingPigletsInput(
            key.task, key.sow, key.operation, key.version, key.at, from, to, Optional.Present(untagged),
            Optional.Present(tags.takeIf { it.isNotEmpty() }), Optional.Present(notches.takeIf { it.isNotEmpty() }))), key.operation)
            .production.move_farrowing_piglets
        accepted(result.status.rawValue, result.errors.firstOrNull()?.let { it.code?.takeIf { code -> code.startsWith("farrowing_") } ?: it.err_msg }, result.record, key)
    }

    suspend fun undo(lease: ScopeLease, key: LedgerWriteKey, record: String): JsonValue = scoped(lease) {
        val result = executor.mutation(NativeFarrowingLedgerUndoMutation(ProductionUndoFarrowingRecordInput(
            key.task, key.sow, key.operation, key.version, key.at, record)), key.operation).production.undo_farrowing_record
        accepted(result.status.rawValue, result.errors.firstOrNull()?.let { it.code?.takeIf { code -> code.startsWith("farrowing_") } ?: it.err_msg }, result.record, key)
    }

    suspend fun outcome(lease: ScopeLease, key: LedgerWriteKey, outcome: String, reason: String): JsonValue = scoped(lease) {
        val result = executor.mutation(NativeFarrowingLedgerOutcomeMutation(ProductionRecordFarrowingOutcomeInput(
            key.task, key.sow, key.operation, key.version, key.at, outcome, reason)), key.operation).production.record_farrowing_outcome
        accepted(result.status.rawValue, result.errors.firstOrNull()?.let { it.code?.takeIf { code -> code.startsWith("farrowing_") } ?: it.err_msg }, result.record, key)
    }

    suspend fun reconcile(lease: ScopeLease, key: LedgerWriteKey, count: Int, reason: String): JsonValue = scoped(lease) {
        require(count >= 0 && reason.isNotBlank())
        val result = executor.mutation(NativeFarrowingLedgerReconcileMutation(ProductionReconcileFarrowingPigletCountInput(
            key.task, key.sow, key.operation, key.version, key.at, count, reason)), key.operation).production.reconcile_farrowing_piglet_count
        accepted(result.status.rawValue, result.errors.firstOrNull()?.let { it.code?.takeIf { code -> code.startsWith("farrowing_") } ?: it.err_msg }, result.record, key)
    }

    suspend fun fosterReceipt(lease: ScopeLease, key: LedgerWriteKey, target: String): JsonValue? = scoped(lease) {
        executor.query(NativeFarrowingFosterReceiptQuery(key.task, key.operation)).production.foster_operation
            ?.also { validateFoster(it, key, target) }
    }

    suspend fun foster(lease: ScopeLease, key: LedgerWriteKey, target: String, tags: List<String>,
        notches: List<String>, untagged: Int): JsonValue = scoped(lease) {
        val current = context(lease, key.task) ?: throw LedgerRejected("task_unavailable")
        val groups = current.getJSONArray("groups")
        val taskSows = (0 until groups.length()).map(groups::getJSONObject)
        val source = taskSows.singleOrNull { it.getString("pig_id") == key.sow }
        if (source?.optInt("record_version") != key.version) throw LedgerRejected("group_version_changed")
        if (taskSows.none { it.getString("pig_id") == target && !it.getBoolean("is_disabled") }) {
            throw LedgerRejected("adopt_pig_not_in_current_task")
        }
        if (candidates(lease, key.task).none { it.sow == target }) throw LedgerRejected("adopt_pig_not_eligible")
        val input = FosterPigletInput(key.task, key.sow, target, FosterStage.FARROWING,
            tags.takeIf { it.isNotEmpty() }, notches.takeIf { it.isNotEmpty() }, untagged, key.at,
            alivePigletCount = untagged + tags.size + notches.size)
        val result = executor.mutation(NativeFosterPigletMutation(input.graphql(key.operation)), key.operation).production.foster_piglet
        if (result.status.rawValue != "SUCCESS") throw LedgerRejected(result.errors.firstOrNull()?.err_msg.orEmpty())
        (result.record ?: throw ApiFailure.Protocol()).also { validateFoster(it, key, target) }
    }

    private fun validateFoster(value: JsonValue, key: LedgerWriteKey, target: String) {
        val record = JSONObject(value.encoded)
        require(record.getString("client_operation_id") == key.operation
            && record.getJSONObject("source").getString("pig_id") == key.sow
            && record.getJSONObject("adopt").getString("pig_id") == target)
    }

    suspend fun complete(lease: ScopeLease, task: String, batch: String, at: String, awaiting: List<String>): JsonValue = scoped(lease) {
        val result = executor.mutation(NativeFarrowingLedgerCompleteMutation(ProductionCompleteTaskCommandStrawberryInput(
            task_id = task, task_type = ProductionBatchTaskType.FARROWING, batch_id = batch, actual_end_time = Optional.Present(at),
            confirmed_awaiting_pig_ids = Optional.Present(awaiting)))).production.complete_task
        if (result.status.rawValue != "SUCCESS") throw ApiFailure.Business(result.errors.firstOrNull()?.err_msg.orEmpty())
        result.farrowing_receipt ?: throw ApiFailure.Protocol()
    }

    private suspend fun <T> scoped(lease: ScopeLease, action: suspend () -> T): T {
        check(lease)
        return action().also { check(lease) }
    }

    private fun accepted(status: String, error: String?, record: JsonValue?, key: LedgerWriteKey): JsonValue {
        if (status != "SUCCESS") throw LedgerRejected(error.orEmpty())
        return (record ?: throw ApiFailure.Protocol()).also { verifyReceipt(it, key) }
    }

    private fun verifyReceipt(value: JsonValue, key: LedgerWriteKey) {
        val record = JSONObject(value.encoded)
        require(record.getString("client_operation_id") == key.operation && record.getString("id").isNotBlank()
            && record.getLong("version") == key.version.toLong() + 1L)
    }

    private fun counts(visit: FarrowingVisitDraft) = with(visit.deaths) {
        ProductionFarrowingCountsInput(Optional.Present(visit.bornAlive), Optional.Present(stillborn),
            Optional.Present(mummified), Optional.Present(crushed), Optional.Present(scours), Optional.Present(starved),
            Optional.Present(putDown), Optional.Present(other))
    }
}

internal class LedgerRejected(val reason: String) : Exception()
