package com.sentri.nativeapp.offline
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import org.json.JSONObject
internal object GrowingQuickPayloadCodec {
    fun encode(input:CommandInput):JSONObject?=(input as? RecordGrowingCheckInput)?.let{
        JSONObject().put("subject",it.subjectPigId).put("stage",it.baseline.stage.name).put("baseline",growingCodec(it.baseline.stage).encode(it.baseline))
            .put("command",JSONObject(CommandPayloadCodec.encode(it.command()))).put("unit",it.unit?:JSONObject.NULL).put("confirmed",it.countConfirmed)
    }
    fun decode(operation:String,v:JSONObject):CommandInput?{
        if(operation!="RecordGrowingCheck")return null
        require(v.keys().asSequence().toSet()==setOf("subject","stage","baseline","command","unit","confirmed"))
        fun str(k:String)=v.get(k) as? String?:error("Invalid growing payload")
        val stage=GrowingStage.valueOf(str("stage"));val baseline=requireNotNull(growingCodec(stage).decode(str("baseline")))
        val cmd=CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,v.getJSONObject("command").toString()) as? CheckGrowingInput?:error("Invalid growing command")
        val input=RecordGrowingCheckInput(str("subject"),baseline,cmd.locationCode,if(v.isNull("unit"))null else str("unit"),cmd.assessment,requireNotNull(cmd.checkedAt),v.get("confirmed") as? Boolean?:error("Invalid confirmation"))
        require(input.command()==cmd&&stage==baseline.stage);return input
    }
}
