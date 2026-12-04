package com.sentri.nativeapp.offline

import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import org.json.JSONObject

internal object WeaningQuickPayloadCodec {
    fun encode(input:CommandInput):JSONObject?=(input as? RecordWeaningCheckInput)?.let{
        JSONObject().put("command",JSONObject(CommandPayloadCodec.encode(it.command()))).put("batch",it.batchId).put("role",it.role).put("lifecycle",it.lifecycle)
            .put("location",it.locationCode?:JSONObject.NULL).put("unit",it.unitId?:JSONObject.NULL).put("baseline",StageTaskCodecs.encodeLactationResult(it.baseline))
            .put("defaultBatch",it.expectedDefaultBatch?:JSONObject.NULL).put("execute",it.execute).put("sowEdited",it.draft.sow!=null).put("countConfirmed",it.draft.countConfirmed).put("countReason",it.draft.countReason)
    }
    fun decode(operation:String,value:JSONObject):CommandInput? {
        if(operation !in setOf("RecordWeaningCheck","ExecuteWeaning"))return null
        require((value.keys().asSequence().toSet()-setOf("execute","defaultBatch"))==setOf("command","batch","role","lifecycle","location","unit","baseline","sowEdited","countConfirmed","countReason"))
        fun text(key:String)=if(value.get(key)==JSONObject.NULL)null else value.get(key) as? String?:error("Invalid weaning string")
        fun bool(key:String)=value.get(key) as? Boolean?:error("Invalid weaning boolean")
        val command=CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,value.getJSONObject("command").toString()) as? SubmitLactationInput?:error("Invalid weaning command")
        val sow=if(bool("sowEdited"))PostpartumQuickDraft(requireNotNull(command.assessment),command.description.orEmpty(),command.obsoleted,command.obsoletedReason.orEmpty())else null
        return RecordWeaningCheckInput(command.taskId,command.pigId,requireNotNull(text("batch")),requireNotNull(text("role")),requireNotNull(text("lifecycle")),text("location"),text("unit"),requireNotNull(command.checkedAt),
            WeaningQuickDraft(requireNotNull(command.counts),command.femaleCount,command.maleCount,command.totalWeight,requireNotNull(command.identities),sow,bool("countConfirmed"),requireNotNull(text("countReason"))),
            StageTaskCodecs.decodeLactationResult(value.getJSONObject("baseline")),if(value.has("execute"))bool("execute")else false,if(value.has("defaultBatch"))text("defaultBatch")else null).also{require(it.operationName==operation)}
    }
}
