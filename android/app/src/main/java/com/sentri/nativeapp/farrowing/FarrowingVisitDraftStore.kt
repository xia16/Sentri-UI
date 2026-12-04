package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.pigs.SnapshotCache
import com.sentri.nativeapp.pigs.StoredSnapshot
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/** Durable editing only: never enters the upload queue and never implies a saved server visit. */
/** baselineRevision is an opaque editing baseline; current legacy reads supply a fingerprint, not a server CAS version. */
internal data class StoredFarrowingVisit(val draft: FarrowingVisitDraft, val baselineRevision: String?, val updatedAt: Long,
    val finish: FarrowingFinishDraft? = null, val publishId: String? = null, val photos: MortalityPhotoSet? = null,
    val restoredFrom: String? = null, val afterFinish: Boolean = false) {
    fun recover(operationStatus: (String) -> com.sentri.nativeapp.offline.CommandStatus?): StoredFarrowingVisit? {
        if (publishId?.let(operationStatus) != null ||
            restoredFrom != null && operationStatus(restoredFrom) != com.sentri.nativeapp.offline.CommandStatus.CANCELLED) {
            return finish?.let { StoredFarrowingVisit(FarrowingVisitDraft(), baselineRevision, updatedAt, it) }
        }
        return this
    }
}

class FarrowingVisitDraftStore(private val cache: SnapshotCache, private val checkScope: (ScopeLease) -> Unit,
    private val now: () -> Long = System::currentTimeMillis) {
    private val mutex = Mutex()
    internal suspend fun read(lease: ScopeLease, taskId: String, pigId: String): StoredFarrowingVisit? =
        mutex.withLock { withContext(Dispatchers.IO) {
            checkScope(lease)
            val result = readStored(lease, taskId, pigId)
            checkScope(lease)
            result
        } }
    internal suspend fun readTask(lease: ScopeLease, taskId: String): Map<String, StoredFarrowingVisit> =
        mutex.withLock { withContext(Dispatchers.IO) {
            checkScope(lease)
            val prefix = JSONArray().put(taskId).toString().dropLast(1) + ","
            val keys = requireNotNull(cache.keysStartingWith(lease.scope, KIND, prefix))
            val result = buildMap {
                keys.forEach { storedKey ->
                    val pigId = JSONArray(storedKey).getString(1)
                    check(storedKey == key(taskId, pigId))
                    readStored(lease, taskId, pigId)?.let { put(pigId, it) }
                }
            }
            checkScope(lease)
            result
        } }
    internal suspend fun save(lease: ScopeLease, taskId: String, pigId: String,
        draft: FarrowingVisitDraft?, baselineRevision: String?, finish: FarrowingFinishDraft? = null,
        publishId: String? = null, photos: MortalityPhotoSet? = null, restoredFrom: String? = null,
        afterFinish: Boolean = false): StoredFarrowingVisit? =
        mutex.withLock { withContext(Dispatchers.IO) {
            checkScope(lease)
            require(baselineRevision == null || baselineRevision.isNotBlank())
            require(draft != null || finish == null)
            require(publishId == null || publishId.isNotBlank() && draft?.empty == false)
            require(photos == null || (draft?.deaths?.total ?: 0) > 0)
            require(restoredFrom == null || restoredFrom.isNotBlank() && draft != null)
            require(!afterFinish || draft != null && baselineRevision != null && draft.bornAlive == 0)
            val payload = JSONObject().put("format", 6).put("task", taskId).put("pig", pigId)
                .put("baseline", baselineRevision ?: JSONObject.NULL)
                .put("publishId", publishId ?: JSONObject.NULL)
                .put("photos", photos?.encode() ?: JSONObject.NULL)
                .put("restoredFrom", restoredFrom ?: JSONObject.NULL)
                .put("afterFinish", afterFinish)
                .put("finish", finish?.let { JSONObject().put("weak", it.weak).put("deformed", it.deformed)
                    .put("assisted", it.assisted).put("weight", it.weightText) } ?: JSONObject.NULL)
                .put("draft", draft?.let { value -> JSONObject().put("bornAlive", value.bornAlive)
                    .put("deaths", JSONObject().apply { FarrowingDeathCause.entries.forEach { cause -> put(cause.name, value.deaths.value(cause)) } }) } ?: JSONObject.NULL)
            cache.write(lease.scope, KIND, key(taskId, pigId), StoredSnapshot(payload.toString(), now()))
            val committed = readStored(lease, taskId, pigId)
            check(committed?.draft == draft && committed?.finish == finish &&
                committed?.publishId == publishId && committed?.photos == photos &&
                committed?.restoredFrom == restoredFrom && (committed?.afterFinish ?: false) == afterFinish) { "Draft was not persisted" }
            checkScope(lease)
            committed
        } }
    internal suspend fun readNote(lease: ScopeLease, taskId: String, pigId: String): FarrowingNoteDraft? =
        mutex.withLock { withContext(Dispatchers.IO) {
            checkScope(lease)
            val result = readNoteSnapshot(lease, taskId, pigId)
            checkScope(lease)
            result
        } }

    internal suspend fun saveNote(lease: ScopeLease, taskId: String, pigId: String, draft: FarrowingNoteDraft): Unit =
        mutex.withLock { withContext(Dispatchers.IO) {
            checkScope(lease)
            val payload = JSONObject().put("format", 1).put("task", taskId).put("pig", pigId)
                .put("text", draft.text).put("days", draft.days)
            cache.write(lease.scope, NOTE_KIND, key(taskId, pigId), StoredSnapshot(payload.toString(), now()))
            check(readNoteSnapshot(lease, taskId, pigId) == draft)
            checkScope(lease)
        } }

    private fun readNoteSnapshot(lease: ScopeLease, taskId: String, pigId: String): FarrowingNoteDraft? {
        val row = cache.read(lease.scope, NOTE_KIND, key(taskId, pigId)) ?: return null
        val value = JSONObject(row.payload)
        if (integer(value, "format") == 2) {
            require(value.keys().asSequence().toSet() == setOf("format", "task", "pig", "cleared"))
            require(value.get("task") == taskId && value.get("pig") == pigId && value.get("cleared") == true)
            return null
        }
        require(value.keys().asSequence().toSet() == setOf("format", "task", "pig", "text", "days"))
        require(integer(value, "format") == 1 && value.get("task") == taskId && value.get("pig") == pigId)
        return FarrowingNoteDraft(value.get("text") as String, integer(value, "days"))
    }

    internal suspend fun clearNote(lease: ScopeLease, taskId: String, pigId: String): Unit =
        mutex.withLock { withContext(Dispatchers.IO) {
            checkScope(lease)
            val payload = JSONObject().put("format", 2).put("task", taskId).put("pig", pigId).put("cleared", true)
            cache.write(lease.scope, NOTE_KIND, key(taskId, pigId), StoredSnapshot(payload.toString(), now()))
            check(readNoteSnapshot(lease, taskId, pigId) == null)
            checkScope(lease)
        } }

    private fun readStored(lease: ScopeLease, taskId: String, pigId: String): StoredFarrowingVisit? {
        val row = cache.read(lease.scope, KIND, key(taskId, pigId)) ?: return null
        val json = JSONObject(row.payload)
        val format = integer(json, "format")
        require(format in 1..6)
        val fields = setOf("format", "task", "pig", "baseline", "draft") + when (format) {
            6 -> setOf("finish", "publishId", "photos", "restoredFrom", "afterFinish")
            5 -> setOf("finish", "publishId", "photos", "restoredFrom")
            4 -> setOf("finish", "publishId", "photos")
            3 -> setOf("finish", "publishId")
            2 -> setOf("finish")
            else -> emptySet()
        }
        require(json.keys().asSequence().toSet() == fields)
        require(json.get("task") == taskId && json.get("pig") == pigId)
        val baseline = if (json.isNull("baseline")) null else (json.get("baseline") as? String)?.takeIf { it.isNotBlank() }
            ?: error("Invalid draft baseline")
        val publishId = if (format < 3 || json.isNull("publishId")) null else (json.get("publishId") as String).also { require(it.isNotBlank()) }
        val photos = json.optJSONObject("photos")?.let(MortalityPhotoSet::decode)
        require(json.isNull("photos") || photos != null)
        val restoredFrom = if (json.isNull("restoredFrom")) null else (json.get("restoredFrom") as String).also { require(it.isNotBlank()) }
        val afterFinish = format == 6 && (json.get("afterFinish") as Boolean)
        if (json.isNull("draft")) {
            require((format == 1 || json.isNull("finish")) && publishId == null && photos == null && restoredFrom == null && !afterFinish)
            return null
        }
        val finish = if (format == 1 || json.isNull("finish")) null else json.getJSONObject("finish").let { entry ->
            require(entry.keys().asSequence().toSet() == setOf("weak", "deformed", "assisted", "weight"))
            FarrowingFinishDraft(integer(entry, "weak"), integer(entry, "deformed"),
                entry.get("assisted") as? Boolean ?: error("Invalid assisted flag"),
                entry.get("weight") as? String ?: error("Invalid weight draft"))
        }
        val draft = json.getJSONObject("draft")
        require(draft.keys().asSequence().toSet() == setOf("bornAlive", "deaths"))
        val deaths = draft.getJSONObject("deaths")
        require(deaths.keys().asSequence().toSet() == FarrowingDeathCause.entries.map { it.name }.toSet())
        val counts = FarrowingDeathCause.entries.fold(FarrowingDeaths()) { result, cause -> result.with(cause, integer(deaths, cause.name)) }
        require(photos == null || counts.total > 0)
        val born = integer(draft, "bornAlive")
        require(!afterFinish || baseline != null && born == 0)
        return StoredFarrowingVisit(FarrowingVisitDraft(born, counts), baseline, row.fetchedAt,
            finish, publishId, photos, restoredFrom, afterFinish)
    }
    private fun integer(json: JSONObject, key: String): Int {
        val value = json.get(key)
        require(value is Int || value is Long)
        val number = (value as Number).toLong()
        require(number in 0..Int.MAX_VALUE.toLong())
        return number.toInt()
    }
    private fun key(taskId: String, pigId: String): String {
        require(taskId.isNotBlank() && pigId.isNotBlank())
        return JSONArray().put(taskId).put(pigId).toString()
    }
    private companion object {
        const val KIND = "local_farrowing_visit_draft"
        const val NOTE_KIND = "local_farrowing_sow_note_draft"
    }
}
