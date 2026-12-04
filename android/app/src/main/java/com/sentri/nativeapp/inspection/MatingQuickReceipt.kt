package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.MatingQuickPayloadCodec
import com.sentri.nativeapp.production.MatingPig
import com.sentri.nativeapp.production.MatingRecord
import org.json.JSONObject

/** Acceptance is persisted separately from a read-confirmed result, so projection lag never triggers a replay. */
data class MatingQuickReceipt(val operationId: String, val before: MatingObservation, val after: MatingObservation? = null, val serverAt: String? = null) {
    fun encode(): String = JSONObject().put("format", 1).put("operation", operationId).put("accepted", true)
        .put("before", MatingQuickPayloadCodec.observation(before)).put("after", after?.let(MatingQuickPayloadCodec::observation) ?: JSONObject.NULL)
        .put("serverAt", serverAt ?: JSONObject.NULL).toString()
    companion object {
        fun decode(text: String): MatingQuickReceipt = JSONObject(text).let {
            require(it.keys().asSequence().toSet() == setOf("format", "operation", "accepted", "before", "after", "serverAt"))
            require(it.getInt("format") == 1 && it.get("accepted") == true)
            MatingQuickReceipt(it.getString("operation"), MatingQuickPayloadCodec.observation(it.getJSONObject("before")),
                if (it.isNull("after")) null else MatingQuickPayloadCodec.observation(it.getJSONObject("after")),
                if (it.isNull("serverAt")) null else it.getString("serverAt"))
        }
    }
}
internal fun matingReadback(input: RecordMatingInput, before: MatingObservation, after: MatingPig): MatingRecord? {
    val current = matingObservation(after)
    if (!current.records.containsAll(before.records)) return null
    if (before.count != null && current.count != before.count + 1) return null
    val additions = after.records.filter { matingRecordKey(it) !in before.records }
    return additions.singleOrNull()?.takeIf { it.at != null && matingSourceMatches(it, input.sourceType, input.sourceId) }
}
