package com.sentri.nativeapp.pigs

import com.sentri.nativeapp.graphql.NativePigNoteHistoryQuery
import com.sentri.nativeapp.graphql.NativeUpdatePigNotesMutation
import com.sentri.nativeapp.graphql.NativeUpdatePigPropertyMutation
import com.sentri.nativeapp.graphql.type.ProductionUpdatePigNotesInput
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.network.JsonValue
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject

data class PigNoteEvent(val id: String, val text: String, val at: String, val operator: String?)

internal fun interface PigNoteWriter {
    suspend fun save(lease: ScopeLease, pigIds: List<String>, remark: String, batch: Boolean)
}

/** Both entry points submit one mutation and read current values from the profile projection. */
class PigNotes internal constructor(private val executor: GraphqlExecutor, cache: SnapshotCache,
    private val check: (ScopeLease) -> Unit) : PigNoteWriter {
    private val snapshots = ScopedSnapshotReads(cache, check)
    private val writes = Mutex()

    override suspend fun save(lease: ScopeLease, pigIds: List<String>, remark: String, batch: Boolean) = writes.withLock {
        check(lease)
        require(pigIds.isNotEmpty() && pigIds.all(String::isNotBlank) && pigIds.distinct().size == pigIds.size)
        val text = remark.trim()
        require(text.length <= 500)
        if (batch) {
            val response = executor.mutation(NativeUpdatePigNotesMutation(ProductionUpdatePigNotesInput(pigIds, text)))
                .production.update_pig_notes
            if (response.status.rawValue != "SUCCESS") throw ApiFailure.Business("pig_notes_rejected")
            if (response.recordIds.size != pigIds.size || response.recordIds.toSet() != pigIds.toSet()) throw ApiFailure.Protocol()
        } else {
            val input = UpdatePigPropertyInput(pigIds.single(), remark = text)
            val response = executor.mutation(NativeUpdatePigPropertyMutation(input.graphql())).production.update_pig_property
            if (response.status.rawValue != "SUCCESS") throw ApiFailure.Business("pig_note_rejected")
        }
        check(lease)
    }

    suspend fun history(lease: ScopeLease, pig: String, cacheOnly: Boolean): CachedResult<List<PigNoteEvent>> =
        snapshots.read(lease, "pig_note_history", pig, cacheOnly, fetch = {
            val entity = JSONObject().put("entity_type", "pig").put("entity_id", pig)
            executor.query(NativePigNoteHistoryQuery(JsonValue(entity.toString()))).production.audit_logs.mapNotNull { row ->
                if (row.farm_id != lease.scope.farmId) return@mapNotNull null
                val data = JSONObject(row.data.encoded)
                // An actual empty string is a clear event. A missing/null remark is not a note change.
                val remark = data.opt("remark") as? String ?: return@mapNotNull null
                val operator = row.operator_detail?.display_name?.takeIf(String::isNotBlank) ?: row.operator
                PigNoteEvent(row.id, remark, row.timestamp, operator)
            }
        }, encode = { rows -> JSONArray(rows.map { row ->
            JSONObject().put("id", row.id).put("text", row.text).put("at", row.at).put("operator", row.operator ?: JSONObject.NULL)
        }).toString() }, decode = { value ->
            val array = JSONArray(value)
            (0 until array.length()).map { index ->
                val row = array.getJSONObject(index)
                PigNoteEvent(row.getString("id"), row.getString("text"), row.getString("at"),
                    if (row.isNull("operator")) null else row.getString("operator"))
            }
        }, validate = { require(it.distinctBy(PigNoteEvent::id).size == it.size) })
}

/** A failed read after an accepted write must not make the user resend the mutation. */
internal suspend fun refreshPigNotes(refresh: suspend () -> Unit) {
    try { refresh() }
    catch (cancelled: CancellationException) { throw cancelled }
    catch (_: Exception) { /* Regular profile reads will retry. */ }
}
