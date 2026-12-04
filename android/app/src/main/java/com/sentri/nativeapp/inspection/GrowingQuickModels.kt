package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*

internal fun growingCodec(stage:GrowingStage)=if(stage==GrowingStage.NURSERY)StageTaskCodecs.nursery else StageTaskCodecs.fattening
internal fun growingTotal(value:GrowingAssessment)=Math.addExact(Math.addExact(value.healthyCount,value.weakCount),value.malformedCount)
internal fun growingComparable(task:GrowingTask)=task.copy(status="SNAPSHOT",pigs=task.pigs.sortedBy{it.id}.map{it.copy(weight=it.weight?.stripTrailingZeros())},locations=task.locations.sortedBy{it.code}.map{it.copy(totalWeight=it.totalWeight.stripTrailingZeros())})
data class GrowingQuickContext(val metadata:TaskMetadata,val task:GrowingTask,val pig:PigProfile,val cached:Boolean=false){
    init{require(metadata.id==task.id&&metadata.batch.id==task.batchId&&metadata.farmId==task.farmId&&pig.farmId==task.farmId&&metadata.kind.name==task.stage.name)}
    val location get()=pig.locationCode
    val members get()=task.pigs.filter{!it.disabled&&it.location.locationCode==location}.sortedBy{it.id}
    val report get()=task.locations.singleOrNull{it.code==location}
    val eligible get()=metadata.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED)&&task.status in setOf("RUNNING","SCHEDULED")&&pig.lifecycle=="ACTIVE"&&
        pig.currentBatchId==task.batchId&&!location.isNullOrBlank()&&members.any{it.id==pig.id}&&members.isNotEmpty()&&members.all{row->row.result?.locationCode==location&&row.location.unitId==pig.location?.unitId&&metadata.pigs.any{it.id==row.id&&!it.disabled}}
    fun baseline()=task.copy(pigs=members,locations=task.locations.filter{it.code==location})
}
data class RecordGrowingCheckInput(val subjectPigId:String,val baseline:GrowingTask,val location:String,val unit:String?,val assessment:GrowingAssessment,val occurredAt:String,val countConfirmed:Boolean):CommandInput {
    override val taskId get()=baseline.id
    override val operationName get()="RecordGrowingCheck"
    override val productionType get()=baseline.stage.productionType
    override val targetPigIds get()=baseline.pigs.map{it.id}.toSet()
    override val groupKeys get()=setOf("pigStatus:${taskId.length}:$taskId${location.length}:$location")+targetPigIds.map{"pig:$it"}
    init{
        require(baseline.pigs.isNotEmpty()&&baseline.pigs.any{it.id==subjectPigId}&&baseline.pigs.all{!it.disabled&&it.location.locationCode==location&&it.result?.locationCode==location})
        TimestampAdapter.validate(occurredAt)
        require(growingTotal(assessment)==Math.addExact(assessment.femaleCount,assessment.maleCount))
        require(countConfirmed||growingTotal(assessment)==baseline.pigs.size)
    }
    fun command()=CheckGrowingInput(taskId,location,baseline.stage,assessment,baseline.pigs.map{row->val result=requireNotNull(row.result)
        GrowingIdentityInput(row.id,location,result.hasIdentity,result.breeder,row.earTag,row.earNotch,row.sex,row.weight)},occurredAt)
}
internal fun growingReadback(input:RecordGrowingCheckInput,facts:GrowingQuickContext):Boolean {
    if(facts.task.id!=input.taskId||facts.task.batchId!=input.baseline.batchId||facts.task.stage!=input.baseline.stage)return false
    val report=facts.task.locations.singleOrNull{it.code==input.location}?:return false
    return pregnancySameTime(report.checkedAt,input.occurredAt)&&report.totalCount==growingTotal(input.assessment)&&report.totalWeight.compareTo(input.assessment.totalWeight)==0
}
