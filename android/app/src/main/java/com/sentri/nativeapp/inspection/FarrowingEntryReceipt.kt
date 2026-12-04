package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.FarrowingQuickPayloadCodec
import org.json.JSONObject

data class FarrowingEntryReceipt(val operationId: String, val pigId: String, val batchId: String, val taskId: String, val matingAt: String,
    val after: FarrowingObservation? = null) {
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("pig",pigId).put("batch",batchId)
        .put("task",taskId).put("mating",matingAt).put("after",after?.let(FarrowingQuickPayloadCodec::observation)?:JSONObject.NULL).toString()
    fun validates(input: JoinFarrowingBatchInput, id: String) = operationId == id && pigId == input.pigId && batchId == input.targetBatchId &&
        taskId == input.taskId && pregnancySameTime(matingAt,input.matingAt)
    companion object {
        fun decode(text:String)=JSONObject(text).let {
            require(it.keys().asSequence().toSet() == setOf("format","accepted","operation","pig","batch","task","mating","after"))
            require(it.get("format")==1 && it.get("accepted")==true)
            FarrowingEntryReceipt(it.getString("operation"),it.getString("pig"),it.getString("batch"),it.getString("task"),it.getString("mating"),
                if(it.isNull("after"))null else FarrowingQuickPayloadCodec.observation(it.getJSONObject("after")))
        }
    }
}
internal fun farrowingJoinReadback(input: JoinFarrowingBatchInput, facts: FarrowingQuickContext): FarrowingObservation? {
    val row=facts.row?:return null
    if(facts.task.id != input.taskId || facts.task.batchId != input.targetBatchId || facts.pig.id != input.pigId ||
        facts.pig.currentBatchId != input.targetBatchId || facts.pig.role != input.role || facts.pig.lifecycle != "ACTIVE" ||
        facts.metadata.pigs.none { it.id == input.pigId && !it.disabled } || row.disabled || row.result?.disabled != false ||
        !pregnancySameTime(row.result?.matingAt,input.matingAt)) return null
    return farrowingObservation(row)
}
