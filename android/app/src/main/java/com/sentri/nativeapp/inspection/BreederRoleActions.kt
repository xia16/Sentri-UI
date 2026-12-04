package com.sentri.nativeapp.inspection

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.type.*
import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.UUID

internal fun breederAction(role:String):BreederRoleAction?=when(role){
    "PIGLET","FATTENING"->BreederRoleAction.MARK_AS_BREEDER
    "BREEDER_GILT","BREEDER_BOAR"->BreederRoleAction.CANCEL_TO_FATTENING
    else->null
}
data class BreederTaskFlag(val id:String,val kind:ProductionTaskKind,val batch:String,val disabled:Boolean,val breeder:Boolean){
    init{require(id.isNotBlank()&&batch.isNotBlank()&&kind in setOf(ProductionTaskKind.NURSERY,ProductionTaskKind.FATTENING))}
}
data class BreederRoleContext(val pig:PigProfile,val flags:List<BreederTaskFlag>,val cached:Boolean=false,val identityPending:EditPigIdentityInput?=null){
    init{require(flags.map{it.id}.distinct().size==flags.size)
        identityPending?.let{require(PigIdentityBaseline.from(pig) in setOf(it.before,it.before.copy(numbers=it.next)))}}
    val effectivePig get()=identityPending?.let{pig.copy(earTag=it.next.tag,earNotch=it.next.notch,extendedEarTag=it.next.extended,breederCode=it.next.breeder)}?:pig
    val eligible get()=pig.lifecycle=="ACTIVE"&&breederAction(pig.role)!=null
}
data class ChangeBreederRoleInput(val before:PigIdentityBaseline,val sex:String?,val action:BreederRoleAction,val newSex:PigletSex?,val flags:List<BreederTaskFlag>,val occurredAt:String):CommandInput {
    override val operationName get()="ChangeInspectionBreederRole"
    override val productionType get()="breeder"
    override val taskId:String? get()=null
    override val targetPigIds get()=setOf(before.pigId)
    override val groupKeys get()=setOf("pig:${before.pigId}")+flags.map{"task:${it.id}"}
    init{
        require(before.pigId.isNotBlank()&&before.farmId.isNotBlank()&&before.lifecycle=="ACTIVE"&&breederAction(before.role)==action)
        require(sex==null||sex in setOf("FEMALE","MALE"))
        require(newSex==null||action==BreederRoleAction.MARK_AS_BREEDER&&sex==null)
        if(action==BreederRoleAction.MARK_AS_BREEDER){require(!before.numbers.tag.isNullOrBlank()||!before.numbers.notch.isNullOrBlank());require(sex!=null||newSex!=null)}
        require(flags.map{it.id}.distinct().size==flags.size)
        TimestampAdapter.validate(occurredAt)
    }
    val expectedSex get()=sex?:newSex?.name
    val expectedRole get()=if(action==BreederRoleAction.CANCEL_TO_FATTENING)"FATTENING"else if(expectedSex=="FEMALE")"BREEDER_GILT"else "BREEDER_BOAR"
    fun graphql()=ProductionUpdateBreederRoleCommandStrawberryInput(action=ProductionBreederRoleAction.valueOf(action.name),marked_at=Optional.Present(occurredAt),
        breeder_pigs=listOf(ProductionBreederPigStrawberryInput(pig_id=before.pigId,sex=if(newSex==null)Optional.Absent else Optional.Present(ProductionPigSex.valueOf(newSex.name)))))
}
data class BreederRoleResult(val operationId:String,val status:CommandStatus,val input:ChangeBreederRoleInput)
class BreederRoleReads(private val pigs:PigProfileReads,private val catalog:TaskCatalogReads,private val nursery:ProductionTaskReads<GrowingTask>,private val fattening:ProductionTaskReads<GrowingTask>,private val queue:SqliteCommandQueue){
    suspend fun context(lease:ScopeLease,pigId:String,networkOnly:Boolean=false):BreederRoleContext=withContext(Dispatchers.IO){
        val pig=pigs.detail(lease,pigId);if(networkOnly)require(pig.source==DataSource.NETWORK)
        val value=requireNotNull(pig.value);var cached=pig.source==DataSource.CACHE;val flags=mutableListOf<BreederTaskFlag>();var offset=0;var total:Int?=null
        do{
            val request=TaskCatalogRequest(kinds=setOf(ProductionTaskKind.NURSERY,ProductionTaskKind.FATTENING),statuses=setOf(ProductionTaskStatus.PLANNED,ProductionTaskStatus.SCHEDULED,ProductionTaskStatus.RUNNING),pigIds=setOf(pigId),limit=200,offset=offset)
            val page=catalog.page(lease,request);if(networkOnly)require(page.source==DataSource.NETWORK);cached=cached||page.source==DataSource.CACHE
            require(page.value.total<=10_000&&(total==null||total==page.value.total));total=page.value.total
            require(page.value.tasks.isNotEmpty()||offset==total)
            page.value.tasks.forEach{meta->
                val task=(if(meta.kind==ProductionTaskKind.NURSERY)nursery else fattening).task(lease,meta.id)
                if(networkOnly)require(task.source==DataSource.NETWORK);cached=cached||task.source==DataSource.CACHE
                val detail=requireNotNull(task.value);require(detail.batchId==meta.batch.id&&detail.status==meta.status.name)
                val member=detail.pigs.single{it.id==pigId};val ref=meta.pigs.single{it.id==pigId};require(member.disabled==ref.disabled)
                flags+=BreederTaskFlag(meta.id,meta.kind,meta.batch.id,member.disabled,requireNotNull(member.result).breeder)
            }
            offset+=page.value.tasks.size;require(offset<=requireNotNull(total))
        }while(offset<requireNotNull(total))
        val identity=if(networkOnly)null else queue.list(lease.scope).lastOrNull{it.input is EditPigIdentityInput&&it.input.before.pigId==pigId&&it.record.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN)}?.input as? EditPigIdentityInput
        BreederRoleContext(value,flags.sortedBy{it.id},cached,identity)
    }
}
class BreederRoleActions(private val reads:BreederRoleReads,private val queue:SqliteCommandQueue,private val check:(ScopeLease)->Unit,private val onSaved:(ScopeLease,QueuedCommand)->Unit={_,_->}){
    private val mutex=Mutex()
    suspend fun record(lease:ScopeLease,pig:String):BreederRoleResult?=withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).lastOrNull{it.input is ChangeBreederRoleInput&&it.input.before.pigId==pig&&it.record.status!=CommandStatus.CANCELLED}?.let{BreederRoleResult(it.record.operationId,it.record.status,it.input as ChangeBreederRoleInput)}
    }
    suspend fun completed(lease:ScopeLease,unit:String,pigs:Set<String>):List<BreederRoleResult> =withContext(Dispatchers.IO){check(lease)
        queue.list(lease.scope).filter{it.input is ChangeBreederRoleInput&&it.record.status==CommandStatus.SYNCED&&it.input.before.unit==unit&&it.input.before.pigId in pigs}
            .map{BreederRoleResult(it.record.operationId,it.record.status,it.input as ChangeBreederRoleInput)}
    }
    suspend fun save(lease:ScopeLease,shown:BreederRoleContext,newSex:PigletSex?):BreederRoleResult=withContext(Dispatchers.IO){mutex.withLock{
        check(lease);require(shown.pig.farmId==lease.scope.farmId&&shown.eligible)
        require(record(lease,shown.pig.id)?.status.let{it==null||it==CommandStatus.SYNCED})
        val fresh=reads.context(lease,shown.pig.id);check(lease)
        require(fresh.eligible&&PigIdentityBaseline.from(fresh.effectivePig)==PigIdentityBaseline.from(shown.effectivePig)&&fresh.pig.sex==shown.pig.sex&&fresh.flags==shown.flags)
        val now=System.currentTimeMillis();val at=java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",java.util.Locale.US).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(java.util.Date(now))
        val input=ChangeBreederRoleInput(PigIdentityBaseline.from(fresh.effectivePig),fresh.pig.sex,requireNotNull(breederAction(fresh.pig.role)),newSex,fresh.flags,at)
        val deps=queue.list(lease.scope).filter{input.before.pigId in it.input.targetPigIds&&it.record.status !in setOf(CommandStatus.SYNCED,CommandStatus.CANCELLED)}.map{it.record.id}.toSet()
        val command=queue.enqueue(lease.scope,UUID.randomUUID().toString(),input,deps,now);runCatching{onSaved(lease,command)}
        BreederRoleResult(command.record.operationId,command.record.status,input)
    }}
    suspend fun cancel(lease:ScopeLease,pig:String,id:String)=withContext(Dispatchers.IO){check(lease);queue.cancelBreederRole(lease.scope,pig,id,System.currentTimeMillis())}
}
data class BreederRoleCallbacks(val context:suspend(String)->BreederRoleContext,val save:suspend(BreederRoleContext,PigletSex?)->BreederRoleResult,
    val record:suspend(String)->BreederRoleResult?,val cancel:suspend(String,String)->Unit)
internal fun breederRoleMatches(input:ChangeBreederRoleInput,facts:BreederRoleContext)=PigIdentityBaseline.from(facts.pig)==input.before.copy(role=input.expectedRole)&&facts.pig.sex==input.expectedSex&&
    facts.flags==input.flags.map{it.copy(breeder=input.action==BreederRoleAction.MARK_AS_BREEDER)}
