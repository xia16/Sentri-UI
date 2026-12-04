package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.FarrowingQuickPayloadCodec
import org.json.JSONObject

/** Accepted and read-confirmed are separate so projection lag cannot trigger a duplicate birth record. */
data class FarrowingQuickReceipt(val operationId: String, val before: FarrowingObservation, val after: FarrowingObservation? = null) {
    fun encode(): String = JSONObject().put("format",1).put("operation",operationId).put("accepted",true)
        .put("before",FarrowingQuickPayloadCodec.observation(before)).put("after",after?.let(FarrowingQuickPayloadCodec::observation) ?: JSONObject.NULL).toString()
    fun validates(input: RecordFarrowingInput, id: String): Boolean = operationId == id &&
        farrowingCountsIncrease(before.counts,input.counts) && (after == null || after.counts == input.counts &&
            after.status == if(input.completed) com.sentri.nativeapp.production.FarrowingStatus.COMPLETED else com.sentri.nativeapp.production.FarrowingStatus.FARROWING)
    companion object {
        fun decode(text: String) = JSONObject(text).let {
            require(it.keys().asSequence().toSet() == setOf("format","operation","accepted","before","after"))
            require(it.getInt("format") == 1 && it.get("accepted") == true && it.getString("operation").isNotBlank())
            FarrowingQuickReceipt(it.getString("operation"),FarrowingQuickPayloadCodec.observation(it.getJSONObject("before")),
                if(it.isNull("after")) null else FarrowingQuickPayloadCodec.observation(it.getJSONObject("after")))
        }
    }
}
