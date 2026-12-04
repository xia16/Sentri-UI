package com.sentri.nativeapp.offline

import com.sentri.nativeapp.inspection.*
import org.json.JSONObject
import org.json.JSONArray

object MatingQuickPayloadCodec {
    private fun JSONObject.text(key: String): String? = if (get(key) == JSONObject.NULL) null else get(key) as? String ?: error("Invalid mating value")
    private fun JSONObject.required(key: String) = requireNotNull(text(key))
    private fun JSONObject.fields(vararg fields: String) { require(keys().asSequence().toSet() == fields.toSet()) }
    fun observation(value: MatingObservation) = JSONObject().put("count", value.count ?: JSONObject.NULL)
        .put("estrus", value.estrusAt ?: JSONObject.NULL).put("last", value.lastAt ?: JSONObject.NULL)
        .put("with", value.lastWith ?: JSONObject.NULL).put("records", JSONArray(value.records))
    fun observation(value: JSONObject): MatingObservation {
        value.fields("count", "estrus", "last", "with", "records")
        val count = when (val n = value.get("count")) { JSONObject.NULL -> null; is Int -> n.also { require(it >= 0) }; else -> error("Invalid mating count") }
        val rows = value.getJSONArray("records")
        return MatingObservation(count, value.text("estrus"), value.text("last"), value.text("with"),
            (0 until rows.length()).map { rows.get(it) as? String ?: error("Invalid mating record") })
    }
    fun encode(input: CommandInput): JSONObject? = (input as? RecordMatingInput)?.let {
        JSONObject().put("task", it.taskId).put("pig", it.pigId).put("batch", it.batchId).put("role", it.expectedRole)
            .put("location", it.locationCode ?: JSONObject.NULL).put("unit", it.unitId ?: JSONObject.NULL)
            .put("type", it.sourceType.name).put("source", it.sourceId).put("at", it.occurredAt)
            .put("baseline", observation(it.baseline)).put("previous", it.previousOperation ?: JSONObject.NULL).put("heat", it.confirmHeat)
    }
    fun decode(operation: String, value: JSONObject): CommandInput? {
        if (operation != "RecordMating") return null
        value.fields("task", "pig", "batch", "role", "location", "unit", "type", "source", "at", "baseline", "previous", "heat")
        return RecordMatingInput(value.required("task"), value.required("pig"), value.required("batch"), value.required("role"),
            value.text("location"), value.text("unit"), MatingSourceType.valueOf(value.required("type")), value.required("source"), value.required("at"),
            observation(value.getJSONObject("baseline")), value.text("previous"), value.get("heat") as? Boolean ?: error("Invalid heat confirmation"))
    }
}
