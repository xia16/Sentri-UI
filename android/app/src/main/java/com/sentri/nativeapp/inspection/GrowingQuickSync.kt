package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativeCheckNurseryPigStatusMutation
import com.sentri.nativeapp.graphql.NativeCheckFatteningPigStatusMutation
import com.sentri.nativeapp.production.GrowingStage
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

data class GrowingQuickReceipt(val operationId:String,val payload:String,val confirmed:Boolean=false) {
    fun encode()=JSONObject().put("format",1).put("accepted",true).put("operation",operationId).put("payload",payload).put("confirmed",confirmed).toString()
    fun validates(input:RecordGrowingCheckInput,id:String)=operationId==id && CommandPayloadCodec.decode(CommandPayloadCodec.VERSION,payload)==input
    companion object { fun decode(text:String)=JSONObject(text).let{
        require(it.keys().asSequence().toSet()==setOf("format","accepted","operation","payload","confirmed") && it.get("format")==1 && it.get("accepted")==true)
        GrowingQuickReceipt(it.get("operation") as? String?:error("Invalid operation"),it.get("payload") as? String?:error("Invalid payload"),it.get("confirmed") as? Boolean?:error("Invalid confirmation"))
    } }
}
fun interface GrowingQuickGateway { suspend fun send(command:QueuedCommand):CommandOutcome }
class GraphqlGrowingQuickGateway(private val executor:GraphqlExecutor):GrowingQuickGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val input=command.input as RecordGrowingCheckInput
        val request=input.command()
        val status=if(input.baseline.stage==GrowingStage.NURSERY)executor.mutation(NativeCheckNurseryPigStatusMutation(request.nurseryGraphql()),command.record.operationId).production.check_nursery_pig_status.status.rawValue
            else executor.mutation(NativeCheckFatteningPigStatusMutation(request.fatteningGraphql()),command.record.operationId).production.check_fattening_pig_status.status.rawValue
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}
class GrowingQuickSync(private val queue:SqliteCommandQueue,private val gateway:GrowingQuickGateway,
    private val read:suspend(ScopeLease,String,String)->GrowingQuickContext,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis) {
    private val mutex=Mutex();private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock{
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        queue.list(lease.scope).filter{it.input is RecordGrowingCheckInput && it.record.status==CommandStatus.UNCERTAIN}.forEach{command->
            val input=command.input as RecordGrowingCheckInput
            val accepted=command.receipt?.let{runCatching{GrowingQuickReceipt.decode(it).also{v->require(v.validates(input,command.record.operationId))}}.getOrNull()}?:return@forEach
            try{val facts=read(lease,input.taskId,input.subjectPigId);check(lease)
                if(facts.pig.farmId==lease.scope.farmId&&growingReadback(input,facts))queue.finish(command,CommandOutcome.Success(accepted.copy(confirmed=true).encode()),now())
            }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Preserve known acceptance. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport {
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                val input=command.input as RecordGrowingCheckInput
                val facts=try{read(lease,input.taskId,input.subjectPigId).also{check(lease)}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                if(facts.pig.farmId!=lease.scope.farmId||!facts.eligible||facts.location!=input.location||facts.pig.location?.unitId!=input.unit||
                    growingComparable(facts.baseline())!=growingComparable(input.baseline))return CommandOutcome.Rejected("PEN_OR_MEMBERS_CHANGED",true)
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val sent=gateway.send(command)
                if(sent !is CommandOutcome.Success)return sent
                val receipt=GrowingQuickReceipt(command.record.operationId,CommandPayloadCodec.encode(input))
                queue.recordGrowingAcceptance(command,receipt.encode(),now())
                val after=read(lease,input.taskId,input.subjectPigId);check(lease)
                return if(after.pig.farmId==lease.scope.farmId&&growingReadback(input,after))CommandOutcome.Success(receipt.copy(confirmed=true).encode())else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne())check(lease)
    }}
    companion object {val operations=setOf("RecordGrowingCheck")}
}
