package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeChangeInspectionBreederRoleMutation
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

data class BreederRoleReceipt(val operationId:String,val payload:String,val confirmed:Boolean=false){
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("payload",payload).put("confirmed",confirmed).toString()
    fun validates(input:ChangeBreederRoleInput,id:String)=operationId==id&&CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,payload)==input
    companion object{fun decode(text:String)=JSONObject(text).let{
        require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","payload","confirmed")&&it.get("format")==1&&it.get("accepted")==true)
        BreederRoleReceipt(it.get("operation") as? String?:error("Invalid operation"),it.get("payload") as? String?:error("Invalid payload"),it.get("confirmed") as? Boolean?:error("Invalid confirmation"))
    }}
}
fun interface BreederRoleGateway {suspend fun send(command:QueuedCommand):CommandOutcome}
class GraphqlBreederRoleGateway(private val executor:GraphqlExecutor):BreederRoleGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as ChangeBreederRoleInput
        val result=executor.mutation(NativeChangeInspectionBreederRoleMutation(input.graphql()),command.record.operationId).production.update_breeder_role
        return when(result.status.rawValue){"SUCCESS"->if(result.recordIds==listOf(input.before.pigId))CommandOutcome.Success("accepted")else CommandOutcome.Uncertain;"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }

}
class BreederRoleSync(private val queue:SqliteCommandQueue,private val gateway:BreederRoleGateway,
    private val read:suspend(ScopeLease,String)->BreederRoleContext,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,
    private val now:()->Long=System::currentTimeMillis){
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is ChangeBreederRoleInput&&it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as ChangeBreederRoleInput
            val accepted=command.receipt?.let{runCatching{BreederRoleReceipt.decode(it).also{v->require(v.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{val facts=read(lease,input.before.pigId);check(lease)
                if(breederRoleMatches(input,facts))queue.finish(command,CommandOutcome.Success(accepted.copy(confirmed=true).encode()),now())
            }catch(c:CancellationException){throw c}catch(_:Exception){/* Known acceptance only permits readback. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport{
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as ChangeBreederRoleInput
                val facts=try{read(lease,input.before.pigId).also{check(lease)}}catch(c:CancellationException){throw c}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(facts.pig.farmId!=lease.scope.farmId||!facts.eligible||PigIdentityBaseline.from(facts.pig)!=input.before||facts.pig.sex!=input.sex||facts.flags!=input.flags)return CommandOutcome.Rejected("SOW_OR_ASSESSMENT_CHANGED",true)
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val receipt=BreederRoleReceipt(command.record.operationId,CommandPayloadCodec.encode(input))
                queue.recordBreederRoleAcceptance(command,receipt.encode(),now())
                val after=read(lease,input.before.pigId);check(lease)
                return if(breederRoleMatches(input,after))CommandOutcome.Success(receipt.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object{val operations=setOf("ChangeInspectionBreederRole")}
}
