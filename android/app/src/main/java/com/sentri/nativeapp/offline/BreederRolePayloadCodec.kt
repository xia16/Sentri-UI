package com.sentri.nativeapp.offline
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.BreederRoleAction
import com.sentri.nativeapp.production.*
import org.json.JSONArray
import org.json.JSONObject
internal object BreederRolePayloadCodec {
    fun encode(input:CommandInput):JSONObject?=(input as? ChangeBreederRoleInput)?.let{
        JSONObject().put("before",PigIdentityPayloadCodec.baseline(it.before)).put("sex",it.sex?:JSONObject.NULL).put("action",it.action.name).put("newSex",it.newSex?.name?:JSONObject.NULL).put("at",it.occurredAt)
            .put("flags",JSONArray(it.flags.map{f->JSONObject().put("id",f.id).put("kind",f.kind.name).put("batch",f.batch).put("disabled",f.disabled).put("breeder",f.breeder)}))
    }
    fun decode(operation:String,v:JSONObject):CommandInput?{
        if(operation!="ChangeInspectionBreederRole")return null
        require(v.keys().asSequence().toSet()==setOf("before","sex","action","newSex","at","flags"))
        fun str(o:JSONObject,k:String)=o.get(k) as? String?:error("Invalid breeder string")
        fun text(k:String)=if(v.get(k)==JSONObject.NULL)null else str(v,k)
        fun bool(o:JSONObject,k:String)=o.get(k) as? Boolean?:error("Invalid breeder flag")
        val items=v.getJSONArray("flags")
        val flags=(0 until items.length()).map{items.getJSONObject(it).let{f->
            require(f.keys().asSequence().toSet()==setOf("id","kind","batch","disabled","breeder"))
            BreederTaskFlag(str(f,"id"),ProductionTaskKind.valueOf(str(f,"kind")),str(f,"batch"),bool(f,"disabled"),bool(f,"breeder"))
        }}
        return ChangeBreederRoleInput(PigIdentityPayloadCodec.readBaseline(v.getJSONObject("before")),text("sex"),BreederRoleAction.valueOf(str(v,"action")),text("newSex")?.let(PigletSex::valueOf),flags,str(v,"at"))
    }
}
