package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import org.json.JSONObject
import java.math.BigDecimal

internal val weaningAliveTypes=listOf(FarrowingPigletType.HEALTHY,FarrowingPigletType.WEAK,FarrowingPigletType.MALFORMED)
internal fun weaningTotal(counts:List<PigletCount>)=counts.filter{it.type in weaningAliveTypes}.fold(0){n,c->Math.addExact(n,c.count)}
/** A code moving between tag/notch fields is still an identity edit and must be checked again. */
internal fun weaningChangedIdentities(before:List<IdentityPigletInput>,after:List<IdentityPigletInput>):List<IdentityPigletInput>{
    val pairs=before.map{it.earTag to it.earNotch}.toSet()
    return after.filter{(it.earTag to it.earNotch) !in pairs}
}
internal fun weaningIdentityKey(id:IdentityPigletInput)=listOf(id.earTag,id.earNotch,id.sex?.name,id.breeder.toString(),id.birthWeight?.stripTrailingZeros()?.toPlainString()).joinToString(""){v->v?.let{"${it.length}:$it"}?:"-1:"}
internal fun weaningIdentities(result:LactationResult)=result.identities.map{IdentityPigletInput(it.piglet.birthWeight,it.piglet.earTag,it.piglet.earNotch,it.breeder,it.piglet.sex)}
internal fun weaningAssessmentKey(value:com.sentri.nativeapp.network.JsonValue?):String?=value?.let{
    val obj=JSONObject(it.encoded)
    obj.keys().asSequence().sorted().joinToString(""){k->val v=obj.get(k);"${k.length}:$k${v.toString().length}:$v"}
}
internal fun weaningObservation(result:LactationResult):String {
    val sow=result.sow
    return (listOf(sow.disabled.toString(),matingTimeKey(sow.checkedAt),weaningAssessmentKey(sow.assessment),sow.description,matingTimeKey(sow.farrowingAt),
        sow.farrowed.toString(),sow.obsoleted.toString(),sow.obsoletedReason,sow.operatorId,result.femaleCount.toString(),result.maleCount.toString(),
        result.noIdentityCount.toString(),result.initialTotalCount?.toString(),result.totalWeight?.stripTrailingZeros()?.toPlainString())+
        listOf(farrowingCounts(result.counts).joinToString("|"){"${it.type.name}:${it.count}"},weaningIdentities(result).map(::weaningIdentityKey).sorted().joinToString(";")
    )).joinToString(""){v->v?.let{"${it.length}:$it"}?:"-1:"}
}
data class WeaningQuickContext(val metadata:TaskMetadata,val task:LactationTask,val pig:PigProfile,val cached:Boolean=false) {
    init { require(metadata.id==task.id && metadata.kind==ProductionTaskKind.LACTATION && metadata.farmId==task.farmId && metadata.batch.id==task.batchId && pig.farmId==task.farmId) }
    val row get()=task.pigs.singleOrNull{it.id==pig.id}
    val executionReady get()=eligible && metadata.batch.line!=null && pig.lifecycle=="ACTIVE" && metadata.status==ProductionTaskStatus.RUNNING && task.status=="RUNNING" &&
        metadata.batch.tasks.filter{it.kind==ProductionTaskKind.FARROWING}.let{it.isNotEmpty()&&it.all{t->t.status==ProductionTaskStatus.COMPLETED}}
    val stock get()=row?.result?.let{Math.addExact(it.noIdentityCount,it.identities.size)}?:0
    val eligible get()=metadata.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED) && task.status in setOf("RUNNING","SCHEDULED") &&
        pig.lifecycle in setOf("ACTIVE","DEAD") && pig.sex!="MALE" && pig.role in setOf("PRODUCTION_SOW","BREEDER_GILT") &&
        (pig.currentBatchId==task.batchId || pig.lifecycle=="DEAD"&&pig.currentBatchId==null) && metadata.pigs.any{it.id==pig.id&&!it.disabled} &&
        row?.let{!it.disabled && it.result?.sow?.let{sow->!sow.disabled && sow.farrowed && sow.farrowingAt!=null &&
            (pig.lifecycle=="DEAD" || (pig.productionStatus?:pig.breederProductionStatus)=="LACTATING")}==true &&
            it.location.locationCode==pig.locationCode && it.location.unitId==pig.location?.unitId}==true
}
data class WeaningQuickDraft(val counts:List<PigletCount>,val female:Int,val male:Int,val weight:BigDecimal?,val identities:List<IdentityPigletInput>,
    val sow:PostpartumQuickDraft?=null,val countConfirmed:Boolean=false,val countReason:String="") {
    init {
        require(counts==farrowingCounts(counts) && female>=0 && male>=0 && countReason.length<=500)
        val total=weaningTotal(counts);require(total>0 && Math.addExact(female,male)==total && identities.size<=total)
        weight?.let{require(it.signum()>0)}
        require(identities.all{it.sex!=null && (!it.earTag.isNullOrBlank()||!it.earNotch.isNullOrBlank()) && (it.birthWeight==null||it.birthWeight.signum()>=0)})
        require(identities.count{it.sex==PigletSex.FEMALE}<=female && identities.count{it.sex==PigletSex.MALE}<=male)
        val codes=identities.flatMapIndexed{index,id->listOfNotNull(id.earTag?.takeIf(String::isNotBlank),id.earNotch?.takeIf(String::isNotBlank)).distinct().map{it to index}}
        require(codes.groupBy{it.first}.values.all{it.map{v->v.second}.distinct().size==1})
    }
}
data class RecordWeaningCheckInput(override val taskId:String,val pigId:String,val batchId:String,val role:String,val lifecycle:String,val locationCode:String?,val unitId:String?,
    val occurredAt:String,val draft:WeaningQuickDraft,val baseline:LactationResult,val execute:Boolean=false,val expectedDefaultBatch:String?=null):CommandInput {
    override val operationName get()=if(execute)"ExecuteWeaning" else "RecordWeaningCheck"
    override val productionType get()="lactation"
    override val targetPigIds get()=setOf(pigId)
    init {
        require(listOf(taskId,pigId,batchId).all(String::isNotBlank)&&role in setOf("PRODUCTION_SOW","BREEDER_GILT")&&lifecycle in setOf("ACTIVE","DEAD"));TimestampAdapter.validate(occurredAt)
        require(lifecycle!="DEAD"||draft.sow==null);require(!execute||lifecycle=="ACTIVE"&&!expectedDefaultBatch.isNullOrBlank())
        require(draft.countConfirmed || weaningTotal(draft.counts)==Math.addExact(baseline.noIdentityCount,baseline.identities.size))
        require(draft.counts.filter{it.type !in weaningAliveTypes}==farrowingCounts(baseline.counts).filter{it.type !in weaningAliveTypes})
    }
    fun command()=SubmitLactationInput(taskId,pigId,draft.sow?.assessment,occurredAt,draft.sow?.description?:baseline.sow.description,
        draft.sow?.obsoleted?:baseline.sow.obsoleted,draft.sow?.reason?:baseline.sow.obsoletedReason,draft.female,draft.male,draft.weight,draft.identities,draft.counts)
}
internal fun weaningReadback(input:RecordWeaningCheckInput,after:WeaningQuickContext):Boolean {
    if(after.task.id!=input.taskId||after.task.batchId!=input.batchId)return false
    val result=after.row?.result?:return false;val before=input.baseline;val draft=input.draft
    if(farrowingCounts(result.counts)!=draft.counts||result.femaleCount!=draft.female||result.maleCount!=draft.male||
        result.noIdentityCount!=weaningTotal(draft.counts)-draft.identities.size || result.initialTotalCount!=before.initialTotalCount ||
        weaningIdentities(result).map(::weaningIdentityKey).sorted()!=draft.identities.map(::weaningIdentityKey).sorted())return false
    val weight=draft.weight?:before.totalWeight?:java.math.BigDecimal.ZERO.takeIf{input.execute}
    if(result.totalWeight?.stripTrailingZeros()!=weight?.stripTrailingZeros())return false
    if(!pregnancySameTime(result.sow.farrowingAt,before.sow.farrowingAt)||result.sow.farrowed!=before.sow.farrowed||!input.execute&&result.sow.disabled!=before.sow.disabled)return false
    val sow=draft.sow
    return if(sow==null)weaningAssessmentKey(result.sow.assessment)==weaningAssessmentKey(before.sow.assessment) &&
        matingTimeKey(result.sow.checkedAt)==matingTimeKey(before.sow.checkedAt) && result.sow.description==before.sow.description &&
        result.sow.obsoleted==before.sow.obsoleted && result.sow.obsoletedReason==before.sow.obsoletedReason
    else pregnancySameTime(result.sow.checkedAt,input.occurredAt)&&postpartumAssessment(result.sow.assessment)==sow.assessment &&
        result.sow.description.orEmpty()==sow.description && result.sow.obsoleted==sow.obsoleted && result.sow.obsoletedReason.orEmpty()==sow.reason
}

internal fun weanExecutionReadback(input:RecordWeaningCheckInput,after:WeaningQuickContext)=weaningReadback(input,after)&&
    (!input.execute || after.pig.productionStatus=="NOT_IN_ESTRUS"&&after.pig.currentBatchId==input.expectedDefaultBatch&&pregnancySameTime(after.pig.lastLactationAt,input.occurredAt))
