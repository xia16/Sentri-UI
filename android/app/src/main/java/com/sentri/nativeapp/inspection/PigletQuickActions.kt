package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class PigletQuickResult(val operationId:String,val status:CommandStatus,val input:RecordPigletQuickInput)
class PigletQuickReads(private val tasks:ProductionTaskReads<PigletTask>,private val catalog:TaskCatalogReads,private val pigs:PigProfileReads,
    private val stock: (suspend (ScopeLease, String, String) -> List<com.sentri.nativeapp.production.LogicalPigletLocation>?)? = null) {
    suspend fun context(lease:ScopeLease,taskId:String,pigId:String,networkOnly:Boolean=false):PigletQuickContext {
        val task=tasks.task(lease,taskId);val metadata=catalog.metadata(lease,taskId);val pig=pigs.detail(lease,pigId)
        val sources=listOf(task.source,metadata.source,pig.source)
        if(networkOnly)require(sources.all{it==DataSource.NETWORK})
        val latest = if (networkOnly) null else try { stock?.invoke(lease, taskId, pigId) }
            catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
            catch (_: Exception) { null }
        return PigletQuickContext(requireNotNull(metadata.value),requireNotNull(task.value),requireNotNull(pig.value),DataSource.CACHE in sources, latest)
    }
}
class PigletQuickActions(private val reads:PigletQuickReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,
    private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}) {
    private val mutex=Mutex()
    suspend fun records(lease:ScopeLease,taskId:String,pigId:String):List<PigletQuickResult> = withContext(Dispatchers.IO) {
        check(lease)
        queue.list(lease.scope).filter{it.input is RecordPigletQuickInput && it.input.taskId==taskId && it.input.pigId==pigId && it.record.status!=CommandStatus.CANCELLED}
            .map{PigletQuickResult(it.record.operationId,it.record.status,it.input as RecordPigletQuickInput)}
    }
    suspend fun save(lease:ScopeLease,shown:PigletQuickContext,draft:PigletQuickDraft):PigletQuickResult = withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.pig.farmId==lease.scope.farmId && shown.eligible)
        val all=queue.list(lease.scope)
        val previous=all.filter{it.input is RecordPigletQuickInput && it.input.taskId==shown.task.id && it.input.pigId==shown.pig.id && it.record.status!=CommandStatus.CANCELLED}
        require(previous.none{it.record.status in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN,CommandStatus.FAILED,CommandStatus.CONFLICTED)})
        val pending=previous.filter{it.record.status==CommandStatus.QUEUED}
        if(draft.kind==PigletQuickKind.ITEMS)require(pending.none{(it.input as RecordPigletQuickInput).draft.items.any(draft.items::contains)})
        if(draft.kind==PigletQuickKind.INFO)require(pending.none{(it.input as RecordPigletQuickInput).draft.kind==PigletQuickKind.INFO})
        val fresh=reads.context(lease,shown.task.id,shown.pig.id)
        check(lease)
        require(fresh.eligible && fresh.pig.role==shown.pig.role && fresh.pig.locationCode==shown.pig.locationCode && fresh.pig.location?.unitId==shown.pig.location?.unitId &&
            pigletObservation(requireNotNull(fresh.row))==pigletObservation(requireNotNull(shown.row)) && pigletDraftAllowed(draft,fresh))
        val now=System.currentTimeMillis()
        val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=RecordPigletQuickInput(fresh.task.id,fresh.pig.id,fresh.task.batchId,fresh.pig.role,fresh.pig.locationCode,fresh.pig.location?.unitId,at,draft,
            pigletObservation(requireNotNull(fresh.row)),pending.lastOrNull()?.record?.operationId)
        val deps=all.filter{input.pigId in it.input.targetPigIds && it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        check(lease)
        val command=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,maxOf(now,(previous.maxOfOrNull{it.record.createdAtMillis}?:now-1)+1))
        runCatching{onSaved(lease,command)}
        PigletQuickResult(command.record.operationId,command.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,taskId:String,pigId:String,id:String)=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);queue.cancelPigletBranch(lease.scope,id,taskId,pigId,System.currentTimeMillis())
    }}
}
data class PigletQuickCallbacks(val context:suspend(String,String)->PigletQuickContext,val save:suspend(PigletQuickContext,PigletQuickDraft)->PigletQuickResult,
    val records:suspend(String,String)->List<PigletQuickResult>,val cancel:suspend(String,String,String)->Unit)
