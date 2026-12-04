package com.sentri.nativeapp.offline

import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.SubmitPostpartumInput
import org.json.JSONObject

internal object PostpartumQuickPayloadCodec {
    fun encode(input:CommandInput):JSONObject?=(input as? RecordPostpartumInput)?.let{
        JSONObject().put("command",JSONObject(CommandPayloadCodec.encode(it.command()))).put("batch",it.batchId).put("role",it.role)
            .put("location",it.locationCode?:JSONObject.NULL).put("unit",it.unitId?:JSONObject.NULL)
            .put("baseline",JSONObject().put("farrowing",it.baseline.farrowingAt).put("description",it.baseline.description?:JSONObject.NULL)
                .put("obsolete",it.baseline.obsoleted).put("reason",it.baseline.reason?:JSONObject.NULL).put("operator",it.baseline.operatorId?:JSONObject.NULL))
    }
    fun decode(operation:String,value:JSONObject):CommandInput? {
        if(operation!="RecordTaskPostpartum")return null
        require(value.keys().asSequence().toSet()==setOf("command","batch","role","location","unit","baseline"))
        fun text(obj:JSONObject,key:String)=if(obj.get(key)==JSONObject.NULL)null else obj.get(key) as? String?:error("Invalid postpartum string")
        val command=CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,value.getJSONObject("command").toString()) as? SubmitPostpartumInput?:error("Invalid postpartum command")
        val before=value.getJSONObject("baseline")
        require(before.keys().asSequence().toSet()==setOf("farrowing","description","obsolete","reason","operator"))
        return RecordPostpartumInput(command.taskId,command.pigId,requireNotNull(text(value,"batch")),requireNotNull(text(value,"role")),text(value,"location"),text(value,"unit"),
            requireNotNull(command.checkedAt),PostpartumQuickDraft(command.assessment,command.description.orEmpty(),command.obsoleted,command.obsoletedReason.orEmpty()),
            PostpartumBaseline(requireNotNull(text(before,"farrowing")),text(before,"description"),before.get("obsolete") as? Boolean?:error("Invalid postpartum boolean"),text(before,"reason"),text(before,"operator")))
    }
}
