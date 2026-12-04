package com.sentri.nativeapp.offline
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.GrowingStage
import org.json.JSONObject
internal object GrowingCompletionPayloadCodec{
    fun encode(input:CommandInput):JSONObject?=(input as? CompleteGrowingTaskInput)?.let{
        JSONObject().put("stage",it.baseline.stage.name).put("baseline",growingCodec(it.baseline.stage).encode(it.baseline)).put("started",it.startedAt?:JSONObject.NULL).put("ended",it.endedAt)
    }
    fun decode(operation:String,v:JSONObject):CommandInput?{
        if(operation!="CompleteGrowingTask")return null
        require(v.keys().asSequence().toSet()==setOf("stage","baseline","started","ended"))
        fun str(k:String)=v.get(k) as? String?:error("Invalid completion payload")
        val stage=GrowingStage.valueOf(str("stage"));val baseline=requireNotNull(growingCodec(stage).decode(str("baseline")))
        require(baseline.stage==stage)
        return CompleteGrowingTaskInput(baseline,if(v.get("started")==JSONObject.NULL)null else str("started"),str("ended"))
    }
}
