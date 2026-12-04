package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*

/** Cancelling a check must cancel its unsent confirmations too; another pig's work is never silently changed. */
internal fun pregnancyCancellationPlan(rows:List<QueuedCommand>,operationId:String,taskId:String,pigId:String):List<QueuedCommand> = unitRoundCancellationPlan(rows,operationId,taskId,pigId,PregnancyQuickSync.operations)

internal fun unitRoundCancellationPlan(rows:List<QueuedCommand>,operationId:String,taskId:String,pigId:String,operations:Set<String>):List<QueuedCommand> {
    val root=rows.single{it.record.operationId==operationId}
    require(root.record.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))
    val ids=mutableSetOf(root.record.id)
    while(true){
        val children=rows.filter{it.record.status!=CommandStatus.CANCELLED&&it.record.dependsOn.any(ids::contains)}.map{it.record.id}
        if(!ids.addAll(children))break
    }
    val plan=rows.filter{it.record.id in ids}
    require(plan.all{it.input.operationName in operations&&it.input.taskId==taskId&&it.input.targetPigIds==setOf(pigId)&&
        it.record.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED)}){"Dependent work requires separate review"}
    return plan.sortedWith(compareByDescending<QueuedCommand>{it.record.createdAtMillis}.thenByDescending{it.record.id})
}
