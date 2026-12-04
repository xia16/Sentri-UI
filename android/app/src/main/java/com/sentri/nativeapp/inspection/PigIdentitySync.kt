package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeUpdatePigIdentityMutation
import com.sentri.nativeapp.graphql.NativePigIdentityConflictsQuery
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

data class PigIdentityReceipt(val operationId:String,val payload:String,val confirmed:Boolean=false){
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("payload",payload).put("confirmed",confirmed).toString()
    fun validates(input:EditPigIdentityInput,id:String)=operationId==id&&CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,payload)==input
    companion object{fun decode(text:String)=JSONObject(text).let{
        require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","payload","confirmed")&&it.get("format")==1&&it.get("accepted")==true)
        PigIdentityReceipt(it.get("operation") as? String?:error("Invalid operation"),it.get("payload") as? String?:error("Invalid payload"),it.get("confirmed") as? Boolean?:error("Invalid confirmation"))
    }}
}
fun interface PigIdentityGateway {suspend fun send(command:QueuedCommand):CommandOutcome}
class GraphqlPigIdentityGateway(private val executor:GraphqlExecutor):PigIdentityGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as EditPigIdentityInput
        val result=executor.mutation(NativeUpdatePigIdentityMutation(input.graphql()),command.record.operationId).production.update_pig_identity
        return when(result.status.rawValue){"SUCCESS"->if(result.recordId==input.before.pigId)CommandOutcome.Success("accepted")else CommandOutcome.Uncertain;"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
    suspend fun available(lease:ScopeLease,input:EditPigIdentityInput):Boolean {
        require(input.before.farmId==lease.scope.farmId)
        val codes=input.before.numbers.values().take(3).zip(input.next.values().take(3)).mapNotNull{(old,new)->new?.takeIf{it!=old}}.distinct()
        val breederCodes=if(input.next.breeder!=input.before.numbers.breeder)listOfNotNull(input.next.breeder)else emptyList()
        val rows=executor.query(NativePigIdentityConflictsQuery(lease.scope.farmId,input.before.pigId,codes,breederCodes)).pigs
        require(rows.all{it.farm_id==lease.scope.farmId&&it.id!=input.before.pigId})
        return rows.isEmpty()
    }
}
class PigIdentitySync(private val queue:SqliteCommandQueue,private val gateway:PigIdentityGateway,
    private val read:suspend(ScopeLease,String)->PigIdentityContext,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val available:suspend(ScopeLease,EditPigIdentityInput)->Boolean,
    private val now:()->Long=System::currentTimeMillis){
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is EditPigIdentityInput&&it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as EditPigIdentityInput
            val accepted=command.receipt?.let{runCatching{PigIdentityReceipt.decode(it).also{v->require(v.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{val facts=read(lease,input.before.pigId);check(lease)
                if(pigIdentityMatches(input,facts))queue.finish(command,CommandOutcome.Success(accepted.copy(confirmed=true).encode()),now())
            }catch(c:CancellationException){throw c}catch(_:Exception){/* Known acceptance only permits readback. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport{
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as EditPigIdentityInput
                val facts=try{read(lease,input.before.pigId).also{check(lease)}}catch(c:CancellationException){throw c}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(facts.pig.farmId!=lease.scope.farmId||!facts.eligible||PigIdentityBaseline.from(facts.pig)!=input.before)return CommandOutcome.Rejected("SOW_OR_ASSESSMENT_CHANGED",true)
                val free=try{available(lease,input).also{check(lease)}}catch(c:CancellationException){throw c}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(!free)return CommandOutcome.Rejected("IDENTITY_ALREADY_USED",true)
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val receipt=PigIdentityReceipt(command.record.operationId,CommandPayloadCodec.encode(input))
                queue.recordPigIdentityAcceptance(command,receipt.encode(),now())
                val after=read(lease,input.before.pigId);check(lease)
                return if(pigIdentityMatches(input,after))CommandOutcome.Success(receipt.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object{val operations=setOf("EditPigIdentity")}
}
