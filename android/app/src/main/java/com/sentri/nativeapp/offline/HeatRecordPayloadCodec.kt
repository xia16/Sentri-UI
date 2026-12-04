package com.sentri.nativeapp.offline

import com.sentri.nativeapp.production.*
import org.json.JSONObject

internal object HeatRecordPayloadCodec {
    fun encode(input: CommandInput): JSONObject? = (input as? RecordHeatInput)?.let { value ->
        JSONObject().apply {
            put("pig", value.pigId); put("at", value.estrusAt); put("mode", value.mode.name)
            put("origin", value.originBatchId ?: JSONObject.NULL); put("target", value.targetBatchId ?: JSONObject.NULL)
            put("role", value.expectedRole); put("status", value.expectedStatus)
            put("previous", value.previousEstrusAt ?: JSONObject.NULL); put("location", value.locationCode ?: JSONObject.NULL)
        }
    }
    fun decode(operation: String, value: JSONObject): CommandInput? {
        if (operation != "RecordEstrusBatch") return null
        require(value.keys().asSequence().toSet() == setOf("pig", "at", "mode", "origin", "target", "role", "status", "previous", "location"))
        fun string(key: String) = value.get(key) as? String ?: error("Invalid heat record value")
        fun nullable(key: String) = if (value.get(key) == JSONObject.NULL) null else string(key)
        return RecordHeatInput(string("pig"), string("at"), HeatRecordMode.valueOf(string("mode")), nullable("origin"),
            nullable("target"), string("role"), string("status"), nullable("previous"), nullable("location"))
    }
}
