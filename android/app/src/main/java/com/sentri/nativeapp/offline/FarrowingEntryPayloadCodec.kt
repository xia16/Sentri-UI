package com.sentri.nativeapp.offline

import com.sentri.nativeapp.inspection.JoinFarrowingBatchInput
import org.json.JSONObject

internal object FarrowingEntryPayloadCodec {
    fun encode(input: CommandInput): JSONObject? = (input as? JoinFarrowingBatchInput)?.let {
        JSONObject().put("pig",it.pigId).put("task",it.taskId).put("target",it.targetBatchId).put("origin",it.originBatchId?:JSONObject.NULL)
            .put("role",it.role).put("status",it.expectedStatus).put("previousMating",it.previousMatingAt?:JSONObject.NULL).put("previousFarrowing",it.previousFarrowingAt?:JSONObject.NULL)
            .put("location",it.locationCode?:JSONObject.NULL).put("unit",it.unitId?:JSONObject.NULL).put("mating",it.matingAt).put("day",it.matingDay)
            .put("dateOnly",it.dateOnly).put("boar",it.boarId).put("at",it.recordedAt)
    }
    fun decode(operation: String,value: JSONObject): CommandInput? {
        if(operation != "JoinFarrowingBatch") return null
        require(value.keys().asSequence().toSet() == setOf("pig","task","target","origin","role","status","previousMating","previousFarrowing","location","unit","mating","day","dateOnly","boar","at"))
        fun string(key:String)=value.get(key) as? String?:error("Invalid farrowing entry")
        fun text(key:String)=if(value.get(key)==JSONObject.NULL)null else string(key)
        return JoinFarrowingBatchInput(string("pig"),string("task"),string("target"),text("origin"),string("role"),string("status"),text("previousMating"),text("previousFarrowing"),
            text("location"),text("unit"),string("mating"),string("day"),value.get("dateOnly") as? Boolean?:error("Invalid date precision"),string("boar"),string("at"))
    }
}
