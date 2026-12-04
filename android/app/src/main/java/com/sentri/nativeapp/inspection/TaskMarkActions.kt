package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class TaskMarkContext(val task:TaskMetadata,val pig:PigProfile,val cached:Boolean=false) {
    init{require(task.farmId==pig.farmId)}
    val member get()=task.pigs.singleOrNull{it.id==pig.id}
    val eligible get()=task.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED)&&pig.lifecycle in setOf("ACTIVE","DEAD")&&member?.disabled==false
}
data class RecordTaskMarkInput(override val taskId:String,val pigId:String,val batchId:String,val kind:ProductionTaskKind,val before:String?,val mark:String?,
    val occurredAt:String,val location:String?,val unit:String?):CommandInput {
    override val operationName get()="RecordTaskMark"
    override val productionType get()=kind.name.lowercase(java.util.Locale.ROOT)
    override val targetPigIds get()=setOf(pigId)
    init{require(listOf(taskId,pigId,batchId).all(String::isNotBlank));TimestampAdapter.validate(occurredAt);require(mark==null||mark.isNotBlank()&&mark.length<=500);require(mark!=before)}
    fun command()=MarkTaskPigInput(taskId,pigId,batchId,mark)
}
data class TaskMarkResult(val operationId:String,val status:CommandStatus,val input:RecordTaskMarkInput)
class TaskMarkReads(private val catalog:TaskCatalogReads,private val pigs:PigProfileReads){
    suspend fun context(lease:ScopeLease,taskId:String,pigId:String,networkOnly:Boolean=false):TaskMarkContext {
        val task=catalog.metadata(lease,taskId);val pig=pigs.detail(lease,pigId)
        if(networkOnly)require(task.source==DataSource.NETWORK&&pig.source==DataSource.NETWORK)
        return TaskMarkContext(requireNotNull(task.value),requireNotNull(pig.value),task.source==DataSource.CACHE||pig.source==DataSource.CACHE)
    }
}
class TaskMarkActions(private val reads:TaskMarkReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}){
    private val mutex=Mutex()
    suspend fun record(lease:ScopeLease,task:String,pig:String):TaskMarkResult?=withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).lastOrNull{it.input is RecordTaskMarkInput&&it.input.taskId==task&&it.input.pigId==pig&&it.record.status!=CommandStatus.CANCELLED}
            ?.let{TaskMarkResult(it.record.operationId,it.record.status,it.input as RecordTaskMarkInput)}
    }
    suspend fun save(lease:ScopeLease,shown:TaskMarkContext,mark:String?):TaskMarkResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.task.farmId==lease.scope.farmId&&shown.eligible)
        require(record(lease,shown.task.id,shown.pig.id)?.status.let{it==null||it==CommandStatus.SYNCED})
        val fresh=reads.context(lease,shown.task.id,shown.pig.id);check(lease)
        require(fresh.eligible&&fresh.task.batch.id==shown.task.batch.id&&fresh.task.kind==shown.task.kind&&fresh.member?.mark==shown.member?.mark&&fresh.pig.locationCode==shown.pig.locationCode&&fresh.pig.location?.unitId==shown.pig.location?.unitId)
        val now=System.currentTimeMillis();val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=RecordTaskMarkInput(fresh.task.id,fresh.pig.id,fresh.task.batch.id,fresh.task.kind,fresh.member?.mark,mark?.trim(),at,fresh.pig.locationCode,fresh.pig.location?.unitId)
        val deps=queue.list(lease.scope).filter{input.pigId in it.input.targetPigIds&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        val command=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,now);runCatching{onSaved(lease,command)}
        TaskMarkResult(command.record.operationId,command.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,task:String,pig:String,id:String)=withContext(Dispatchers.IO){check(lease);queue.cancelTaskMark(lease.scope,id,task,pig,System.currentTimeMillis())}
}
data class TaskMarkCallbacks(val context:suspend(String,String)->TaskMarkContext,val save:suspend(TaskMarkContext,String?)->TaskMarkResult,
    val record:suspend(String,String)->TaskMarkResult?,val cancel:suspend(String,String,String)->Unit)
