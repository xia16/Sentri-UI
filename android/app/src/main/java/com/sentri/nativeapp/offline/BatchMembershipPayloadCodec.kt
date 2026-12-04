package com.sentri.nativeapp.offline
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.ProductionBatchStatus
import org.json.JSONObject
internal object BatchMembershipPayloadCodec {
    fun encode(input:CommandInput):JSONObject?=(input as? ChangeBatchMembershipInput)?.let{
        JSONObject().put("before",PigIdentityPayloadCodec.baseline(it.before)).put("target",JSONObject().put("id",it.target.id).put("farm",it.target.farm).put("line",it.target.line).put("serial",it.target.serial).put("status",it.target.status.name).put("default",it.target.default))
            .put("action",it.action.name).put("originLine",it.originLine?:JSONObject.NULL).put("at",it.occurredAt)
    }
    fun decode(operation:String,v:JSONObject):CommandInput?{
        if(operation!="ChangeBatchMembership")return null
        require(v.keys().asSequence().toSet()==setOf("before","target","action","originLine","at"))
        val target=v.getJSONObject("target");require(target.keys().asSequence().toSet()==setOf("id","farm","line","serial","status","default"))
        fun text(o:JSONObject,k:String)=o.get(k) as? String?:error("Invalid batch string")
        return ChangeBatchMembershipInput(PigIdentityPayloadCodec.readBaseline(v.getJSONObject("before")),BatchMembershipTarget(text(target,"id"),text(target,"farm"),text(target,"line"),text(target,"serial"),ProductionBatchStatus.valueOf(text(target,"status")),target.get("default") as? Boolean?:error("Invalid default")),BatchMembershipAction.valueOf(text(v,"action")),if(v.isNull("originLine"))null else text(v,"originLine"),text(v,"at"))
    }
}
