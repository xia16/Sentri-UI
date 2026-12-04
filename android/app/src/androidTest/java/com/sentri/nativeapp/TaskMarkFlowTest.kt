package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID

class TaskMarkFlowTest {
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val lease=PigProfileFixture.lease
    private val pig=PigProfileFixture.pig
    private fun facts(mark:String?=null)=TaskMarkContext(TaskCatalogFixture.metadata.copy(pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id,mark=mark))),pig)
    private fun input(mark:String?="Check again",before:String?=null)=RecordTaskMarkInput(facts().task.id,pig.id,"batch",facts().task.kind,before,mark,"2026-11-02T01:00:00Z",pig.locationCode,pig.location?.unitId)
    @Test fun addUsesCurrentTaskAndDeleteRequiresConfirmation(){
        var current=facts();var saved:TaskMarkResult?=null
        val cb=TaskMarkCallbacks({_,_->current},{_,text->val previous=current.member?.mark;current=facts(text);TaskMarkResult("op",CommandStatus.SYNCED,input(text,previous)).also{saved=it}},{_,_->saved},{_,_,_->})
        compose.setContent{SentriAppTheme{ProductionTaskMark(pig,current.task,cb)}}
        compose.onNodeWithTag("task-mark-open").performClick()
        compose.onNodeWithTag("task-mark-save").assertIsNotEnabled()
        compose.onNodeWithTag("task-mark-text").performTextInput("Check again")
        compose.onNodeWithTag("task-mark-save").performScrollTo().performClick()
        compose.waitForIdle();assertEquals("Check again",saved!!.input.mark)
        compose.onNodeWithTag("task-mark-delete").performScrollTo().performClick()
        compose.onNodeWithText(ctx.getString(R.string.tm_delete_confirm)).assertExists()
        compose.onNodeWithTag("task-mark-confirm").performClick()
        compose.waitForIdle();assertNull(current.member!!.mark);assertNull(saved!!.input.mark)
    }
    @Test fun queueRoundTripKeepsNullDeletionAndOriginalTaskBaseline(){
        val name="task-mark-${UUID.randomUUID()}"
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(null,"Old mark"),emptySet(),1)}
            SqliteCommandQueue(ctx,name).use{q->val restored=q.list(lease.scope).single().input as RecordTaskMarkInput
                assertNull(restored.mark);assertEquals("Old mark",restored.before);assertEquals(input(null,"Old mark"),restored)
            }
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun acceptanceRecoversAfterReopenWithoutRepeatingMutation()=runBlocking{
        val name="task-mark-accepted-${UUID.randomUUID()}";var sent=false;var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            TaskMarkSync(q,TaskMarkGateway{calls++;sent=true;CommandOutcome.Success("ok")},{_,_,_->if(sent)throw com.sentri.nativeapp.network.ApiFailure.Network()else facts()},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status);assertNotNull(q.list(lease.scope).single().receipt)
        }
            SqliteCommandQueue(ctx,name).use{q->TaskMarkSync(q,TaskMarkGateway{error("No replay")},{_,_,_->facts("Check again")},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
                assertEquals(CommandStatus.SYNCED,q.list(lease.scope).single().record.status);assertEquals(1,calls)
            }
        }finally{ctx.deleteDatabase(name)}
    }
    @Test fun lostReplyCannotUseMatchingTextAsProof()=runBlocking{
        val name="task-mark-lost-${UUID.randomUUID()}";var current=facts();var calls=0
        try{SqliteCommandQueue(ctx,name).use{q->q.enqueue(lease.scope,"op",input(),emptySet(),1)
            val sync=TaskMarkSync(q,TaskMarkGateway{calls++;current=facts("Check again");throw com.sentri.nativeapp.network.ApiFailure.Network()},{_,_,_->current},{},{QueueContext(lease.scope,lease.revision,true,true)})
            sync.sync(lease);sync.sync(lease);assertEquals(1,calls);assertEquals(CommandStatus.UNCERTAIN,q.list(lease.scope).single().record.status)
        }}finally{ctx.deleteDatabase(name)}
    }
    @Test fun changedMarkRefusesOverwriteAndDependentWorkBlocksCancellation()=runBlocking{
        val name="task-mark-conflict-${UUID.randomUUID()}"
        try{SqliteCommandQueue(ctx,name).use{q->val parent=q.enqueue(lease.scope,"op",input(),emptySet(),1)
            TaskMarkSync(q,TaskMarkGateway{error("No send")},{_,_,_->facts("Someone else")},{},{QueueContext(lease.scope,lease.revision,true,true)}).sync(lease)
            assertEquals(CommandStatus.CONFLICTED,q.list(lease.scope).single().record.status)
            val child=q.enqueue(lease.scope,"child",CheckEstrusInput("estrus",pig.id,EstrusStatus.IN_ESTRUS,null),setOf(parent.record.id),2)
            assertTrue(runCatching{q.cancelTaskMark(lease.scope,"op",facts().task.id,pig.id,3)}.isFailure)
            q.cancel(lease.scope,child.record.id,4);assertEquals(1,q.cancelTaskMark(lease.scope,"op",facts().task.id,pig.id,5))
            assertFalse(facts().copy(task=facts().task.copy(status=ProductionTaskStatus.COMPLETED)).eligible)
        }}finally{ctx.deleteDatabase(name)}
    }
}
