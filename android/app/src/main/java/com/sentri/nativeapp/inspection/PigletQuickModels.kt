package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import java.math.BigDecimal

enum class PigletQuickKind { ITEMS, INFO, WEIGHT }
data class PigletObservation(val farrowed: Boolean,val noIdentity: Int,val female: Int,val male: Int,val litter: Int,
    val adopt: Int,val foster: Int,val farrowedAt: String?,val weight: String?,val identities: List<String>,val todo: List<String>)
internal fun pigletIdentityKey(tag:String?,notch:String?,sex:PigletSex?,weight:BigDecimal?) = listOf(tag?.takeIf(String::isNotBlank),notch?.takeIf(String::isNotBlank),sex?.name,weight?.stripTrailingZeros()?.toPlainString())
    .joinToString("") { it?.let { value -> "${value.length}:$value" } ?: "-1:" }
internal fun pigletObservation(row:PigletPig):PigletObservation = requireNotNull(row.result).let { result ->
    PigletObservation(result.farrowed,result.noIdentityCount,result.femaleCount,result.maleCount,result.litterNumber,result.adoptCount,result.fosterCount,
        matingTimeKey(result.lastFarrowingAt),result.totalWeight?.stripTrailingZeros()?.toPlainString(),
        result.identities.map { pigletIdentityKey(it.earTag,it.earNotch,it.sex,it.birthWeight) }.sorted(),
        result.todo.map { listOf(it.type.name,it.planDays.toString(),matingTimeKey(it.completedAt),it.operatorId).joinToString("|") }.sorted())
}
data class PigletQuickContext(val metadata:TaskMetadata,val task:PigletTask,val pig:PigProfile,val cached:Boolean=false,
    val logicalStock: List<LogicalPigletLocation>? = null) {
    init { require(metadata.id==task.id && metadata.kind==ProductionTaskKind.PIGLET_PROCESSING && metadata.farmId==task.farmId && metadata.batch.id==task.batchId && pig.farmId==task.farmId) }
    val row get()=task.pigs.singleOrNull { it.id==pig.id }
    val stock get()=row?.result?.let { Math.addExact(it.noIdentityCount,it.identities.size) }?:0
    val eligible get()=metadata.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED) && task.status in setOf("RUNNING","SCHEDULED") &&
        pig.lifecycle in setOf("ACTIVE","DEAD") && pig.sex!="MALE" && pig.role in setOf("PRODUCTION_SOW","BREEDER_GILT") &&
        (pig.currentBatchId==task.batchId || pig.lifecycle=="DEAD") && metadata.pigs.any { it.id==pig.id && !it.disabled } &&
        row?.let { !it.disabled && it.result?.disabled==false && it.result.farrowed && it.location.locationCode==pig.locationCode && it.location.unitId==pig.location?.unitId }==true && stock>0
}
internal fun pigletAgeDays(at:String?,now:Long=System.currentTimeMillis()):Int? = at?.let { runCatching {
    val elapsed=BigDecimal.valueOf(now,3)-TimestampInstant.seconds(it)
    if(elapsed.signum()<0)null else elapsed.divideToIntegralValue(BigDecimal(86400)).intValueExact()
}.getOrNull() }
data class PigletQuickDraft(val kind:PigletQuickKind,val items:Set<PigletHandlingItem> = emptySet(),val female:Int?=null,val male:Int?=null,
    val identities:List<IdentityPigletInput>?=null,val weight:BigDecimal?=null) {
    init {
        weight?.let { require(it.signum()>0) }
        when(kind) {
            PigletQuickKind.ITEMS -> require(items.isNotEmpty() && PigletHandlingItem.INFO_SUBMISSION !in items && female==null && male==null && identities==null && weight==null)
            PigletQuickKind.WEIGHT -> require(weight!=null && items.isEmpty() && female==null && male==null && identities==null)
            PigletQuickKind.INFO -> {
                require(items.isEmpty() && female!=null && male!=null && female>=0 && male>=0 && Math.addExact(female,male)>0 && identities!=null)
                require(identities.size<=Math.addExact(female,male) && identities.none { it.breeder || it.sex==null || it.earTag.isNullOrBlank() && it.earNotch.isNullOrBlank() })
                require(identities.count { it.sex==PigletSex.MALE }<=male && identities.count { it.sex==PigletSex.FEMALE }<=female)
                identities.forEach { it.birthWeight?.let { kg->require(kg.signum()>0) } }
                val allCodes=identities.flatMap{listOfNotNull(it.earTag?.takeIf(String::isNotBlank),it.earNotch?.takeIf(String::isNotBlank)).distinct()}
                require(allCodes.distinct().size==allCodes.size)
                for(values in listOf(identities.mapNotNull{it.earTag?.takeIf(String::isNotBlank)},identities.mapNotNull{it.earNotch?.takeIf(String::isNotBlank)}))require(values.distinct().size==values.size)
            }
        }
    }
}
data class RecordPigletQuickInput(override val taskId:String,val pigId:String,val batchId:String,val role:String,val locationCode:String?,val unitId:String?,
    val occurredAt:String,val draft:PigletQuickDraft,val baseline:PigletObservation,val previousOperation:String?=null):CommandInput {
    override val operationName get()="RecordPigletQuick"
    override val productionType get()="piglet"
    override val targetPigIds get()=setOf(pigId)
    init { require(listOf(taskId,pigId,batchId,role).all(String::isNotBlank));TimestampAdapter.validate(occurredAt);require(previousOperation==null||previousOperation.isNotBlank()) }
}
internal fun pigletDraftAllowed(draft:PigletQuickDraft,facts:PigletQuickContext):Boolean {
    val result=facts.row?.result?:return false
    if(!facts.eligible)return false
    return when(draft.kind) {
        PigletQuickKind.ITEMS -> draft.items.all { kind->result.todo.any { it.type==kind && it.completedAt==null } }
        PigletQuickKind.WEIGHT -> draft.weight?.compareTo(result.totalWeight?:BigDecimal.ZERO)!=0
        // Existing identity snapshots omit breeder flags: never resend them as false.
        PigletQuickKind.INFO -> result.identities.isEmpty() && Math.addExact(requireNotNull(draft.female),requireNotNull(draft.male))==facts.stock &&
            (draft.female!=result.femaleCount || draft.male!=result.maleCount || !draft.identities.isNullOrEmpty() || draft.weight!=null && draft.weight.compareTo(result.totalWeight?:BigDecimal.ZERO)!=0)
    }
}
internal fun pigletReadback(input:RecordPigletQuickInput,before:PigletObservation,row:PigletPig):Boolean {
    val result=row.result?:return false
    val after=pigletObservation(row)
    if(after.farrowed!=before.farrowed || after.litter!=before.litter || after.adopt!=before.adopt || after.foster!=before.foster || after.farrowedAt!=before.farrowedAt)return false
    return when(input.draft.kind) {
        PigletQuickKind.ITEMS -> after.noIdentity==before.noIdentity && after.identities==before.identities && after.female==before.female && after.male==before.male && after.weight==before.weight &&
            input.draft.items.all { type->result.todo.singleOrNull{it.type==type}?.completedAt?.let { pregnancySameTime(it,input.occurredAt) }==true }
        PigletQuickKind.WEIGHT -> after.noIdentity==before.noIdentity && after.identities==before.identities && after.female==before.female && after.male==before.male && after.todo==before.todo &&
            result.totalWeight?.compareTo(requireNotNull(input.draft.weight))==0
        PigletQuickKind.INFO -> {
            val ids=requireNotNull(input.draft.identities).map { pigletIdentityKey(it.earTag,it.earNotch,it.sex,it.birthWeight) }.sorted()
            val info=result.todo.singleOrNull{it.type==PigletHandlingItem.INFO_SUBMISSION}
            after.identities==ids && after.female==input.draft.female && after.male==input.draft.male &&
                after.noIdentity==Math.addExact(requireNotNull(input.draft.female),requireNotNull(input.draft.male))-ids.size &&
                after.weight==(input.draft.weight?.stripTrailingZeros()?.toPlainString()?:before.weight) &&
                (info==null || pregnancySameTime(info.completedAt,input.occurredAt))
        }
    }
}
