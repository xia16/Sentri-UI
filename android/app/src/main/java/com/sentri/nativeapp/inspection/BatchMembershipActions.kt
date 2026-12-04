package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

data class BatchMembershipResult(val operationId:String,val status:CommandStatus,val input:ChangeBatchMembershipInput)
class BatchMembershipActions(private val reads:BatchMembershipReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,
    private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}) {
    private val mutex=Mutex()
    suspend fun record(lease:ScopeLease,pig:String):BatchMembershipResult?=withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).lastOrNull{it.input is ChangeBatchMembershipInput&&it.input.before.pigId==pig&&it.record.status!=CommandStatus.CANCELLED}
            ?.let{BatchMembershipResult(it.record.operationId,it.record.status,it.input as ChangeBatchMembershipInput)}
    }
    suspend fun completed(lease:ScopeLease,unit:String,pigs:Set<String>):List<BatchMembershipResult> =withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).filter{it.input is ChangeBatchMembershipInput&&it.record.status==CommandStatus.SYNCED&&it.input.before.unit==unit&&it.input.before.pigId in pigs}
            .map{BatchMembershipResult(it.record.operationId,it.record.status,it.input as ChangeBatchMembershipInput)}
    }
    suspend fun save(lease:ScopeLease,shown:BatchMembershipContext,target:ProductionBatch,removing:Boolean):BatchMembershipResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.pig.farmId==lease.scope.farmId)
        require(record(lease,shown.pig.id)?.status.let{it==null||it==CommandStatus.SYNCED})
        val fresh=reads.context(lease,shown.pig.id);val next=reads.target(lease,target.id);check(lease)
        require(PigIdentityBaseline.from(fresh.pig)==PigIdentityBaseline.from(shown.pig)&&fresh.current?.lineId==shown.current?.lineId)
        require(BatchMembershipTarget.from(next)==BatchMembershipTarget.from(target))
        if(removing)require(fresh.productionBatch!=null&&fresh.defaultBatch?.id==next.id)
        val now=System.currentTimeMillis();val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=ChangeBatchMembershipInput(PigIdentityBaseline.from(fresh.pig),BatchMembershipTarget.from(next),if(removing)BatchMembershipAction.LEAVE else BatchMembershipAction.JOIN,fresh.current?.lineId,at)
        val deps=queue.list(lease.scope).filter{input.before.pigId in it.input.targetPigIds&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        val saved=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,now);runCatching{onSaved(lease,saved)}
        BatchMembershipResult(saved.record.operationId,saved.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,pig:String,id:String)=withContext(Dispatchers.IO){check(lease);queue.cancelBatchMembership(lease.scope,pig,id,System.currentTimeMillis())}
}
internal fun batchMembershipMatches(input:ChangeBatchMembershipInput,facts:BatchMembershipContext)=
    PigIdentityBaseline.from(facts.pig)==input.before.copy(batch=input.target.id,breederState=batchMembershipProductionState(input.before))&&facts.current?.let{it.id==input.target.id&&it.lineId==input.target.line&&it.farmId==input.target.farm&&it.isDefaultBatch==input.target.default}==true
