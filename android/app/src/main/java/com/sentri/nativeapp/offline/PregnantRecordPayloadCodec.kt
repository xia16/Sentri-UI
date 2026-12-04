package com.sentri.nativeapp.offline

import com.sentri.nativeapp.inspection.RecordPregnantInput
import org.json.JSONObject

internal object PregnantRecordPayloadCodec {
    fun encode(input: CommandInput): JSONObject? = (input as? RecordPregnantInput)?.let {
        JSONObject().put("pig",it.pigId).put("mating",it.matingAt).put("day",it.matingDay).put("dateOnly",it.dateOnly).put("recorded",it.recordedAt)
            .put("origin",it.originBatchId?:JSONObject.NULL).put("target",it.targetBatchId?:JSONObject.NULL).put("role",it.expectedRole)
            .put("status",it.expectedStatus).put("previous",it.previousMatingAt?:JSONObject.NULL).put("location",it.locationCode?:JSONObject.NULL).put("unit",it.unitId?:JSONObject.NULL)
    }
    fun decode(operation: String,value:JSONObject): CommandInput? {
        if(operation!="RecordPregnancyBatch")return null
        require(value.keys().asSequence().toSet()==setOf("pig","mating","day","dateOnly","recorded","origin","target","role","status","previous","location","unit"))
        fun string(key:String)=value.get(key) as? String?:error("Invalid pregnancy record")
        fun text(key:String)=if(value.get(key)==JSONObject.NULL)null else string(key)
        return RecordPregnantInput(string("pig"),string("mating"),string("day"),value.get("dateOnly") as? Boolean?:error("Invalid date precision"),
            string("recorded"),text("origin"),text("target"),string("role"),string("status"),text("previous"),text("location"),text("unit"))
    }
}
