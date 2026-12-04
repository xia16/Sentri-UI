package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class PostpartumQuickResult(val operationId:String,val status:CommandStatus,val input:RecordPostpartumInput)
class PostpartumQuickReads(private val tasks:ProductionTaskReads<PostpartumTask>,private val catalog:TaskCatalogReads,private val pigs:PigProfileReads) {
    suspend fun context(lease:ScopeLease,taskId:String,pigId:String,networkOnly:Boolean=false):PostpartumQuickContext {
        val task=tasks.task(lease,taskId);val metadata=catalog.metadata(lease,taskId);val pig=pigs.detail(lease,pigId)
        val sources=listOf(task.source,metadata.source,pig.source)
        if(networkOnly)require(sources.all{it==DataSource.NETWORK})
        return PostpartumQuickContext(requireNotNull(metadata.value),requireNotNull(task.value),requireNotNull(pig.value),DataSource.CACHE in sources)
    }
}
class PostpartumQuickActions(private val reads:PostpartumQuickReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,
    private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}) {
    private val mutex=Mutex()
    suspend fun record(lease:ScopeLease,taskId:String,pigId:String):PostpartumQuickResult?=withContext(Dispatchers.IO){
        check(lease);queue.list(lease.scope).lastOrNull{it.input is RecordPostpartumInput && it.input.taskId==taskId && it.input.pigId==pigId && it.record.status!=CommandStatus.CANCELLED}
            ?.let{PostpartumQuickResult(it.record.operationId,it.record.status,it.input as RecordPostpartumInput)}
    }
    suspend fun save(lease:ScopeLease,shown:PostpartumQuickContext,draft:PostpartumQuickDraft):PostpartumQuickResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.pig.farmId==lease.scope.farmId && shown.editable && record(lease,shown.task.id,shown.pig.id)==null)
        val fresh=reads.context(lease,shown.task.id,shown.pig.id);check(lease)
        require(fresh.editable && fresh.task.batchId==shown.task.batchId && fresh.pig.role==shown.pig.role && fresh.pig.locationCode==shown.pig.locationCode && fresh.pig.location?.unitId==shown.pig.location?.unitId && postpartumSameBaseline(postpartumBaseline(fresh),postpartumBaseline(shown)))
        val now=System.currentTimeMillis()
        val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=RecordPostpartumInput(fresh.task.id,fresh.pig.id,fresh.task.batchId,fresh.pig.role,fresh.pig.locationCode,fresh.pig.location?.unitId,at,draft,postpartumBaseline(fresh))
        val deps=queue.list(lease.scope).filter{input.pigId in it.input.targetPigIds && it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        check(lease)
        val command=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,now);runCatching{onSaved(lease,command)}
        PostpartumQuickResult(command.record.operationId,command.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,taskId:String,pigId:String,id:String)=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);queue.cancelPostpartumBranch(lease.scope,id,taskId,pigId,System.currentTimeMillis())
    }}
}
data class PostpartumQuickCallbacks(val context:suspend(String,String)->PostpartumQuickContext,val save:suspend(PostpartumQuickContext,PostpartumQuickDraft)->PostpartumQuickResult,
    val record:suspend(String,String)->PostpartumQuickResult?,val cancel:suspend(String,String,String)->Unit)
