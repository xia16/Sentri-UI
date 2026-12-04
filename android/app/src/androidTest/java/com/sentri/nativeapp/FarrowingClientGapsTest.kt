package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.DataScope
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class FarrowingClientGapsTest {
    private val farm = DataScope("fake", "oauth", "user", "farm")
    private val online = QueueContext(farm, 1, authenticated = true, goodNetwork = true)

    private inline fun withQueue(block: (SqliteCommandQueue) -> Unit) {
        val ctx = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "farrowing-${UUID.randomUUID()}.db"
        try { SqliteCommandQueue(ctx, name).use(block) } finally { ctx.deleteDatabase(name) }
    }

    @Test fun aConfirmedSowDeathDoesNotBlockFinishingAnEmptyLedger() = withQueue { queue ->
        val death = FarrowingSowDeathInput("task", "sow", "old", FarrowingSowDeathCause.FOUND_DEAD, null)
        queue.enqueue(farm, "death", death, emptySet(), 1)
        val send = requireNotNull(queue.claimFarrowingLedger(online, 2))
        val finish = FarrowingFinishInput("task", "sow", "new", 0, 0, FarrowingFinishDetails(), expectedVersion = 0)
        assertTrue(runCatching { queue.enqueue(farm, "finish", finish, emptySet(), 3) }.isFailure)
        queue.finish(send, CommandOutcome.Success("death-confirmed"), 4)
        queue.enqueue(farm, "finish", finish, emptySet(), 5)
        assertEquals(finish, queue.claimFarrowingLedger(online, 6)?.input)
    }

    @Test fun reviewPreservesPhotoReferencesAndCreatesANewOperationOnlyForARejectedVersion() = withQueue { queue ->
        val input = FarrowingVisitInput("task", "sow", "before", FarrowingVisitDraft(2, FarrowingDeaths(stillborn = 1)),
            MortalityPhotoSet(UUID.randomUUID().toString(), 1), expectedVersion = 1)
        val old = queue.enqueue(farm, "first", input, emptySet(), 10)
        val send = requireNotNull(queue.claimFarrowingLedger(online, 11))
        assertEquals(input, send.input)
        assertTrue(runCatching { queue.requeueFarrowingVisit(farm, old.record.id, "too-early", 2, 12) }.isFailure)
        queue.finish(send, CommandOutcome.Rejected("FARROWING_VERSION_CHANGED", conflict = true), 13)
        assertEquals("FARROWING_VERSION_CHANGED", queue.farrowingAttemptErrors(farm)[old.record.id])
        val retry = queue.requeueFarrowingVisit(farm, old.record.id, "reviewed", 2, 14)
        assertEquals(10L, retry.record.createdAtMillis)
        assertEquals(input.copy(expectedVersion = 2, replacesVisit = "first"), retry.input)
        assertEquals(CommandStatus.CANCELLED, queue.list(farm).first { it.record.id == old.record.id }.record.status)
        assertEquals("reviewed", queue.claimFarrowingLedger(online, 15)?.record?.operationId)
    }

    @Test fun fixedReceiptKeepsUniqueOutcomesAndUsesItsOwnPigletFigures() {
        val receipt = readFarrowingEndReceipt(JSONObject("""{
          "ended_at":"2026-11-19T08:00:00Z","operator_id":"staff",
          "finished":["done","dead"],"sow_deaths":["dead"],"removed_not_farrowed":["removed"],
          "birth_litter_count":1,"born_alive_count":9,"average_litter_weight_kg":14.5,
          "outcomes":[{"result":{"pig_id":"aborted","outcome":"ABORTED"}},
            {"result":{"pig_id":"no-pregnancy","outcome":"NOT_IN_PIG"}},
            {"result":{"pig_id":"left","outcome":"LEFT_BATCH"}},
            {"result":{"pig_id":"dead","outcome":"LEFT_BATCH"}}],
          "groups":[{"pig_id":"done","born_count":10,"alive_piglet_count":8,"stillborn_count":1,
            "mummified_count":0,"assisted":true,"death_counts":{"crushed":1}},
            {"pig_id":"dead","born_count":0}]
        }"""))
        assertEquals("staff", receipt.operatorId)
        with(receipt.facts.outcomes) {
            assertEquals(6, total)
            assertEquals(1, finished)
            assertEquals(1, sowDeaths)
            assertEquals(1, aborted)
            assertEquals(1, notInPig)
            assertEquals(1, removedEarlier)
            assertEquals(1, removedAtEnd)
        }
        with(receipt.facts.performance) {
            assertEquals(8L, aliveNow)
            assertEquals(1L, diedAfterBirth)
            assertEquals(1, assisted)
            assertTrue(balanced)
        }
    }
}
