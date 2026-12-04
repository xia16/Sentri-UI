package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class PregnancyQuickResult(val operationId:String,val status:CommandStatus)
data class PregnancyQuickState(val draft:PregnancyQuickDraft?,val confirmed:Boolean,val result:PregnancyQuickResult?)

/** Recording and confirming are different commands. Unclear checks never submit a final outcome. */
data class PregnancyQuickDraft(val status:PregnancyStatus,val recheckDays:Int?=null,val confirm:Boolean=false) {
    val valid get() = if(status==PregnancyStatus.NOT_SURE) !confirm && recheckDays!=null && recheckDays>0 else recheckDays==null
    fun check(taskId:String,pigId:String,unit:String,at:String):CheckPregnancyInput {
        require(valid&&!confirm)
        return CheckPregnancyInput(taskId,pigId,status,at,recheckDays,unit)
    }
}

/** Durable intents use the existing queue/dependency model, never the walk's in-memory previews. */
class PregnancyQuickActions(private val reads:ProductionTaskReads<PregnancyTask>,private val queue:SqliteCommandQueue,
    private val gate:ScopeGate, private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}) {
    private val mutex=Mutex()
    suspend fun state(lease:ScopeLease,taskId:String,pigId:String):PregnancyQuickState = withContext(Dispatchers.IO) {
        gate.check(lease)
        val rows=queue.list(lease.scope).filter{it.input.taskId==taskId&&pigId in it.input.targetPigIds&&it.record.status!=CommandStatus.CANCELLED}
        val latest=rows.filter{it.input is CheckPregnancyInput}.maxWithOrNull(compareBy<QueuedCommand>{it.record.createdAtMillis}.thenBy{it.record.id})
        val check=latest?.input as? CheckPregnancyInput
        val submit=rows.filter{it.input is SubmitPregnancyInput&&(latest==null||it.record.createdAtMillis>=latest.record.createdAtMillis)}.maxByOrNull{it.record.createdAtMillis}
        val problem=rows.filter{it.record.status in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN,CommandStatus.FAILED,CommandStatus.CONFLICTED)}.minWithOrNull(compareBy<QueuedCommand>{it.record.createdAtMillis}.thenBy{it.record.id})
        if(check!=null) return@withContext PregnancyQuickState(PregnancyQuickDraft(check.status,check.reCheckDays),submit!=null,(problem?:submit?:latest).let{PregnancyQuickResult(it.record.operationId,it.record.status)})
        val snapshot=try{reads.task(lease,taskId,cacheOnly=true).value}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){null}
        val row=snapshot?.pigs?.singleOrNull{it.id==pigId}
        PregnancyQuickState(row?.result?.status?.let{status->
            val days=if(status==PregnancyStatus.NOT_SURE)runCatching{(com.sentri.nativeapp.network.TimestampInstant.seconds(requireNotNull(row.result.reCheckAt))-com.sentri.nativeapp.network.TimestampInstant.seconds(requireNotNull(row.result.checkedAt))).divideToIntegralValue(java.math.BigDecimal(86400)).intValueExact()}.getOrNull() else null
            PregnancyQuickDraft(status,days)
        },row?.result?.submittedAt!=null,null)
    }
    suspend fun cancel(lease:ScopeLease,taskId:String,pigId:String,operationId:String) = withContext(Dispatchers.IO){mutex.withLock {
        gate.check(lease)
        queue.cancelPregnancyBranch(lease.scope,operationId,taskId,pigId,System.currentTimeMillis())
    }}
    suspend fun result(lease:ScopeLease,id:String):PregnancyQuickResult=withContext(Dispatchers.IO){
        gate.check(lease);queue.list(lease.scope).single{it.record.operationId==id}.let{PregnancyQuickResult(id,it.record.status)}
    }
    suspend fun save(lease:ScopeLease,pig:PigProfile,task:TaskMetadata,draft:PregnancyQuickDraft):String = withContext(Dispatchers.IO) { mutex.withLock {
        gate.check(lease)
        require(draft.valid&&task.kind==ProductionTaskKind.PREGNANCY&&task.farmId==lease.scope.farmId)
        require(pig.farmId==task.farmId&&pig.lifecycle=="ACTIVE"&&pig.currentBatchId==task.batch.id)
        val snapshot=reads.task(lease,task.id).value?:error("Missing task")
        gate.check(lease)
        require(snapshot.status in setOf("RUNNING","SCHEDULED")&&snapshot.batchId==task.batch.id)
        val target=snapshot.pigs.single{it.id==pig.id}
        require(!target.disabled&&target.location.unitId==pig.location?.unitId&&target.location.locationCode==pig.locationCode)
        val all=queue.list(lease.scope).filter{it.input.taskId==task.id&&pig.id in it.input.targetPigIds&&it.record.status!=CommandStatus.CANCELLED}
        require(all.none{it.record.status in setOf(CommandStatus.UNCERTAIN,CommandStatus.IN_FLIGHT,CommandStatus.FAILED,CommandStatus.CONFLICTED)})
        val pendingSubmit=all.lastOrNull{it.input is SubmitPregnancyInput&&it.record.status!=CommandStatus.SYNCED}
        if(pendingSubmit!=null) { require(draft.confirm);return@withLock pendingSubmit.record.operationId }
        val latest=all.filter{it.input is CheckPregnancyInput}.maxByOrNull{it.record.createdAtMillis}
        val latestInput=latest?.input as? CheckPregnancyInput
        val now=System.currentTimeMillis()
        val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val unit=pig.location?.unitLocation.orEmpty()
        val input:CommandInput
        val dependencies:Set<String>
        if(draft.confirm) {
            require(draft.status!=PregnancyStatus.NOT_SURE)
            require((latestInput?.status?:target.result?.status)==draft.status)
            require(target.result?.submittedAt==null || latest!=null)
            input=SubmitPregnancyInput(task.id,listOf(pig.id),at,unit)
            val prerequisite=latest ?: queue.enqueue(lease.scope,UUID.randomUUID().toString(),
                CheckPregnancyInput(task.id,pig.id,draft.status,requireNotNull(target.result?.checkedAt),null,unit),emptySet(),now)
            runCatching{onSaved(lease,prerequisite)}
            dependencies=setOf(prerequisite.record.id)
        } else {
            if(latest?.record?.status==CommandStatus.QUEUED&&latestInput?.status==draft.status&&latestInput.reCheckDays==draft.recheckDays)
                return@withLock latest.record.operationId
            input=draft.check(task.id,pig.id,unit,at);dependencies=emptySet()
        }
        val saved=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,dependencies,now)
        runCatching{onSaved(lease,saved)}
        saved.record.operationId
    } }
}
