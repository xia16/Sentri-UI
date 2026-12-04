package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class GrowingQuickResult(val operationId:String,val status:CommandStatus,val input:RecordGrowingCheckInput)
class GrowingQuickReads(private val nursery:ProductionTaskReads<GrowingTask>,private val fattening:ProductionTaskReads<GrowingTask>,private val catalog:TaskCatalogReads,private val pigs:PigProfileReads){
    suspend fun context(lease:ScopeLease,id:String,pigId:String,networkOnly:Boolean=false):GrowingQuickContext{
        val meta=catalog.metadata(lease,id);val kind=requireNotNull(meta.value).kind
        require(kind in setOf(ProductionTaskKind.NURSERY,ProductionTaskKind.FATTENING))
        val task=(if(kind==ProductionTaskKind.NURSERY)nursery else fattening).task(lease,id);val pig=pigs.detail(lease,pigId)
        val sources=listOf(meta.source,task.source,pig.source);if(networkOnly)require(sources.all{it==DataSource.NETWORK})
        return GrowingQuickContext(requireNotNull(meta.value),requireNotNull(task.value),requireNotNull(pig.value),DataSource.CACHE in sources)
    }
}
class GrowingQuickActions(private val reads:GrowingQuickReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}){
    private val mutex=Mutex()
    suspend fun record(lease:ScopeLease,task:String,location:String):GrowingQuickResult?=withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).lastOrNull{it.input is RecordGrowingCheckInput&&it.input.taskId==task&&it.input.location==location&&it.record.status!=CommandStatus.CANCELLED}
            ?.let{GrowingQuickResult(it.record.operationId,it.record.status,it.input as RecordGrowingCheckInput)}
    }
    suspend fun save(lease:ScopeLease,shown:GrowingQuickContext,value:GrowingAssessment,confirmed:Boolean):GrowingQuickResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.task.farmId==lease.scope.farmId&&shown.eligible)
        require(record(lease,shown.task.id,requireNotNull(shown.location))?.status.let{it==null||it==CommandStatus.SYNCED})
        val fresh=reads.context(lease,shown.task.id,shown.pig.id);check(lease)
        require(fresh.eligible&&fresh.location==shown.location&&growingComparable(fresh.baseline())==growingComparable(shown.baseline()))
        val now=System.currentTimeMillis();val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=RecordGrowingCheckInput(shown.pig.id,fresh.baseline(),requireNotNull(fresh.location),fresh.pig.location?.unitId,value,at,confirmed)
        val deps=queue.list(lease.scope).filter{it.input.targetPigIds.any(input.targetPigIds::contains)&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        val cmd=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,now);runCatching{onSaved(lease,cmd)}
        GrowingQuickResult(cmd.record.operationId,cmd.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,id:String)=withContext(Dispatchers.IO){check(lease);queue.cancelGrowingRecord(lease.scope,id,System.currentTimeMillis())}
}
data class GrowingQuickCallbacks(val context:suspend(String,String)->GrowingQuickContext,val save:suspend(GrowingQuickContext,GrowingAssessment,Boolean)->GrowingQuickResult,
    val record:suspend(String,String)->GrowingQuickResult?,val cancel:suspend(String)->Unit,val completion:GrowingCompletionCallbacks?=null)
