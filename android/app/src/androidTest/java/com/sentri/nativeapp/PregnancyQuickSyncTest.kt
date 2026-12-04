package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.runBlocking
import org.junit.Test
import org.junit.Assert.*
import java.util.UUID

class PregnancyQuickSyncTest {
    private val lease=PigProfileFixture.lease
    private val at="2026-10-31T03:00:00Z"
    private fun task(result:PregnancyResult?=null)=PregnancyTask("task",lease.scope.farmId,"batch","RUNNING",listOf(PregnancyPig("pig","001",null,false,TaskPigLocation("U-C1","unit","U","C1"),result)))
    private fun check()=CheckPregnancyInput("task","pig",PregnancyStatus.PREGNANT,at,null,"U")
    private fun result()=PregnancyResult(PregnancyStatus.PREGNANT,at,null,null,null,null,null,null)
    private fun queue()=SqliteCommandQueue(InstrumentationRegistry.getInstrumentation().targetContext,"pregnancy-test-${UUID.randomUUID()}.db")
    @Test fun offlineCommandsRemainDurableThenCheckPrecedesConfirmation()= runBlocking {
        val q=queue();var online=false;var remote=task();val sent=mutableListOf<String>()
        try {
            val c=q.enqueue(lease.scope,"check",check(),emptySet(),1)
            val submitAt="2026-10-31T03:01:00Z"
            q.enqueue(lease.scope,"submit",SubmitPregnancyInput("task",listOf("pig"),submitAt,"U"),setOf(c.record.id),2)
            val sync=PregnancyQuickSync(q,PregnancyCommandGateway{command->
                sent+=command.input.operationName
                remote=remote.copy(pigs=remote.pigs.map{it.copy(result=if(command.input is CheckPregnancyInput)result() else result().copy(isPregnant=true,submittedAt=submitAt))})
                CommandOutcome.Success("accepted")
            },{_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,online)})
            sync.sync(lease);assertTrue(sent.isEmpty());assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.QUEUED})
            online=true;sync.sync(lease)
            assertEquals(listOf("CheckPregnancyPig","SubmitPregnancyStatus"),sent)
            assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.SYNCED})
            sync.sync(lease);assertEquals(2,sent.size)
        }finally{val name=q.databaseName;q.close();InstrumentationRegistry.getInstrumentation().targetContext.deleteDatabase(name)}
    }
    @Test fun lostResponseIsNotReplayedAndCanBeReadConfirmedLater()=runBlocking {
        val q=queue();var calls=0;var remote=task()
        try {
            q.enqueue(lease.scope,"check",check(),emptySet(),1)
            val sync=PregnancyQuickSync(q,PregnancyCommandGateway{calls++;throw java.io.IOException("lost response")},{_,_->remote},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
            sync.sync(lease);assertEquals(1,calls)
            remote=task(result());sync.sync(lease)
            assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
        }finally{val name=q.databaseName;q.close();InstrumentationRegistry.getInstrumentation().targetContext.deleteDatabase(name)}
    }
    @Test fun interruptedAttemptRecoversByReadingWithoutAnotherWrite()=runBlocking {
        val q=queue();var calls=0
        try {
            q.enqueue(lease.scope,"check",check(),emptySet(),1)
            q.claimOperations(QueueContext(lease.scope,lease.revision,true,true),2,PregnancyQuickSync.operations)
            val sync=PregnancyQuickSync(q,PregnancyCommandGateway{calls++;CommandOutcome.Uncertain},{_,_->task(result())},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);assertEquals(0,calls);assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status)
        }finally{val name=q.databaseName;q.close();InstrumentationRegistry.getInstrumentation().targetContext.deleteDatabase(name)}
    }
    @Test fun cancellingRejectedCheckAlsoCancelsItsQueuedConfirmation() {
        val q=queue()
        try {
            val c=q.enqueue(lease.scope,"check",check(),emptySet(),1)
            q.enqueue(lease.scope,"submit",SubmitPregnancyInput("task",listOf("pig"),at,"U"),setOf(c.record.id),2)
            val claimed=requireNotNull(q.claimOperations(QueueContext(lease.scope,lease.revision,true,true),3,PregnancyQuickSync.operations))
            q.finish(claimed,CommandOutcome.Rejected("REFUSED"),4)
            assertEquals(2,q.cancelPregnancyBranch(lease.scope,"check","task","pig",5))
            assertEquals(2,q.list(lease.scope).size)
            assertTrue(q.list(lease.scope).all{it.record.status==CommandStatus.CANCELLED})
        }finally{val name=q.databaseName;q.close();InstrumentationRegistry.getInstrumentation().targetContext.deleteDatabase(name)}
    }
    @Test fun cancellationNeverChangesAnotherPigsDependentOperation() {
        val q=queue()
        try {
            val c=q.enqueue(lease.scope,"check",check(),emptySet(),1)
            q.enqueue(lease.scope,"other-submit",SubmitPregnancyInput("task",listOf("other-pig"),at,"U"),setOf(c.record.id),2)
            val before=q.list(lease.scope)
            assertTrue(runCatching{q.cancelPregnancyBranch(lease.scope,"check","task","pig",3)}.isFailure)
            assertEquals(before,q.list(lease.scope))
        }finally{val name=q.databaseName;q.close();InstrumentationRegistry.getInstrumentation().targetContext.deleteDatabase(name)}
    }
    @Test fun cancellationRefusesACommandClaimedBeforeTheReviewIsConfirmed() {
        val q=queue()
        try {
            q.enqueue(lease.scope,"check",check(),emptySet(),1)
            q.claimOperations(QueueContext(lease.scope,lease.revision,true,true),2,PregnancyQuickSync.operations)
            assertTrue(runCatching{q.cancelPregnancyBranch(lease.scope,"check","task","pig",3)}.isFailure)
            assertEquals(CommandStatus.IN_FLIGHT,q.list(lease.scope).single().record.status)
        }finally{val name=q.databaseName;q.close();InstrumentationRegistry.getInstrumentation().targetContext.deleteDatabase(name)}
    }
}
