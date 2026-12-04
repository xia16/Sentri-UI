package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.PigletQuickPayloadCodec
import org.json.JSONObject

data class PigletQuickReceipt(val operationId:String,val before:PigletObservation,val after:PigletObservation?=null) {
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("before",PigletQuickPayloadCodec.observation(before))
        .put("after",after?.let(PigletQuickPayloadCodec::observation)?:JSONObject.NULL).toString()
    companion object {
        fun decode(text:String)=JSONObject(text).let{
            require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","before","after"))
            require(it.get("format")==1 && it.get("accepted")==true && it.getString("operation").isNotBlank())
            PigletQuickReceipt(it.getString("operation"),PigletQuickPayloadCodec.observation(it.getJSONObject("before")),if(it.isNull("after"))null else PigletQuickPayloadCodec.observation(it.getJSONObject("after")))
        }
    }
}
