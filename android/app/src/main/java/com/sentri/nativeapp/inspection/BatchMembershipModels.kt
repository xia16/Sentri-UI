package com.sentri.nativeapp.inspection

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.type.*
import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.production.*

/** Frozen batch facts; task types are never interpreted as the pig's production state. */
data class BatchMembershipTarget(val id:String,val farm:String,val line:String,val serial:String,val status:ProductionBatchStatus,val default:Boolean) {
    init { require(listOf(id,farm,line,serial).all(String::isNotBlank)) }
    companion object { fun from(batch:ProductionBatch)=BatchMembershipTarget(batch.id,batch.farmId,batch.lineId,batch.serial,batch.status,batch.isDefaultBatch) }
}
enum class BatchMembershipAction { JOIN, LEAVE }
internal fun batchMembershipProductionState(before:PigIdentityBaseline)=before.breederState?:before.status
internal fun validateBatchMembership(before:PigIdentityBaseline,target:BatchMembershipTarget,action:BatchMembershipAction,originLine:String?) {
    require(before.pigId.isNotBlank()&&before.farmId==target.farm&&before.lifecycle=="ACTIVE"&&before.batch!=target.id)
    require(originLine==null||originLine.isNotBlank())
    require(batchMembershipProductionState(before)!=null&&ProductionLineBreederStatus.entries.any{it.rawValue==batchMembershipProductionState(before)})
    if(action==BatchMembershipAction.JOIN)require(!target.default&&target.status in setOf(ProductionBatchStatus.PLANNING,ProductionBatchStatus.STARTED))
    else require(before.batch!=null&&originLine!=null&&target.default&&target.line==originLine&&target.id=="$originLine-default"&&before.batch!=target.id)
}

/** Approved legacy semantics: move the batch membership, retaining a known real production state. */
data class ChangeBatchMembershipInput(val before:PigIdentityBaseline,val target:BatchMembershipTarget,val action:BatchMembershipAction,
    val originLine:String?,val occurredAt:String):CommandInput {
    override val operationName get()="ChangeBatchMembership"
    override val productionType get()="batch"
    override val taskId:String? get()=null
    override val targetPigIds get()=setOf(before.pigId)
    init {
        validateBatchMembership(before,target,action,originLine)
        TimestampAdapter.validate(occurredAt)
    }
    fun joinGraphql():ProductionJoinBatchCommandStrawberryInput {
        require(action==BatchMembershipAction.JOIN)
        return ProductionJoinBatchCommandStrawberryInput(batch_id=target.id,pigs=Optional.Present(listOf(ProductionBatchPigInput(
            pig_id=before.pigId,production_status=Optional.Present(ProductionLineBreederStatus.valueOf(requireNotNull(batchMembershipProductionState(before)))),extra=Optional.Absent))))
    }
    fun leaveGraphql():ProductionLeaveBatchCommandStrawberryInput {
        require(action==BatchMembershipAction.LEAVE)
        return ProductionLeaveBatchCommandStrawberryInput(batch_id=requireNotNull(before.batch),pig_ids=Optional.Present(listOf(before.pigId)))
    }
}
