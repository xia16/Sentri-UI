package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class ReEstrusQuickResult(val operationId:String,val status:CommandStatus)
data class ReEstrusQuickState(val draft:ReEstrusQuickDraft?,val confirmed:Boolean,val result:ReEstrusQuickResult?)

/** Check and confirmation retain the legacy three-outcome return-heat contract. */
data class ReEstrusQuickDraft(val status:ReEstrusStatus,val confirm:Boolean=false) {
    val valid get() = true
    fun check(taskId:String,pigId:String,unit:String,at:String):CheckReEstrusInput {
        require(!confirm)
        return CheckReEstrusInput(taskId,pigId,status,at,unit)
    }
}

/** Durable intents use the existing queue/dependency model, never the walk's in-memory previews. */
class ReEstrusQuickActions(private val reads:ProductionTaskReads<ReEstrusTask>,private val queue:SqliteCommandQueue,
    private val gate:ScopeGate, private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}) {
    private val mutex=Mutex()
    suspend fun state(lease:ScopeLease,taskId:String,pigId:String):ReEstrusQuickState = withContext(Dispatchers.IO) {
        gate.check(lease)
        val rows=queue.list(lease.scope).filter{it.input.taskId==taskId&&pigId in it.input.targetPigIds&&it.record.status!=CommandStatus.CANCELLED}
        val latest=rows.filter{it.input is CheckReEstrusInput}.maxWithOrNull(compareBy<QueuedCommand>{it.record.createdAtMillis}.thenBy{it.record.id})
        val check=latest?.input as? CheckReEstrusInput
        val submit=rows.filter{it.input is SubmitReEstrusInput&&(latest==null||it.record.createdAtMillis>=latest.record.createdAtMillis)}.maxByOrNull{it.record.createdAtMillis}
        val problem=rows.filter{it.record.status in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN,CommandStatus.FAILED,CommandStatus.CONFLICTED)}.minWithOrNull(compareBy<QueuedCommand>{it.record.createdAtMillis}.thenBy{it.record.id})
        if(check!=null) return@withContext ReEstrusQuickState(ReEstrusQuickDraft(check.status),submit!=null,(problem?:submit?:latest).let{ReEstrusQuickResult(it.record.operationId,it.record.status)})
        val snapshot=try{reads.task(lease,taskId,cacheOnly=true).value}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){null}
        val row=snapshot?.pigs?.singleOrNull{it.id==pigId}
        ReEstrusQuickState(row?.result?.status?.let{ReEstrusQuickDraft(it)},row?.result?.submittedAt!=null||row?.result?.isInReEstrus==true,null)
    }
    suspend fun cancel(lease:ScopeLease,taskId:String,pigId:String,operationId:String) = withContext(Dispatchers.IO){mutex.withLock {
        gate.check(lease)
        queue.cancelReEstrusBranch(lease.scope,operationId,taskId,pigId,System.currentTimeMillis())
    }}
    suspend fun result(lease:ScopeLease,id:String):ReEstrusQuickResult=withContext(Dispatchers.IO){
        gate.check(lease);queue.list(lease.scope).single{it.record.operationId==id}.let{ReEstrusQuickResult(id,it.record.status)}
    }
    suspend fun save(lease:ScopeLease,pig:PigProfile,task:TaskMetadata,draft:ReEstrusQuickDraft):String = withContext(Dispatchers.IO) { mutex.withLock {
        gate.check(lease)
        require(draft.valid&&task.kind==ProductionTaskKind.RE_ESTRUS&&task.farmId==lease.scope.farmId)
        require(pig.farmId==task.farmId&&pig.lifecycle=="ACTIVE"&&pig.currentBatchId==task.batch.id)
        val snapshot=reads.task(lease,task.id).value?:error("Missing task")
        gate.check(lease)
        require(snapshot.status in setOf("RUNNING","SCHEDULED")&&snapshot.batchId==task.batch.id)
        val target=snapshot.pigs.single{it.id==pig.id}
        require(!target.disabled&&target.location.unitId==pig.location?.unitId&&target.location.locationCode==pig.locationCode)
        val all=queue.list(lease.scope).filter{it.input.taskId==task.id&&pig.id in it.input.targetPigIds&&it.record.status!=CommandStatus.CANCELLED}
        require(all.none{it.record.status in setOf(CommandStatus.UNCERTAIN,CommandStatus.IN_FLIGHT,CommandStatus.FAILED,CommandStatus.CONFLICTED)})
        val latest=all.filter{it.input is CheckReEstrusInput}.maxByOrNull{it.record.createdAtMillis}
        val pendingSubmit=all.lastOrNull{it.input is SubmitReEstrusInput&&it.record.status!=CommandStatus.SYNCED&&(latest==null||it.record.createdAtMillis>=latest.record.createdAtMillis)}
        if(pendingSubmit!=null&&draft.confirm)return@withLock pendingSubmit.record.operationId
        val latestInput=latest?.input as? CheckReEstrusInput
        val now=System.currentTimeMillis()
        val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val unit=pig.location?.unitLocation.orEmpty()
        val input:CommandInput
        val dependencies:Set<String>
        if(draft.confirm) {
            require((latestInput?.status?:target.result?.status)==draft.status)
            require(target.result?.submittedAt==null || latest!=null)
            input=SubmitReEstrusInput(task.id,listOf(pig.id),at,unit)
            val prerequisite=latest ?: queue.enqueue(lease.scope,UUID.randomUUID().toString(),
                CheckReEstrusInput(task.id,pig.id,draft.status,requireNotNull(target.result?.checkedAt),unit),emptySet(),now)
            runCatching{onSaved(lease,prerequisite)}
            dependencies=setOf(prerequisite.record.id)
        } else {
            if(latest?.record?.status==CommandStatus.QUEUED&&latestInput?.status==draft.status)
                return@withLock latest.record.operationId
            input=draft.check(task.id,pig.id,unit,at);dependencies=emptySet()
        }
        val saved=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,dependencies,now)
        runCatching{onSaved(lease,saved)}
        saved.record.operationId
    } }
}
