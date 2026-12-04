package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.network.JsonValue
import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import org.json.JSONObject

/** Only the first assessment is supported by the legacy submit endpoint. */
data class PostpartumBaseline(val farrowingAt:String,val description:String?,val obsoleted:Boolean,val reason:String?,val operatorId:String?) {
    init { TimestampAdapter.validate(farrowingAt) }
}
data class PostpartumQuickContext(val metadata:TaskMetadata,val task:PostpartumTask,val pig:PigProfile,val cached:Boolean=false) {
    init { require(metadata.id==task.id && metadata.kind==ProductionTaskKind.POSTPARTUM && metadata.farmId==task.farmId && metadata.batch.id==task.batchId && pig.farmId==task.farmId) }
    val row get()=task.pigs.singleOrNull{it.id==pig.id}
    val available get()=metadata.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED) && task.status in setOf("RUNNING","SCHEDULED") &&
        pig.lifecycle=="ACTIVE" && pig.sex!="MALE" && pig.role in setOf("PRODUCTION_SOW","BREEDER_GILT") && pig.currentBatchId==task.batchId &&
        metadata.pigs.any{it.id==pig.id&&!it.disabled} && row?.let{!it.disabled && it.result?.disabled==false && it.result.farrowed &&
            it.result.farrowingAt!=null && it.location.locationCode==pig.locationCode && it.location.unitId==pig.location?.unitId}==true
    val editable get()=available && row?.result?.let{it.assessment==null && it.checkedAt==null}==true
}
internal fun postpartumBaseline(context:PostpartumQuickContext):PostpartumBaseline {
    val result=requireNotNull(context.row?.result)
    require(result.assessment==null && result.checkedAt==null && result.farrowed)
    return PostpartumBaseline(requireNotNull(result.farrowingAt),result.description,result.obsoleted,result.obsoletedReason,result.operatorId)
}
internal fun postpartumSameBaseline(a:PostpartumBaseline,b:PostpartumBaseline)=pregnancySameTime(a.farrowingAt,b.farrowingAt) &&
    a.description==b.description && a.obsoleted==b.obsoleted && a.reason==b.reason && a.operatorId==b.operatorId
internal fun postpartumDefaultAssessment()=SowAssessment(ActivityLevel.NORMAL,BackfatThickness.MODERATE,BodyConditionScore.SCORE_3,
    FeedingSituation.NORMAL,MastitisSeverity.NO_MASSTITIS,MilkProductionCapacity.MEDIUM,SecretionStatus.NORMAL,null,null,null)

data class PostpartumQuickDraft(val assessment:SowAssessment,val description:String="",val obsoleted:Boolean=false,val reason:String="") {
    init { require(description.length<=500 && reason.length<=500 && (obsoleted || reason.isEmpty())) }
}
data class RecordPostpartumInput(override val taskId:String,val pigId:String,val batchId:String,val role:String,val locationCode:String?,val unitId:String?,
    val occurredAt:String,val draft:PostpartumQuickDraft,val baseline:PostpartumBaseline):CommandInput {
    override val operationName get()="RecordTaskPostpartum"
    override val productionType get()="postpartum"
    override val targetPigIds get()=setOf(pigId)
    init {
        require(listOf(taskId,pigId,batchId).all(String::isNotBlank) && role in setOf("PRODUCTION_SOW","BREEDER_GILT"));TimestampAdapter.validate(occurredAt)
        require(draft.assessment.prolapse==null && draft.assessment.recurred==null && draft.assessment.resolved==null)
    }
    fun command()=SubmitPostpartumInput(taskId,pigId,draft.assessment,occurredAt,draft.description.takeIf(String::isNotBlank),draft.obsoleted,draft.reason.takeIf(String::isNotBlank))
}
/** Strictly reads all currently documented fields; unknown data is shown read-only rather than overwritten. */
internal fun postpartumAssessment(value:JsonValue?):SowAssessment?=value?.let{json->
    runCatching{
        val obj=JSONObject(json.encoded)
        val required=setOf("activity_level","backfat_thickness","body_condition_score","feeding_situation","mastitis_severity","milk_production_capacity","secretion_status")
        require(obj.keys().asSequence().toSet().let{it.containsAll(required)&&it.all{key->key in required||key in setOf("prolapse_type","prolapse_recurred","prolapse_resolved")}})
        fun text(key:String)=if(!obj.has(key)||obj.isNull(key))null else obj.get(key) as? String?:error("Invalid assessment value")
        fun bool(key:String)=if(!obj.has(key)||obj.isNull(key))null else obj.get(key) as? Boolean?:error("Invalid assessment boolean")
        SowAssessment(ActivityLevel.valueOf(requireNotNull(text("activity_level"))),BackfatThickness.valueOf(requireNotNull(text("backfat_thickness"))),
            BodyConditionScore.valueOf(requireNotNull(text("body_condition_score"))),FeedingSituation.valueOf(requireNotNull(text("feeding_situation"))),
            MastitisSeverity.valueOf(requireNotNull(text("mastitis_severity"))),MilkProductionCapacity.valueOf(requireNotNull(text("milk_production_capacity"))),
            SecretionStatus.valueOf(requireNotNull(text("secretion_status"))),text("prolapse_type")?.let(ProlapseType::valueOf),bool("prolapse_recurred"),bool("prolapse_resolved"))
    }.getOrNull()
}
internal fun postpartumMatches(input:RecordPostpartumInput,context:PostpartumQuickContext):Boolean {
    if(context.pig.farmId!=context.task.farmId||context.task.id!=input.taskId||context.task.batchId!=input.batchId)return false
    val result=context.row?.result?:return false
    return pregnancySameTime(result.checkedAt,input.occurredAt) && pregnancySameTime(result.farrowingAt,input.baseline.farrowingAt) &&
        postpartumAssessment(result.assessment)==input.draft.assessment && result.description.orEmpty()==input.draft.description &&
        result.obsoleted==input.draft.obsoleted && result.obsoletedReason.orEmpty()==input.draft.reason
}
