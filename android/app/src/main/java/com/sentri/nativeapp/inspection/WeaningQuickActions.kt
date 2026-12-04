package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class WeaningQuickResult(val operationId:String,val status:CommandStatus,val input:RecordWeaningCheckInput)
class WeaningQuickReads(private val tasks:ProductionTaskReads<LactationTask>,private val catalog:TaskCatalogReads,private val pigs:PigProfileReads) {
    suspend fun context(lease:ScopeLease,taskId:String,pigId:String,networkOnly:Boolean=false):WeaningQuickContext {
        val task=tasks.task(lease,taskId);val metadata=catalog.metadata(lease,taskId);val pig=pigs.detail(lease,pigId)
        val sources=listOf(task.source,metadata.source,pig.source)
        if(networkOnly)require(sources.all{it==DataSource.NETWORK})
        return WeaningQuickContext(requireNotNull(metadata.value),requireNotNull(task.value),requireNotNull(pig.value),DataSource.CACHE in sources)
    }
}
class WeaningQuickActions(private val reads:WeaningQuickReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,
    private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}) {
    private val mutex=Mutex()
    suspend fun record(lease:ScopeLease,taskId:String,pigId:String,execute:Boolean=false):WeaningQuickResult?=withContext(Dispatchers.IO){
        check(lease);queue.list(lease.scope).lastOrNull{it.input is RecordWeaningCheckInput&&it.input.taskId==taskId&&it.input.pigId==pigId&&it.input.execute==execute&&it.record.status!=CommandStatus.CANCELLED}
            ?.let{WeaningQuickResult(it.record.operationId,it.record.status,it.input as RecordWeaningCheckInput)}
    }
    suspend fun save(lease:ScopeLease,shown:WeaningQuickContext,draft:WeaningQuickDraft,execute:Boolean=false):WeaningQuickResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.pig.farmId==lease.scope.farmId&&shown.eligible)
        require(queue.list(lease.scope).none{it.input is RecordWeaningCheckInput&&it.input.taskId==shown.task.id&&it.input.pigId==shown.pig.id&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)})
        require(!execute||shown.executionReady)
        val fresh=reads.context(lease,shown.task.id,shown.pig.id);check(lease)
        require(fresh.eligible&&fresh.task.batchId==shown.task.batchId&&fresh.pig.role==shown.pig.role&&fresh.pig.lifecycle==shown.pig.lifecycle&&
            fresh.pig.locationCode==shown.pig.locationCode&&fresh.pig.location?.unitId==shown.pig.location?.unitId&&
            weaningObservation(requireNotNull(fresh.row?.result))==weaningObservation(requireNotNull(shown.row?.result)))
        require(!execute||fresh.executionReady)
        val now=System.currentTimeMillis()
        val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=RecordWeaningCheckInput(fresh.task.id,fresh.pig.id,fresh.task.batchId,fresh.pig.role,fresh.pig.lifecycle,fresh.pig.locationCode,fresh.pig.location?.unitId,at,draft,requireNotNull(fresh.row?.result),execute,if(execute)"${requireNotNull(fresh.metadata.batch.line).id}-default"else null)
        val deps=queue.list(lease.scope).filter{input.pigId in it.input.targetPigIds&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        check(lease)
        val command=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,now);runCatching{onSaved(lease,command)}
        WeaningQuickResult(command.record.operationId,command.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,taskId:String,pigId:String,id:String)=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);queue.cancelWeaningBranch(lease.scope,id,taskId,pigId,System.currentTimeMillis())
    }}
}
data class WeaningQuickCallbacks(val context:suspend(String,String)->WeaningQuickContext,val save:suspend(WeaningQuickContext,WeaningQuickDraft)->WeaningQuickResult,
    val record:suspend(String,String)->WeaningQuickResult?,val cancel:suspend(String,String,String)->Unit,
    val executionSave:(suspend(WeaningQuickContext,WeaningQuickDraft)->WeaningQuickResult)?=null,val executionRecord:(suspend(String,String)->WeaningQuickResult?)?=null,val lookupTag:(suspend(String)->PigletTagAvailability)?=null)
