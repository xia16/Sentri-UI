package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

class PregnantRecordReads(private val profiles:PigProfileReads,private val batches:ProductionAuxiliaryReads) {
    suspend fun context(lease:ScopeLease,id:String,networkOnly:Boolean=false):PregnantRecordContext {
        val profile=profiles.detail(lease,id)
        if(networkOnly)require(profile.source==DataSource.NETWORK)
        val pig=requireNotNull(profile.value)
        val batch=pig.currentBatchId?.let{batch(lease,it,networkOnly).let(::requireNotNull)}
        return PregnantRecordContext(pig,batch)
    }
    suspend fun batch(lease:ScopeLease,id:String,networkOnly:Boolean=false):ProductionBatch? = batches.batch(lease,id)
        .also{if(networkOnly)require(it.source==DataSource.NETWORK)}.value
    suspend fun batches(lease:ScopeLease,offset:Int):BatchPage=batches.batches(lease,BatchRequest.active().copy(offset=offset)).value
}
class PregnantRecordActions(private val reads:PregnantRecordReads,private val queue:SqliteCommandQueue,
    private val check:(ScopeLease)->Unit,private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}) {
    private val mutex=Mutex()
    suspend fun load(lease:ScopeLease,pigId:String,id:String?=null):PregnantRecordResult?=withContext(Dispatchers.IO){
        check(lease)
        queue.list(lease.scope).lastOrNull{it.input is RecordPregnantInput&&it.input.pigId==pigId&&
            if(id==null)it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED) else it.record.operationId==id}
            ?.let{PregnantRecordResult(it.record.operationId,it.record.status,it.input as RecordPregnantInput)}
    }
    suspend fun save(lease:ScopeLease,shown:PregnantRecordContext,draft:PregnantRecordDraft):PregnantRecordResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease)
        require(shown.eligible&&shown.pig.farmId==lease.scope.farmId)
        val rows=queue.list(lease.scope)
        require(rows.none{it.input is RecordPregnantInput&&it.input.pigId==shown.pig.id&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)})
        val now=System.currentTimeMillis()
        val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=RecordPregnantInput(shown.pig.id,draft.matingAt,draft.matingDay,draft.dateOnly,at,shown.pig.currentBatchId,draft.batchId,
            shown.pig.role,requireNotNull(heatProductionStatus(shown.pig)),shown.pig.lastMatingAt,shown.pig.locationCode,shown.pig.location?.unitId)
        require(pregnantRecordPreconditions(input,shown))
        require(pregnantRecordPreconditions(input,reads.context(lease,input.pigId)))
        input.targetBatchId?.let{id->require(reads.batch(lease,id)?.let{it.farmId==lease.scope.farmId&&pregnantJoinCandidate(it)}==true)}
        check(lease)
        val dependencies=rows.filter{input.pigId in it.input.targetPigIds&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        val saved=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,dependencies,now)
        runCatching{onSaved(lease,saved)}
        PregnantRecordResult(saved.record.operationId,saved.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,pigId:String,id:String)=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);queue.cancelPregnantRecord(lease.scope,id,pigId,System.currentTimeMillis())
    }}
}
data class PregnantRecordCallbacks(val context:suspend(String)->PregnantRecordContext,val batches:suspend(Int)->BatchPage,
    val save:suspend(PregnantRecordContext,PregnantRecordDraft)->PregnantRecordResult,
    val load:suspend(String,String?)->PregnantRecordResult?,val cancel:suspend(String,String)->Unit)
