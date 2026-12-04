package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

class FarrowingEntryReads(private val pigs: PigProfileReads, private val batches: ProductionAuxiliaryReads,
    private val quick: FarrowingQuickReads, private val mating: MatingQuickReads) {
    suspend fun context(lease: ScopeLease,pigId:String,networkOnly:Boolean=false):FarrowingEntryContext {
        val pig=requireNotNull(pigs.detail(lease,pigId).also { if(networkOnly)require(it.source==DataSource.NETWORK) }.value)
        val batch=pig.currentBatchId?.let { batch(lease,it,networkOnly).let(::requireNotNull) }
        return FarrowingEntryContext(pig,batch)
    }
    suspend fun batch(lease:ScopeLease,id:String,networkOnly:Boolean=false):ProductionBatch? =
        batches.batch(lease,id).also { if(networkOnly)require(it.source==DataSource.NETWORK) }.value
    suspend fun batches(lease:ScopeLease,offset:Int):BatchPage = batches.batches(lease,BatchRequest.active().copy(offset=offset)).value
    suspend fun boar(lease:ScopeLease,id:String,networkOnly:Boolean=false) = mating.boar(lease,id,networkOnly)
    suspend fun selection(lease:ScopeLease,input:JoinFarrowingBatchInput)=FarrowingEntrySelection(batch(lease,input.targetBatchId),boar(lease,input.boarId))
    suspend fun after(lease:ScopeLease,input:JoinFarrowingBatchInput)=quick.context(lease,input.taskId,input.pigId,networkOnly=true)
}
class FarrowingEntryActions(private val reads:FarrowingEntryReads,private val queue:SqliteCommandQueue,
    private val check:(ScopeLease)->Unit,private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}) {
    private val mutex=Mutex()
    suspend fun load(lease:ScopeLease,pigId:String,id:String?=null):FarrowingEntryResult? = withContext(Dispatchers.IO) {
        check(lease)
        val rows=queue.list(lease.scope)
        rows.asReversed().firstNotNullOfOrNull { join ->
            val input=join.input as? JoinFarrowingBatchInput
            if(input==null || input.pigId!=pigId || join.record.status==CommandStatus.CANCELLED || id!=null && join.record.operationId!=id) null
            else rows.singleOrNull { (it.input as? RecordFarrowingInput)?.joinOperation==join.record.operationId && it.record.status!=CommandStatus.CANCELLED }?.let { record ->
                if(id==null && join.record.status==CommandStatus.SYNCED && record.record.status==CommandStatus.SYNCED) null
                else FarrowingEntryResult(join.record.operationId,join.record.status,input,record.record.operationId,record.record.status,(record.input as RecordFarrowingInput).counts)
            }
        }
    }
    suspend fun save(lease:ScopeLease,shown:FarrowingEntryContext,draft:FarrowingEntryDraft):FarrowingEntryResult = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease);require(shown.joinAllowed && shown.pig.farmId==lease.scope.farmId)
        val rows=queue.list(lease.scope)
        require(rows.none { it.input is JoinFarrowingBatchInput && it.input.pigId==shown.pig.id && it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED) })
        require(rows.none { it.input is RecordFarrowingInput && it.input.pigId==shown.pig.id && it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED) })
        val target=requireNotNull(reads.batch(lease,draft.batchId))
        require(target.farmId==lease.scope.farmId && farrowingEntryCandidate(target))
        require(reads.boar(lease,draft.boarId)?.let { it.farmId==lease.scope.farmId && matingBoarEligible(it) }==true)
        val now=System.currentTimeMillis()
        val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply { timeZone=java.util.TimeZone.getTimeZone("UTC") }.format(java.util.Date(now))
        val task=target.tasks.single { it.kind==ProductionTaskKind.FARROWING && it.status in farrowingEntryStatuses }
        val pig=shown.pig
        val join=JoinFarrowingBatchInput(pig.id,task.id,target.id,pig.currentBatchId,pig.role,requireNotNull(heatProductionStatus(pig)),pig.lastMatingAt,pig.lastFarrowingAt,
            pig.locationCode,pig.location?.unitId,draft.matingAt,draft.matingDay,draft.dateOnly,draft.boarId,at)
        require(farrowingEntryPreconditions(join,reads.context(lease,pig.id)))
        val deps=rows.filter { pig.id in it.input.targetPigIds && it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED) }.map { it.record.id }.toSet()
        check(lease)
        val commands=queue.enqueueFarrowingEntry(lease.scope,UUID.randomUUID().toString(),join,farrowingCounts(draft.counts),deps,now)
        commands.forEach { runCatching { onSaved(lease,it) } }
        val child=commands.last()
        FarrowingEntryResult(commands.first().record.operationId,commands.first().record.status,join,child.record.operationId,child.record.status,(child.input as RecordFarrowingInput).counts)
    } }
    suspend fun cancel(lease:ScopeLease,pigId:String,id:String)=withContext(Dispatchers.IO) { mutex.withLock {
        check(lease);queue.cancelFarrowingEntry(lease.scope,id,pigId,System.currentTimeMillis())
    } }
}
data class FarrowingEntrySelection(val batch:ProductionBatch?,val boar:PigProfile?)
data class FarrowingEntryCallbacks(val context:suspend(String)->FarrowingEntryContext,val batches:suspend(Int)->BatchPage,
    val boars:suspend(Int)->PigProfilePage,val findBoar:suspend(String)->PigProfile?,
    val save:suspend(FarrowingEntryContext,FarrowingEntryDraft)->FarrowingEntryResult,
    val load:suspend(String,String?)->FarrowingEntryResult?,val cancel:suspend(String,String)->Unit,
    val selection:suspend(JoinFarrowingBatchInput)->FarrowingEntrySelection = {FarrowingEntrySelection(null,null)})
