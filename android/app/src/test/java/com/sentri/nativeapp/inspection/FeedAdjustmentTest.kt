package com.sentri.nativeapp.inspection

import org.junit.Assert.*
import org.junit.Test

class FeedAdjustmentTest {
    private val a = FeedPig("a", "A", "2.4".toBigDecimal(), factor = "1.1".toBigDecimal())
    private val b = FeedPig("b", "B", "2.6".toBigDecimal())
    private fun equal(expected: String, actual: java.math.BigDecimal?) = assertEquals(0, expected.toBigDecimal().compareTo(actual))

    @Test fun mixedHasNoAverageAndPercentReplacesEveryExistingFactorExactly() {
        val draft = FeedEditDraft.open(listOf(a, b))
        assertTrue(draft.mixed(listOf(a, b)))
        assertEquals("", draft.percent)
        assertFalse(draft.valid(listOf(a, b)))
        equal("2.64", draft.proposed(a))
        val changed = draft.setPercent("12.5")
        equal("2.7", changed.proposed(a))
        equal("2.925", changed.proposed(b))
        equal("1.125", changed.apply(a).factor)
        assertFalse(changed.copy(percent = "51").valid(listOf(a)))
        assertNull(changed.copy(percent = "invalid").proposed(a))
    }

    @Test fun holdLocksEachPigAmountWhileStopAndResetHaveTheirOwnSemantics() {
        val hold = FeedEditDraft.open(listOf(a, b)).chooseMode(FeedEditMode.HOLD)
        val heldA = hold.apply(a)
        val heldB = hold.apply(b)
        equal("2.64", heldA.held); equal("2.6", heldB.held)
        equal("2.64", heldA.copy(base = "3.5".toBigDecimal()).amount)
        val stop = hold.chooseMode(FeedEditMode.STOP).apply(heldA)
        equal("0", stop.amount); assertNull(stop.held)
        val reset = hold.copy(until = "2026-11-20").reset()
        assertEquals("", reset.until)
        val restored = reset.apply(stop)
        equal("2.4", restored.amount); assertNull(restored.held); assertFalse(restored.stopped)
    }

    @Test fun blockedRowsNeverChangeAndAllBlockedCannotSave() {
        val blocked = listOf(a.copy(id = "adlib", adLib = true), a.copy(id = "missing", base = null), a.copy(id = "inactive", active = false))
        val draft = FeedEditDraft(mode = FeedEditMode.STOP, note = "note")
        assertFalse(draft.valid(blocked))
        assertTrue(draft.valid(listOf(a) + blocked))
        blocked.forEach { assertNull(draft.proposed(it)); assertEquals(it, draft.apply(it)) }
    }

    @Test fun onePigPrefillsAndMetadataOnlyKeepsItsFeedingPlan() {
        val source = a.copy(until = "2026-11-10", note = "Original")
        val draft = FeedEditDraft.open(listOf(source))
        assertEquals("10", draft.percent); assertEquals("2026-11-10", draft.until); assertEquals("Original", draft.note)
        assertFalse(draft.valid(listOf(source), "2026-10-27"))
        val note = draft.copy(note = "Changed")
        assertTrue(note.valid(listOf(source), "2026-10-27"))
        equal("2.64", note.apply(source).amount)
        assertFalse(note.copy(until = "2026-10-26").valid(listOf(source), "2026-10-27"))
        assertFalse(note.copy(until = "2026-02-30").valid(listOf(source), "2026-01-01"))
    }

    @Test fun sessionSavesQuantitiesAndKeepsBlockedRowsOutOfChangedCount() {
        val blocked = b.copy(adLib = true)
        val state = InspectionVerification().seed(listOf(VerifyPig("a", "A"), VerifyPig("b", "B")))
            .copy(feedPigs = mapOf("a" to a, "b" to blocked))
        val input = VerifyInput(InspectionVerifyAction.FEED, listOf("a", "b"), feedDraft = FeedEditDraft(mode = FeedEditMode.STOP))
        val saved = state.save(input)
        assertEquals(listOf("a"), saved.records.single().changedPigIds)
        assertEquals(listOf("b"), saved.records.single().unchangedPigIds)
        equal("2.64", saved.records.single().feedChanges.first().before)
        equal("0", saved.records.single().feedChanges.first().after)
        assertEquals(blocked, saved.feedPigs.getValue("b"))
        equal("2.64", state.feedPigs.getValue("a").amount)
        val reopened = FeedEditDraft.open(listOf(saved.feedPigs.getValue("a")))
        assertEquals(FeedEditMode.STOP, reopened.displayMode(listOf(saved.feedPigs.getValue("a"))))
    }
}
