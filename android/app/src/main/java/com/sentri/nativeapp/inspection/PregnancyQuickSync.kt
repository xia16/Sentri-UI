package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.graphql.NativeCheckPregnancyPigMutation
import com.sentri.nativeapp.graphql.NativeSubmitPregnancyStatusMutation
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

internal fun pregnancySameTime(a:String?,b:String?):Boolean = a!=null&&b!=null&&runCatching{TimestampInstant.seconds(a).compareTo(TimestampInstant.seconds(b))==0}.getOrDefault(false)
/** A matching result alone cannot prove a timed-out operation: the original client timestamp must match. */
internal fun pregnancyCheckReflected(input:CheckPregnancyInput,pig:PregnancyPig):Boolean {
    val result=pig.result?:return false
    if(pig.id!=input.pigId||!pregnancySameTime(input.checkAt,result.checkedAt)||input.status!=result.status)return false
    return input.status!=PregnancyStatus.NOT_SURE || input.reCheckDays?.let { days ->
        result.reCheckAt?.let{(TimestampInstant.seconds(it)-TimestampInstant.seconds(requireNotNull(input.checkAt))).compareTo(java.math.BigDecimal(days.toLong()*86400L))==0}
    }==true
}
internal fun pregnancySubmitReflected(input:SubmitPregnancyInput,task:PregnancyTask,checks:List<CheckPregnancyInput>):Boolean = input.pigIds.all { id ->
    val pig=task.pigs.singleOrNull{it.id==id}
    val check=checks.singleOrNull{it.pigId==id}
    pig!=null&&check!=null&&pregnancySameTime(input.submitAt,pig.result?.submittedAt)&&pregnancyCheckReflected(check,pig)&&
        when(check.status){PregnancyStatus.PREGNANT->pig.result?.isPregnant==true&&!pig.disabled;PregnancyStatus.NOT_PREGNANT->pig.result?.isPregnant==false;else->false}
}
fun interface PregnancyCommandGateway { suspend fun send(command:QueuedCommand):CommandOutcome }
class GraphqlPregnancyCommandGateway(private val executor:GraphqlExecutor):PregnancyCommandGateway {
    override suspend fun send(command:QueuedCommand):CommandOutcome {
        val status=when(val input=command.input){
            is CheckPregnancyInput->executor.mutation(NativeCheckPregnancyPigMutation(input.graphql()),command.record.operationId).production.check_pregnancy_pig.status.rawValue
            is SubmitPregnancyInput->executor.mutation(NativeSubmitPregnancyStatusMutation(input.graphql()),command.record.operationId).production.submit_pregnancy_status.status.rawValue
            else->error("Unsupported pregnancy command")
        }
        return when(status){"SUCCESS"->CommandOutcome.Success("accepted");"FAILURE"->CommandOutcome.Rejected("BACKEND_REFUSED");else->CommandOutcome.Uncertain}
    }
}

/** Only these two operations are claimed. Uncertain writes are read back, never blindly replayed. */
class PregnancyQuickSync(private val queue:SqliteCommandQueue,private val gateway:PregnancyCommandGateway,
    private val read:suspend(ScopeLease,String)->PregnancyTask?,private val check:(ScopeLease)->Unit,
    private val context:(ScopeLease)->QueueContext?,private val now:()->Long=System::currentTimeMillis) {
    private val mutex=Mutex()
    private val recovered=mutableSetOf<ScopeLease>()
    suspend fun sync(lease:ScopeLease)=withContext(Dispatchers.IO){mutex.withLock {
        val ctx=context(lease)?:return@withLock
        if(recovered.add(lease))queue.recoverInterruptedOperations(lease.scope,now(),operations)
        if(!ctx.authenticated||!ctx.goodNetwork)return@withLock
        fun relatedChecks(command:QueuedCommand):List<CheckPregnancyInput> = queue.list(lease.scope)
            .filter{it.record.id in command.record.dependsOn&&it.input is CheckPregnancyInput&&it.input.taskId==command.input.taskId}
            .groupBy{(it.input as CheckPregnancyInput).pigId}.values.map{rows->rows.maxWith(compareBy<QueuedCommand>{it.record.createdAtMillis}.thenBy{it.record.id}).input as CheckPregnancyInput}
        suspend fun reflected(command:QueuedCommand,task:PregnancyTask):Boolean=when(val input=command.input){
            is CheckPregnancyInput->task.pigs.singleOrNull{it.id==input.pigId}?.let{pregnancyCheckReflected(input,it)}==true
            is SubmitPregnancyInput->pregnancySubmitReflected(input,task,relatedChecks(command))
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
                if(command.input is SubmitPregnancyInput){
                    val checks=relatedChecks(command)
                    if(command.input.targetPigIds.any{id->checks.singleOrNull{it.pigId==id}?.let{c->task.pigs.singleOrNull{it.id==id}?.let{pregnancyCheckReflected(c,it)}}!=true})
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
    companion object { val operations=setOf("CheckPregnancyPig","SubmitPregnancyStatus") }
}
