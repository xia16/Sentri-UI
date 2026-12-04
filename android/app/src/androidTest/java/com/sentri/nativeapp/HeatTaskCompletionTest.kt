package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.auth.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test
import java.math.BigDecimal
import java.util.UUID

class HeatTaskCompletionTest {
    private val lease = PigProfileFixture.lease
    private val time = "2026-11-05T00:00:00Z"
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private fun db(block: suspend (SqliteCommandQueue) -> Unit) = runBlocking {
        val name = "heat-end-${UUID.randomUUID()}"
        try { SqliteCommandQueue(context, name).use { block(it) } } finally { context.deleteDatabase(name) }
    }
    private fun meta() = TaskMetadata("task", lease.scope.farmId, ProductionTaskKind.ESTRUS, ProductionTaskStatus.RUNNING,
        null, null, null, null, null, null, TaskBatch("batch", "0005", null, null, emptyList()), null,
        listOf(TaskPigReference("p1", false, "1", null, null, null), TaskPigReference("p2", false, "2", null, null, null)), emptyList(), emptyList(), emptyList())
    private fun task() = EstrusTask("task", lease.scope.farmId, "batch", "RUNNING", listOf(
        EstrusPig("p1", "1", null, false, null, null), EstrusPig("p2", "2", null, false, EstrusStatus.IN_ESTRUS, time, true, time)))
    private fun service(q: SqliteCommandQueue, readMeta: () -> TaskMetadata, readTask: () -> EstrusTask,
        gateway: HeatEndGateway, online: () -> Boolean = { true }) = HeatTaskCompletion(
        { _, _ -> CachedResult(readMeta(), DataSource.NETWORK, 1) }, { _, _ -> CachedResult(readTask(), DataSource.NETWORK, 1) }, q, gateway, {},
        { QueueContext(lease.scope, lease.revision, true, online()) }, now = { 1793836800000L })

