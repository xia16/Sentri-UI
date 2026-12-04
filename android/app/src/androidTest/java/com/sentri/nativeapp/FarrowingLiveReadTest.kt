package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.pigs.DataSource
import com.sentri.nativeapp.production.ProductionTaskKind
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test

/** Opt-in read-only check using the currently signed-in dev account. */
class FarrowingLiveReadTest {
    @Test fun readsDeployedLedgerAndCompanionQueries() = runBlocking {
        val inst = InstrumentationRegistry.getInstrumentation()
        assumeTrue(InstrumentationRegistry.getArguments().getString("farrowingLiveRead") == "true")
        val app = (inst.targetContext.applicationContext as SentriApplication).container
        assertEquals("dev", app.config.environment)
        val account = requireNotNull(app.farms.cachedAccount())
        val lease = app.scopeGate.lease(account)
        val tasks = app.homeProductionCatalog.load(lease, true).value
        val farrowings = tasks.filter { it.kind == ProductionTaskKind.FARROWING }
        assertTrue("No farrowing tasks in cached catalog", farrowings.isNotEmpty())
        withTimeout(60_000) {
            val detail = farrowings.map {
                val result = app.farrowing.task(lease, it.id)
                assertEquals(DataSource.NETWORK, result.source)
                requireNotNull(result.value)
            }
            val groups = detail.flatMap { it.pigs }.mapNotNull { it.result }
            assertTrue("No real farrowing groups", groups.isNotEmpty())
            assertTrue(groups.all { it.ledgerRead != null })
            val task = detail.first { it.pigs.any { pig -> pig.result != null } }
            val original = try { requireNotNull(app.farrowingLedger.context(lease, task.id)) }
                catch (error: Exception) { throw AssertionError("context: ${error.javaClass.simpleName}") }
            assertEquals(task.id, original.getString("task_id"))
            val candidates = try { app.farrowingLedger.candidates(lease, task.id) }
                catch (error: Exception) { throw AssertionError("candidates: ${error.javaClass.simpleName}") }
            val target = try { app.farrowingLedger.target(lease) }
                catch (error: Exception) { throw AssertionError("target: ${error.javaClass.simpleName}") }
            val processing = tasks.firstOrNull { it.kind == ProductionTaskKind.PIGLET_PROCESSING && it.pigs.isNotEmpty() }
            val processingStock = processing?.let { item ->
                app.farrowingLedger.processingStock(lease, item.id, item.pigs.first().id)
            }
            val saved = app.farrowing.task(lease, task.id, true).value
            assertNotNull(saved)
            assertEquals(task.pigs.map { it.result?.ledgerRead }, saved!!.pigs.map { it.result?.ledgerRead })
            inst.sendStatus(2, android.os.Bundle().apply {
                putString("stream", "\nFARROWING_READ tasks=${detail.size} groups=${groups.size} candidates=${candidates.size} " +
                    "target_available=${target != null} processing_stock_available=${processingStock != null}\n")
            })
        }
    }
}
