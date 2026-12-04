package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.graphql.NativeCheckReEstrusPigMutation
import com.sentri.nativeapp.graphql.NativeSubmitReEstrusStatusMutation
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

internal fun reEstrusCheckReflected(input:CheckReEstrusInput,pig:ReEstrusPig):Boolean =
    pig.id==input.pigId&&pig.result?.status==input.status&&pregnancySameTime(input.checkAt,pig.result?.checkedAt)

/** RE_ESTRUS confirmation rewrites check_at: prove it with the confirmation's own event time. */
internal fun reEstrusSubmitReflected(input:SubmitReEstrusInput,task:ReEstrusTask,checks:List<CheckReEstrusInput>):Boolean = input.pigIds.all{id ->
    val row=task.pigs.singleOrNull{it.id==id};val check=checks.singleOrNull{it.pigId==id};val result=row?.result
    if(row==null||check==null||result==null||result.status!=check.status)false
    else if(check.status==ReEstrusStatus.RE_ESTRUS)result.isInReEstrus&&pregnancySameTime(input.submitAt,result.reEstrusAt)
    else pregnancySameTime(input.submitAt,result.submittedAt)&&reEstrusCheckReflected(check,row)
}
fun interface ReEstrusCommandGateway { suspend fun send(command:QueuedCommand):CommandOutcome }
class GraphqlReEstrusCommandGateway(private val executor:GraphqlExecutor):ReEstrusCommandGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val status=when(val input=command.input){
            is CheckReEstrusInput->executor.mutation(NativeCheckReEstrusPigMutation(input.graphql()),command.record.operationId).production.check_re_estrus_pig.status.rawValue
            is SubmitReEstrusInput->executor.mutation(NativeSubmitReEstrusStatusMutation(input.graphql()),command.record.operationId).production.submit_re_estrus_status.status.rawValue
            else->error("Unsupported reEstrus command")
        }
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}

/** Only these two operations are claimed. Uncertain writes are read back, never blindly replayed. */
class ReEstrusQuickSync(private val queue:SqliteCommandQueue,private val gateway:ReEstrusCommandGateway,
    private val read:suspend(ScopeLease,String)->ReEstrusTask?,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis) {
    private val mutex=Mutex()
    private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock {
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        fun relatedChecks(command:QueuedCommand):List<CheckReEstrusInput> = queue.list(lease.scope)
            .filter{it.record.id in command.record.dependsOn&&it.input is CheckReEstrusInput&&it.input.taskId==command.input.taskId}
            .groupBy{(it.input as CheckReEstrusInput).pigId}.values.map{rows->rows.maxWith(compareBy<QueuedCommand>{it.record.createdAtMillis}.thenBy{it.record.id}).input as CheckReEstrusInput}
        suspend fun reflected(command:QueuedCommand,task:ReEstrusTask):Boolean=when(val input=command.input){
            is CheckReEstrusInput->task.pigs.singleOrNull{it.id==input.pigId}?.let{reEstrusCheckReflected(input,it)}==true
            is SubmitReEstrusInput->reEstrusSubmitReflected(input,task,relatedChecks(command))
            else->false
        }
        fun receipt(command:QueuedCommand)=CommandOutcome.Success(JSONObject().put("operation",command.input.operationName)
            .put("operationId",command.record.operationId).put("taskId",command.input.taskId).put("readConfirmed",true).toString())
        queue.list(lease.scope).filter{it.input.operationName in operations&&it.record.status==CommandStatus.UNCERTAIN}.forEach { command ->
            try { val task=read(lease,requireNotNull(command.input.taskId));check(lease)
                if(task!=null&&reflected(command,task))queue.finish(command,receipt(command),now())
            }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep the original uncertain command. */}
        }
        val dispatcher=CommandDispatcher(queue,object:CommandTransport{
            override suspend fun send(command:QueuedCommand):CommandOutcome {
                // Failure before mutation is definitely not sent; failures after send stay uncertain.
                val task=try{read(lease,requireNotNull(command.input.taskId)).also{check(lease)}}
                    catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){return CommandOutcome.NotSent("READ_UNAVAILABLE")}
                    ?:return CommandOutcome.Rejected("TASK_MISSING",true)
                if(reflected(command,task))return receipt(command)
                if(task.status !in setOf("RUNNING","SCHEDULED")||command.input.targetPigIds.any{id->task.pigs.none{it.id==id&&!it.disabled}})
                    return CommandOutcome.Rejected("TASK_OR_PIG_CHANGED",true)
                if(command.input is SubmitReEstrusInput){
                    val checks=relatedChecks(command)
                    if(command.input.targetPigIds.any{id->checks.singleOrNull{it.pigId==id}?.let{c->task.pigs.singleOrNull{it.id==id}?.let{reEstrusCheckReflected(c,it)}}!=true})
                        return CommandOutcome.Rejected("CHECK_CHANGED",true)
                }
                if(context(lease)!=ctx)return CommandOutcome.NotSent("CONTEXT_CHANGED")
                val result=gateway.send(command)
                if(result !is CommandOutcome.Success)return result
                val after=read(lease,requireNotNull(command.input.taskId));check(lease)
                return if(after!=null&&reflected(command,after))receipt(command) else CommandOutcome.Uncertain
            }
        },{context(lease)},claim={c,t->queue.claimOperations(c,t,operations)},now=now)
        while(dispatcher.drainOne()){check(lease)}
    }}
    companion object { val operations=setOf("CheckReEstrusPig","SubmitReEstrusStatus") }
}
