package com.sentri.nativeapp.offline
import com.sentri.nativeapp.inspection.*
import org.json.JSONObject
internal object PigIdentityPayloadCodec {
    private fun numbers(v:PigIdentityNumbers)=JSONObject().put("tag",v.tag?:JSONObject.NULL).put("notch",v.notch?:JSONObject.NULL).put("extended",v.extended?:JSONObject.NULL).put("breeder",v.breeder?:JSONObject.NULL)
    private fun text(v:JSONObject,k:String)=if(v.get(k)==JSONObject.NULL)null else v.get(k) as? String?:error("Invalid identity string")
    private fun str(v:JSONObject,k:String)=requireNotNull(text(v,k))
    private fun numbers(v:JSONObject):PigIdentityNumbers{require(v.keys().asSequence().toSet()==setOf("tag","notch","extended","breeder"));return PigIdentityNumbers(text(v,"tag"),text(v,"notch"),text(v,"extended"),text(v,"breeder"))}
    internal fun baseline(b:PigIdentityBaseline)=JSONObject().put("pig",b.pigId).put("farm",b.farmId).put("before",numbers(b.numbers)).put("role",b.role)
        .put("status",b.status?:JSONObject.NULL).put("batch",b.batch?:JSONObject.NULL).put("location",b.location?:JSONObject.NULL).put("unit",b.unit?:JSONObject.NULL).put("lifecycle",b.lifecycle).put("breederState",b.breederState?:JSONObject.NULL)
    internal fun readBaseline(v:JSONObject):PigIdentityBaseline {
        require(v.keys().asSequence().toSet()==setOf("pig","farm","before","role","status","batch","location","unit","lifecycle","breederState"))
        return PigIdentityBaseline(str(v,"pig"),str(v,"farm"),numbers(v.getJSONObject("before")),str(v,"role"),text(v,"status"),text(v,"batch"),text(v,"location"),text(v,"unit"),str(v,"lifecycle"),text(v,"breederState"))
    }
    fun encode(input:CommandInput):JSONObject?=(input as? EditPigIdentityInput)?.let{baseline(it.before).put("next",numbers(it.next)).put("at",it.occurredAt)}
    fun decode(operation:String,v:JSONObject):CommandInput?{
        if(operation!="EditPigIdentity")return null
        require(v.keys().asSequence().toSet()==setOf("pig","farm","before","next","role","status","batch","location","unit","lifecycle","breederState","at"))
        return EditPigIdentityInput(PigIdentityBaseline(str(v,"pig"),str(v,"farm"),numbers(v.getJSONObject("before")),str(v,"role"),text(v,"status"),text(v,"batch"),text(v,"location"),text(v,"unit"),str(v,"lifecycle"),text(v,"breederState")),numbers(v.getJSONObject("next")),str(v,"at"))
    }
}
