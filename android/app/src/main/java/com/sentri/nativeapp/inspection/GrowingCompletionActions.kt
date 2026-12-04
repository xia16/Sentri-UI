package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.network.TimestampAdapter
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class GrowingCompletionPen(val code:String,val unit:String?,val unitLabel:String?,val label:String?,val pigs:Int,val checkedAt:String?)
internal fun growingCompletionPens(task:GrowingTask)=task.pigs.filter{!it.disabled&&!it.location.locationCode.isNullOrBlank()}.groupBy{requireNotNull(it.location.locationCode)}.map{(code,pigs)->
    GrowingCompletionPen(code,pigs.map{it.location.unitId}.distinct().singleOrNull(),pigs.first().location.unitLocation,pigs.first().location.penLocation,pigs.size,task.locations.singleOrNull{it.code==code}?.checkedAt)
}.sortedBy{it.code}
internal fun growingCompletionSnapshotValid(task:GrowingTask)=task.pigs.map{it.id}.distinct().size==task.pigs.size&&task.pigs.any{!it.disabled}&&task.pigs.filter{!it.disabled}.all{
    !it.location.locationCode.isNullOrBlank()&&!it.location.unitId.isNullOrBlank()&&it.result?.locationCode==it.location.locationCode
}&&growingCompletionPens(task).all{it.unit!=null}
internal fun growingCompletionBlocking(rows:List<QueuedCommand>,task:String,pigs:Set<String>,exclude:String?=null)=rows.count{
    it.record.operationId!=exclude&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)&&(it.input.taskId==task||it.input.targetPigIds.any(pigs::contains))
}
data class GrowingCompletionContext(val metadata:TaskMetadata,val task:GrowingTask,val cached:Boolean,val online:Boolean,val blocking:Int){
    init{require(metadata.id==task.id&&metadata.batch.id==task.batchId&&metadata.farmId==task.farmId&&metadata.kind.name==task.stage.name&&blocking>=0)}
    val pens get()=growingCompletionPens(task)
    val checked get()=pens.count{it.checkedAt!=null}
    val membersValid get()=growingCompletionSnapshotValid(task)&&metadata.pigs.map{it.id to it.disabled}.toSet()==task.pigs.map{it.id to it.disabled}.toSet()
    val ready get()=metadata.status==ProductionTaskStatus.RUNNING&&task.status=="RUNNING"&&membersValid&&checked==pens.size&&blocking==0&&!cached&&online
}
data class CompleteGrowingTaskInput(val baseline:GrowingTask,val startedAt:String?,val endedAt:String):ProductionTaskCompletionInput {
    override val operationName get()="CompleteGrowingTask"
    override val productionType get()=baseline.stage.productionType
    override val taskId get()=baseline.id
    override val targetPigIds get()=baseline.pigs.filter{!it.disabled}.map{it.id}.toSet()
    override val groupKeys get()=setOf("taskComplete:$taskId","task:$taskId")+targetPigIds.map{"pig:$it"}
    init{
        require(baseline.id.isNotBlank()&&baseline.farmId.isNotBlank()&&baseline.batchId.isNotBlank()&&baseline.status=="RUNNING")
        require(growingCompletionSnapshotValid(baseline)&&growingCompletionPens(baseline).all{it.checkedAt!=null})
        TimestampAdapter.validate(endedAt);startedAt?.let{TimestampAdapter.validate(it);require(com.sentri.nativeapp.network.TimestampInstant.seconds(endedAt)>=com.sentri.nativeapp.network.TimestampInstant.seconds(it))}
    }
    fun command()=CompleteTaskInput(taskId,baseline.batchId,ProductionTaskKind.valueOf(baseline.stage.name),endedAt)
}
data class GrowingCompletionResult(val operationId:String,val status:CommandStatus,val input:CompleteGrowingTaskInput)
class GrowingCompletionReads(private val nursery:ProductionTaskReads<GrowingTask>,private val fattening:ProductionTaskReads<GrowingTask>,private val catalog:TaskCatalogReads,
    private val queue:SqliteCommandQueue,private val queueContext:(ScopeLease)->QueueContext?){
    suspend fun context(lease:ScopeLease,id:String,networkOnly:Boolean=false,exclude:String?=null):GrowingCompletionContext=withContext(Dispatchers.IO){
        val metadata=catalog.metadata(lease,id);val meta=requireNotNull(metadata.value);require(meta.kind in setOf(ProductionTaskKind.NURSERY,ProductionTaskKind.FATTENING))
        val detail=(if(meta.kind==ProductionTaskKind.NURSERY)nursery else fattening).task(lease,id)
        if(networkOnly)require(metadata.source==DataSource.NETWORK&&detail.source==DataSource.NETWORK)
        val task=requireNotNull(detail.value);val pigs=task.pigs.filter{!it.disabled}.map{it.id}.toSet()
        val ctx=queueContext(lease)
        val rows=queue.list(lease.scope)
        val ignore=exclude?:rows.lastOrNull{it.input is CompleteGrowingTaskInput&&it.input.taskId==id&&it.record.status!=CommandStatus.CANCELLED}?.record?.operationId
        GrowingCompletionContext(meta,task,metadata.source==DataSource.CACHE||detail.source==DataSource.CACHE,ctx?.let{it.scope==lease.scope&&it.authenticated&&it.goodNetwork}==true,growingCompletionBlocking(rows,id,pigs,ignore))
    }
}
class GrowingCompletionActions(private val reads:GrowingCompletionReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,private val enabledStages:Set<GrowingStage> = setOf(GrowingStage.NURSERY)){
    private val mutex=Mutex()
    suspend fun record(lease:ScopeLease,task:String):GrowingCompletionResult?=withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).lastOrNull{it.input is CompleteGrowingTaskInput&&it.input.taskId==task&&it.record.status!=CommandStatus.CANCELLED}?.let{GrowingCompletionResult(it.record.operationId,it.record.status,it.input as CompleteGrowingTaskInput)}
    }
    suspend fun completed(lease:ScopeLease,unit:String,pigs:Set<String>):List<GrowingCompletionResult> =withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).filter{it.input is CompleteGrowingTaskInput&&it.record.status==CommandStatus.SYNCED&&it.input.baseline.pigs.any{row->row.id in pigs&&row.location.unitId==unit}}
            .map{GrowingCompletionResult(it.record.operationId,it.record.status,it.input as CompleteGrowingTaskInput)}
    }
    suspend fun prepare(lease:ScopeLease,shown:GrowingCompletionContext):GrowingCompletionResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.metadata.farmId==lease.scope.farmId&&shown.ready&&shown.task.stage in enabledStages)
        require(record(lease,shown.task.id)==null)
        val fresh=reads.context(lease,shown.task.id,networkOnly=true);check(lease)
        require(fresh.ready&&growingComparable(fresh.task)==growingComparable(shown.task)&&fresh.metadata.startedAt==shown.metadata.startedAt)
        val now=System.currentTimeMillis();val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=CompleteGrowingTaskInput(fresh.task,fresh.metadata.startedAt,at)
        val command=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,emptySet(),now)
        GrowingCompletionResult(command.record.operationId,command.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,task:String,id:String)=withContext(Dispatchers.IO){check(lease);queue.cancelGrowingCompletion(lease.scope,task,id,System.currentTimeMillis())}
}
data class GrowingCompletionCallbacks(val context:suspend(String)->GrowingCompletionContext,val submit:suspend(GrowingCompletionContext)->GrowingCompletionResult,
    val record:suspend(String)->GrowingCompletionResult?,val cancel:suspend(String,String)->Unit,val enabledStages:Set<GrowingStage> = setOf(GrowingStage.NURSERY))
internal fun growingCompletionMatches(input:CompleteGrowingTaskInput,facts:GrowingCompletionContext)=facts.metadata.id==input.taskId&&facts.metadata.kind.name==input.baseline.stage.name&&facts.task.stage==input.baseline.stage&&
    facts.metadata.batch.id==input.baseline.batchId&&facts.task.batchId==input.baseline.batchId&&facts.metadata.status==ProductionTaskStatus.COMPLETED&&facts.task.status=="COMPLETED"&&pregnancySameTime(facts.metadata.endedAt,input.endedAt)
