package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.home.homeMillis
import com.sentri.nativeapp.inspection.RecordPigTemperatureInput
import com.sentri.nativeapp.inspection.RecordPigWeightsInput
import com.sentri.nativeapp.offline.CommandStatus
import org.json.JSONArray
import org.json.JSONObject

internal data class FarrowingSowAudit(val id: String, val kind: String, val at: String,
    val operator: String?, val data: JSONObject) {
    val note get() = data.auditText("remark")
    val measuredAt get() = data.auditText("measured_at")
    val valueAt get() = homeMillis(measuredAt ?: at)
    fun weight(pigId: String) = data.optJSONArray("records")?.objects()?.singleOrNull { it.auditText("pig_id") == pigId }
        ?.auditText("weight")?.toBigDecimalOrNull()
    val temperature get() = data.auditText("temperature")?.toBigDecimalOrNull()
    val unit get() = data.auditText("unit")
    val reportId get() = data.auditText("report_id")
    val deathPhotos get() = data.optJSONArray("images")?.let { rows -> (0 until rows.length()).mapNotNull { rows.optString(it).takeIf(String::isNotBlank) } }.orEmpty()

    fun encode() = JSONObject().put("id", id).put("kind", kind).put("at", at).put("operator", operator ?: JSONObject.NULL)
        .put("data", data)
    companion object {
        fun decode(row: JSONObject) = FarrowingSowAudit(row.getString("id"), row.getString("kind"), row.getString("at"),
            row.auditText("operator"), row.getJSONObject("data"))
    }
}

internal fun JSONObject.auditText(key: String): String? = if (isNull(key)) null else optString(key).takeIf(String::isNotBlank)
internal fun JSONArray.objects(): List<JSONObject> = (0 until length()).mapNotNull(::optJSONObject)

/** Each server event replaces at most one local entry. Pending or failed records always remain visible. */
internal fun farrowingUnmatchedLocalLog(pig: String, actions: List<FarrowingLocalLogEntry>, history: List<FarrowingSowAudit>): List<FarrowingLocalLogEntry> {
    val unused = history.toMutableList()
    return actions.filter { entry ->
        if (entry.status != CommandStatus.SYNCED) return@filter true
        val match = unused.indexOfFirst { remote ->
            when (val input = entry.input) {
                is FarrowingSowDeathInput -> remote.kind == "PigDeathReported" && remote.reportId == entry.id
                is FarrowingSowNoteInput -> remote.kind == "PigPropertyUpdated" && remote.note == input.text &&
                    (homeMillis(remote.at) ?: Long.MIN_VALUE) >= entry.at - 60_000L
                is RecordPigWeightsInput -> remote.kind == "PigsWeightRecorded" && remote.note == input.remark &&
                    input.measuredAt != null && homeMillis(input.measuredAt) == homeMillis(remote.measuredAt ?: "") &&
                    remote.weight(pig)?.compareTo(input.records?.singleOrNull { it.pigId == pig }?.weight ?: return@indexOfFirst false) == 0
                is RecordPigTemperatureInput -> remote.kind == "PigTemperatureRecorded" && remote.note == input.remark &&
                    input.measuredAt != null && homeMillis(input.measuredAt) == homeMillis(remote.measuredAt ?: "") &&
                    remote.temperature?.compareTo(input.temperature) == 0 && remote.unit.equals(input.unit.name, ignoreCase = true)
                else -> false
            }
        }
        if (match >= 0) unused.removeAt(match)
        match < 0
    }
}
