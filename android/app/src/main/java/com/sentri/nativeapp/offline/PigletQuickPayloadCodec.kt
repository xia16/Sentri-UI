package com.sentri.nativeapp.offline

import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import org.json.JSONArray
import org.json.JSONObject
import java.math.BigDecimal

internal object PigletQuickPayloadCodec {
    private fun obj(vararg values:Pair<String,Any?>)=JSONObject().apply { values.forEach{(k,v)->put(k,v?:JSONObject.NULL)} }
    fun observation(value:PigletObservation):JSONObject = obj("farrowed" to value.farrowed,"noIdentity" to value.noIdentity,"female" to value.female,"male" to value.male,
        "litter" to value.litter,"adopt" to value.adopt,"foster" to value.foster,"at" to value.farrowedAt,"weight" to value.weight,"identities" to JSONArray(value.identities),"todo" to JSONArray(value.todo))
    fun observation(v:JSONObject):PigletObservation = with(v) {
        fields("farrowed","noIdentity","female","male","litter","adopt","foster","at","weight","identities","todo")
        PigletObservation(flag("farrowed"),integer("noIdentity"),integer("female"),integer("male"),integer("litter"),integer("adopt"),integer("foster"),text("at"),text("weight"),strings("identities"),strings("todo")).also {
            require(listOf(it.noIdentity,it.female,it.male,it.litter,it.adopt,it.foster).all{n->n>=0})
        }
    }
    private fun draft(v:PigletQuickDraft):JSONObject = obj("kind" to v.kind.name,"items" to JSONArray(v.items.map{it.name}.sorted()),"female" to v.female,"male" to v.male,
        "weight" to v.weight?.toPlainString(),"identities" to v.identities?.let { ids->JSONArray(ids.map { obj("tag" to it.earTag,"notch" to it.earNotch,"sex" to it.sex?.name,"weight" to it.birthWeight?.toPlainString(),"breeder" to it.breeder) }) })
    private fun draft(v:JSONObject):PigletQuickDraft = with(v) {
        fields("kind","items","female","male","weight","identities")
        val items=strings("items");require(items.distinct().size==items.size)
        val ids=if(isNull("identities"))null else getJSONArray("identities").let { a->(0 until a.length()).map { i->a.getJSONObject(i).let {
            it.fields("tag","notch","sex","weight","breeder");IdentityPigletInput(it.text("weight")?.toBigDecimal(),it.text("tag"),it.text("notch"),it.flag("breeder"),it.text("sex")?.let(PigletSex::valueOf))
        } } }
        PigletQuickDraft(PigletQuickKind.valueOf(string("kind")),items.map(PigletHandlingItem::valueOf).toSet(),if(isNull("female"))null else integer("female"),if(isNull("male"))null else integer("male"),ids,text("weight")?.let(::BigDecimal))
    }
    fun encode(input:CommandInput):JSONObject? = (input as? RecordPigletQuickInput)?.let {
        obj("task" to it.taskId,"pig" to it.pigId,"batch" to it.batchId,"role" to it.role,"location" to it.locationCode,"unit" to it.unitId,"at" to it.occurredAt,
            "draft" to draft(it.draft),"baseline" to observation(it.baseline),"previous" to it.previousOperation)
    }
    fun decode(operation:String,v:JSONObject):CommandInput? = with(v) {
        if(operation!="RecordPigletQuick")return null
        fields("task","pig","batch","role","location","unit","at","draft","baseline","previous")
        RecordPigletQuickInput(string("task"),string("pig"),string("batch"),string("role"),text("location"),text("unit"),string("at"),draft(getJSONObject("draft")),observation(getJSONObject("baseline")),text("previous"))
    }
    private fun JSONObject.fields(vararg fields:String){require(keys().asSequence().toSet()==fields.toSet())}
    private fun JSONObject.string(key:String)=get(key) as? String?:error("Invalid piglet string")
    private fun JSONObject.text(key:String)=if(get(key)==JSONObject.NULL)null else string(key)
    private fun JSONObject.integer(key:String):Int=when(val v=get(key)){is Int->v;is Long->Math.toIntExact(v);else->error("Invalid piglet count")}
    private fun JSONObject.flag(key:String)=get(key) as? Boolean?:error("Invalid piglet flag")
    private fun JSONObject.strings(key:String)=getJSONArray(key).let{a->(0 until a.length()).map{a.get(it) as? String?:error("Invalid piglet list")}}
}
