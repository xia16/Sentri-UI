package com.sentri.nativeapp.inspection

import org.json.JSONObject

/** The same mating date may already exist before this observation; only an explicit acceptance proves a write. */
data class PregnantRecordReceipt(val operationId:String,val matingAt:String,val batchId:String?,val confirmed:Boolean=false) {
    fun encode()=JSONObject().put("format",1).put("operation",operationId).put("mating",matingAt)
        .put("batch",batchId?:JSONObject.NULL).put("accepted",true).put("confirmed",confirmed).toString()
    fun validates(input:RecordPregnantInput,id:String)=operationId==id&&pregnancySameTime(matingAt,input.matingAt)&&batchId==(input.targetBatchId?:input.originBatchId)
    companion object {
        fun decode(text:String)=JSONObject(text).let {
            require(it.keys().asSequence().toSet()==setOf("format","operation","mating","batch","accepted","confirmed"))
            require(it.getInt("format")==1&&it.get("accepted")==true)
            PregnantRecordReceipt(it.getString("operation"),it.getString("mating"),if(it.isNull("batch"))null else it.getString("batch"),
                it.get("confirmed") as? Boolean?:error("Invalid pregnancy receipt"))
        }
    }
}
