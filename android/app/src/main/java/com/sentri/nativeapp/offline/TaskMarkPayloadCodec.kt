package com.sentri.nativeapp.offline
import com.sentri.nativeapp.inspection.RecordTaskMarkInput
import com.sentri.nativeapp.production.ProductionTaskKind
import org.json.JSONObject
internal object TaskMarkPayloadCodec {
    fun encode(input:CommandInput):JSONObject?=(input as? RecordTaskMarkInput)?.let{
        JSONObject().put("task",it.taskId).put("pig",it.pigId).put("batch",it.batchId).put("kind",it.kind.name).put("before",it.before?:JSONObject.NULL)
            .put("mark",it.mark?:JSONObject.NULL).put("at",it.occurredAt).put("location",it.location?:JSONObject.NULL).put("unit",it.unit?:JSONObject.NULL)
    }
    fun decode(operation:String,v:JSONObject):CommandInput? {
        if(operation!="RecordTaskMark")return null
        require(v.keys().asSequence().toSet()==setOf("task","pig","batch","kind","before","mark","at","location","unit"))
        fun str(k:String)=v.get(k) as? String?:error("Invalid task mark")
        fun text(k:String)=if(v.get(k)==JSONObject.NULL)null else str(k)
        return RecordTaskMarkInput(str("task"),str("pig"),str("batch"),ProductionTaskKind.valueOf(str("kind")),text("before"),text("mark"),str("at"),text("location"),text("unit"))
    }
}
