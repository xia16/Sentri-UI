package com.sentri.nativeapp.inspection

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.type.ProductionUpdatePigIdentityCommandStrawberryInput
import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

/** Number corrections never infer a breeding role, sex, stage or batch transition. */
data class PigIdentityNumbers(val tag:String?,val notch:String?,val extended:String?,val breeder:String?) {
    init{require(listOfNotNull(tag,notch,extended,breeder).all{it.isNotBlank()&&it==it.trim()&&it.length<=128&&it.none(Char::isISOControl)})}
    fun values()=listOf(tag,notch,extended,breeder)
    companion object {fun from(pig:PigProfile)=PigIdentityNumbers(pig.earTag?.takeIf{it.isNotBlank()},pig.earNotch?.takeIf{it.isNotBlank()},pig.extendedEarTag?.takeIf{it.isNotBlank()},pig.breederCode?.takeIf{it.isNotBlank()})}
}
data class PigIdentityBaseline(val pigId:String,val farmId:String,val numbers:PigIdentityNumbers,val role:String,val status:String?,val batch:String?,val location:String?,val unit:String?,val lifecycle:String,val breederState:String?) {
    companion object{fun from(pig:PigProfile)=PigIdentityBaseline(pig.id,pig.farmId,PigIdentityNumbers.from(pig),pig.role,pig.productionStatus,pig.currentBatchId,pig.locationCode,pig.location?.unitId,pig.lifecycle,pig.breederProductionStatus)}
}
data class PigIdentityContext(val pig:PigProfile,val cached:Boolean=false){val eligible get()=pig.lifecycle=="ACTIVE"}
data class EditPigIdentityInput(val before:PigIdentityBaseline,val next:PigIdentityNumbers,val occurredAt:String):CommandInput {
    override val operationName get()="EditPigIdentity"
    override val productionType get()="identity"
    override val taskId:String? get()=null
    override val targetPigIds get()=setOf(before.pigId)
    init{
        require(before.pigId.isNotBlank()&&before.farmId.isNotBlank()&&before.lifecycle=="ACTIVE")
        require(next!=before.numbers)
        // Legacy null means leave unchanged; there is no reliable clear-field contract.
        require(before.numbers.values().zip(next.values()).all{(old,new)->old==null||new!=null})
        TimestampAdapter.validate(occurredAt)
    }
    private fun changed(old:String?,new:String?):Optional<String?> = if(old==new)Optional.Absent else Optional.Present(requireNotNull(new))
    fun graphql()=ProductionUpdatePigIdentityCommandStrawberryInput(pig_id=before.pigId,
        ear_tag=changed(before.numbers.tag,next.tag),ear_notch=changed(before.numbers.notch,next.notch),
        ear_tag_ex=changed(before.numbers.extended,next.extended),breeder_code=changed(before.numbers.breeder,next.breeder))
}
data class PigIdentityResult(val operationId:String,val status:CommandStatus,val input:EditPigIdentityInput)
class PigIdentityReads(private val pigs:PigProfileReads){
    suspend fun context(lease:ScopeLease,id:String,networkOnly:Boolean=false):PigIdentityContext {
        val result=pigs.detail(lease,id);if(networkOnly)require(result.source==DataSource.NETWORK)
        return PigIdentityContext(requireNotNull(result.value),result.source==DataSource.CACHE)
    }
}
class PigIdentityActions(private val reads:PigIdentityReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}){
    private val mutex=Mutex()
    suspend fun record(lease:ScopeLease,pig:String):PigIdentityResult?=withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).lastOrNull{it.input is EditPigIdentityInput&&it.input.before.pigId==pig&&it.record.status!=CommandStatus.CANCELLED}
            ?.let{PigIdentityResult(it.record.operationId,it.record.status,it.input as EditPigIdentityInput)}
    }
    suspend fun completed(lease:ScopeLease,unit:String,pigs:Set<String>):List<PigIdentityResult> =withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).filter{it.input is EditPigIdentityInput&&it.record.status==CommandStatus.SYNCED&&it.input.before.unit==unit&&it.input.before.pigId in pigs}
            .map{PigIdentityResult(it.record.operationId,it.record.status,it.input as EditPigIdentityInput)}
    }
    suspend fun save(lease:ScopeLease,shown:PigIdentityContext,next:PigIdentityNumbers):PigIdentityResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.eligible&&shown.pig.farmId==lease.scope.farmId)
        require(record(lease,shown.pig.id)?.status.let{it==null||it==CommandStatus.SYNCED})
        val fresh=reads.context(lease,shown.pig.id);check(lease)
        require(fresh.eligible&&PigIdentityBaseline.from(fresh.pig)==PigIdentityBaseline.from(shown.pig))
        val now=System.currentTimeMillis();val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=EditPigIdentityInput(PigIdentityBaseline.from(fresh.pig),next,at)
        val deps=queue.list(lease.scope).filter{input.before.pigId in it.input.targetPigIds&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        val command=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,now);runCatching{onSaved(lease,command)}
        PigIdentityResult(command.record.operationId,command.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,pig:String,id:String)=withContext(Dispatchers.IO){check(lease);queue.cancelPigIdentity(lease.scope,pig,id,System.currentTimeMillis())}
}
data class PigIdentityCallbacks(val context:suspend(String)->PigIdentityContext,val save:suspend(PigIdentityContext,PigIdentityNumbers)->PigIdentityResult,
    val record:suspend(String)->PigIdentityResult?,val cancel:suspend(String,String)->Unit)
internal fun pigIdentityMatches(input:EditPigIdentityInput,facts:PigIdentityContext)=PigIdentityBaseline.from(facts.pig)==input.before.copy(numbers=input.next)