    @Test fun pendingPigRecordsBlockEndingAndANewRecordInvalidatesAnApprovedReview() = db { q ->
        var sends = 0
        val end = service(q, ::meta, ::task, HeatEndGateway { _, _ -> sends++; CommandOutcome.Success("accepted") })
        val note = q.enqueue(lease.scope, "measurement", RecordPigWeightsInput(listOf(PigWeightItem("p1", BigDecimal("40"))), null, time), emptySet(), 1)
        val blocked = end.review(lease, "task")
        assertEquals(1, blocked.pending); assertFalse(blocked.ready)
        assertThrows(IllegalArgumentException::class.java) { runBlocking { end.finish(lease, blocked) } }
        val claimed = q.claimSpecificOperation(QueueContext(lease.scope, lease.revision, true, true), 2, note.input.operationName, note.record.operationId)!!
        q.finish(claimed, CommandOutcome.Success(PigMeasurementReceipt("RecordPigWeights", listOf("p1")).encode()), 3)
        val ready = end.review(lease, "task"); assertTrue(ready.ready)
        q.enqueue(lease.scope, "late", CheckEstrusInput("task", "p1", EstrusStatus.SIGNS_OF_ESTRUS, time), emptySet(), 4)
        assertThrows(IllegalArgumentException::class.java) { runBlocking { end.finish(lease, ready) } }
        assertEquals(0, sends)
    }
    @Test fun confirmedEndingPersistsTheExactRemovedSetAndLostResponseIsReadBackNeverResent() = db { q ->
        var m = meta(); var t = task(); var sends = 0
        val gateway = HeatEndGateway { input, _ ->
            sends++
            assertEquals(setOf("p1", "p2"), input.memberPigIds)
            assertEquals(setOf("p1"), input.unconfirmedPigIds)
            m = m.copy(status = ProductionTaskStatus.COMPLETED, endedAt = input.endedAt)
            t = t.copy(status = "COMPLETED")
            throw java.io.IOException("lost response")
        }
        val end = service(q, { m }, { t }, gateway)
        val review = end.review(lease, "task")
        val uncertain = end.finish(lease, review)
        assertEquals(CommandStatus.UNCERTAIN, uncertain.status)
        val input = q.list(lease.scope).single().input
        assertEquals(input, CommandPayloadCodec.decode(CommandPayloadCodec.VERSION, CommandPayloadCodec.encode(input)))
        val reopened = service(q, { m }, { t }, gateway).review(lease, "task")
        assertEquals(CommandStatus.SYNCED, reopened.previous?.status)
        assertEquals(1, reopened.previous?.removedCount)
        assertEquals(1, sends)
    }
    @Test fun offlineReviewAndQueuedOldEndingsNeverSendOnReconnect() = db { q ->
        var online = false; var sends = 0
        val gateway = HeatEndGateway { _, _ -> sends++; CommandOutcome.Uncertain }
        val end = service(q, ::meta, ::task, gateway, { online })
        assertThrows(IllegalArgumentException::class.java) { runBlocking { end.review(lease, "task") } }
        q.enqueue(lease.scope, "old-ending", CompleteTaskInput("task", "batch", ProductionTaskKind.ESTRUS, time,
            setOf("p1", "p2"), setOf("p1")), emptySet(), 1)
        online = true
        assertTrue(end.review(lease, "task").ready)
        assertEquals(CommandStatus.CANCELLED, q.list(lease.scope).single().record.status)
        assertEquals(0, sends)
    }
    @Test fun inFlightEndingBlocksNewPigWritesButCompletedTaskDoesNotLockThePigForever() = db { q ->
        val ending = q.enqueue(lease.scope, "ending", CompleteTaskInput("task", "batch", ProductionTaskKind.ESTRUS, time,
            setOf("p1"), setOf("p1")), emptySet(), 1)
        val ctx = QueueContext(lease.scope, lease.revision, true, true)
        val claimed = q.claimSpecificOperation(ctx, 2, ending.input.operationName, "ending")!!
        val measure = RecordPigWeightsInput(listOf(PigWeightItem("p1", BigDecimal("40"))), null, time)
        assertThrows(TaskQueueConflict::class.java) { q.enqueue(lease.scope, "blocked", measure, emptySet(), 3) }
        q.finish(claimed, CommandOutcome.Success("accepted"), 4)
        q.enqueue(lease.scope, "allowed", measure, emptySet(), 5)
        assertEquals(2, q.list(lease.scope).size)
    }
    @Test fun oneIntentEnqueuesBothOperationsBeforePublishingEither() = db { q ->
        val rows = q.enqueueConfirmedEstrus(lease.scope, CheckEstrusInput("task", "p1", EstrusStatus.IN_ESTRUS, time),
            SubmitEstrusInput("task", listOf("p1"), time), emptySet(), 1)
        assertEquals(2, q.list(lease.scope).size)
        assertEquals(setOf(rows.first().record.id), rows.last().record.dependsOn)
        assertTrue(rows.all { it.record.status == CommandStatus.QUEUED })
        assertEquals("SubmitEstrusStatus", rows.last().input.operationName)
        for (ordered in listOf(rows, rows.reversed())) {
            val projected = heatTaskLocalRecords(ordered, "task").getValue("p1")
            assertTrue(projected.confirmed)
            assertEquals(EstrusStatus.IN_ESTRUS, projected.status)
        }
    }
    @Test fun singleConfirmationActionCreatesAndPublishesTheWholeIntentWithoutAnEarlierObservation() = db { q ->
        val scope = lease.scope
        val auth = AuthRepository(object : SessionStore {
            private var value: Session? = Session("{}", "fixture", Long.MAX_VALUE, scope.oauthId, scope.farmId)
            override fun readSession() = value
            override fun saveSession(session: Session?) { value = session }
            override fun readPendingLogin(): LoginRequest? = null
            override fun savePendingLogin(request: LoginRequest?) {}
        }, object : AuthGateway {
            override suspend fun beginLogin(forcePrompt: Boolean): LoginRequest = error("unused")
            override suspend fun exchange(request: LoginRequest, callbackUrl: String): Session = error("unused")
            override suspend fun refresh(session: Session) = session
            override fun logoutUrl(session: Session): String? = null
        })
        val gate = ScopeGate(scope.environment, auth)
        val current = ScopeLease(scope, auth.contextRevision)
        val pig = PigProfileFixture.pig.copy(lifecycle = "ACTIVE", currentBatchId = "batch")
        val snapshot = EstrusTask("task", scope.farmId, "batch", "RUNNING", listOf(EstrusPig(pig.id, pig.earTag, pig.earNotch,
            false, null, null, location = TaskPigLocation(pig.locationCode, pig.location?.unitId, null, null))))
        val cacheName = "heat-one-intent-${UUID.randomUUID()}"
        try { SqliteSnapshotCache(context, cacheName).use { cache ->
            val reads = ProductionTaskReads(TaskRemote { _, _ -> snapshot }, cache, ProductionTaskCodecs.estrus, gate::check)
            val publishedSizes = mutableListOf<Int>()
            val actions = EstrusQuickActions(reads, q, gate) { _, _ -> publishedSizes += q.list(scope).size }
            val operation = actions.save(current, pig, meta(), EstrusQuickDraft(EstrusStatus.IN_ESTRUS, true))
            assertEquals(listOf(2, 2), publishedSizes)
            assertEquals(2, q.list(scope).size)
            assertTrue(q.list(scope).single { it.record.operationId == operation }.input is SubmitEstrusInput)
        } } finally { context.deleteDatabase(cacheName) }
    }

    @Test fun changeAtFinalPreflightRejectsWithoutSendingAndANewReviewCanRecover() = db { q ->
        var reads = 0; var sends = 0
        val initial = task()
        val changed = initial.copy(pigs = initial.pigs.map { if (it.id == "p1") it.copy(checkStatus = EstrusStatus.SIGNS_OF_ESTRUS) else it })
        val end = service(q, ::meta, { reads++; if (reads < 3) initial else changed },
            HeatEndGateway { _, _ -> sends++; CommandOutcome.Success("accepted") })
        val approved = end.review(lease, "task")
        assertEquals(CommandStatus.CONFLICTED, end.finish(lease, approved).status)
        assertEquals(0, sends)
        assertTrue(end.review(lease, "task").ready)
        assertEquals(CommandStatus.CANCELLED, q.list(lease.scope).single().record.status)
    }

}
