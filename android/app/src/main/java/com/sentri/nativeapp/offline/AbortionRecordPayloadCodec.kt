package com.sentri.nativeapp.offline

import com.sentri.nativeapp.inspection.AbortionCause
import com.sentri.nativeapp.inspection.RecordAbortionInput
import org.json.JSONArray
import org.json.JSONObject

internal object AbortionRecordPayloadCodec {
    fun encode(input: CommandInput): JSONObject? = (input as? RecordAbortionInput)?.let {
        JSONObject().put("pig", it.pigId).put("at", it.abortionAt).put("cause", it.cause.name).put("note", it.note)
            .put("origin", it.originBatchId ?: JSONObject.NULL).put("target", it.targetBatchId ?: JSONObject.NULL).put("line", it.lineId ?: JSONObject.NULL)
            .put("streams", JSONArray(it.streamIds.sorted())).put("role", it.expectedRole).put("status", it.expectedStatus)
            .put("mating", it.previousMatingAt ?: JSONObject.NULL).put("farrowing", it.previousFarrowingAt ?: JSONObject.NULL)
            .put("location", it.locationCode ?: JSONObject.NULL).put("unit", it.unitId ?: JSONObject.NULL)
            .apply { it.sourceFarrowingTaskId?.let { source -> put("sourceFarrowing", source) } }
    }
    fun decode(operation: String, value: JSONObject): CommandInput? {
        if(operation != "RecordAbortionBatch") return null
        val keys = setOf("pig", "at", "cause", "note", "origin", "target", "line", "streams", "role", "status", "mating", "farrowing", "location", "unit")
        require(value.keys().asSequence().toSet() == if (value.has("sourceFarrowing")) keys + "sourceFarrowing" else keys)
        fun string(key: String) = value.get(key) as? String ?: error("Invalid abortion record")
        fun text(key: String) = if(value.get(key) == JSONObject.NULL) null else string(key)
        val streams = value.getJSONArray("streams").let { a -> (0 until a.length()).map { a.get(it) as? String ?: error("Invalid stream") } }
        require(streams.distinct().size == streams.size)
        return RecordAbortionInput(string("pig"), string("at"), AbortionCause.valueOf(string("cause")), string("note"), text("origin"), text("target"), text("line"),
            streams.toSet(), string("role"), string("status"), text("mating"), text("farrowing"), text("location"), text("unit"), if (value.has("sourceFarrowing")) string("sourceFarrowing") else null)
    }
}
