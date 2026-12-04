package com.sentri.nativeapp.offline

import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import org.json.JSONArray
import org.json.JSONObject

internal object FarrowingQuickPayloadCodec {
    private fun obj(vararg values: Pair<String, Any?>) = JSONObject().apply { values.forEach { (k,v) -> put(k,v ?: JSONObject.NULL) } }
    private fun counts(values: List<PigletCount>) = JSONArray(values.map { obj("type" to it.type.name, "count" to it.count) })
    private fun counts(value: JSONArray): List<PigletCount> = (0 until value.length()).map { i -> value.getJSONObject(i).let {
        it.fields("type", "count"); PigletCount(FarrowingPigletType.valueOf(it.string("type")),it.integer("count"))
    } }.also { FarrowingQuickDraft(it) }
    fun observation(v: FarrowingObservation): JSONObject = obj("status" to v.status.name, "counts" to counts(v.counts), "first" to v.firstAt, "last" to v.lastAt,
        "stock" to v.stock, "adopt" to v.adopt, "foster" to v.foster, "identities" to JSONArray(v.identities), "records" to JSONArray(v.records))
    fun observation(v: JSONObject): FarrowingObservation = with(v) {
        fields("status", "counts", "first", "last", "stock", "adopt", "foster", "identities", "records")
        val result=FarrowingObservation(FarrowingStatus.valueOf(string("status")),counts(getJSONArray("counts")),text("first"),text("last"),integer("stock"),integer("adopt"),integer("foster"),strings("identities"),strings("records"))
        require(result.stock >= 0 && result.adopt >= 0 && result.foster >= 0 && result.records.distinct().size == result.records.size)
        result
    }
    fun encode(input: CommandInput): JSONObject? = (input as? RecordFarrowingInput)?.let {
        obj("task" to it.taskId,"pig" to it.pigId,"batch" to it.batchId,"role" to it.role,"location" to it.locationCode,"unit" to it.unitId,
            "at" to it.occurredAt,"counts" to counts(it.counts),"completed" to it.completed,"baseline" to it.baseline?.let(::observation),"previous" to it.previousOperation,"join" to it.joinOperation)
    }
    fun decode(operation: String, value: JSONObject): CommandInput? = with(value) {
        if(operation != "RecordTaskFarrowing") return null
        require(keys().asSequence().toSet() - "join" == setOf("task","pig","batch","role","location","unit","at","counts","completed","baseline","previous"))
        RecordFarrowingInput(string("task"),string("pig"),string("batch"),string("role"),text("location"),text("unit"),string("at"),counts(getJSONArray("counts")),
            get("completed") as? Boolean ?: error("Invalid completion"),if(isNull("baseline"))null else observation(getJSONObject("baseline")),text("previous"),if(has("join"))text("join")else null)
    }
    private fun JSONObject.fields(vararg keys: String) { require(keys().asSequence().toSet() == keys.toSet()) }
    private fun JSONObject.integer(key: String): Int = when(val value=get(key)) {
        is Int -> value
        is Long -> Math.toIntExact(value)
        else -> error("Invalid farrowing integer")
    }
    private fun JSONObject.string(key: String) = get(key) as? String ?: error("Invalid farrowing string")
    private fun JSONObject.text(key: String) = if(get(key) == JSONObject.NULL) null else string(key)
    private fun JSONObject.strings(key: String) = getJSONArray(key).let { a -> (0 until a.length()).map { a.get(it) as? String ?: error("Invalid farrowing list") } }
}
