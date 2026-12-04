package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.ScopeLease
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

/** A lost response needs reconciliation, never automatic mutation replay. */
class PigMeasurementSync(private val queue: SqliteCommandQueue, private val gateway: PigMeasurementGateway,
    private val check: (ScopeLease) -> Unit, private val context: (ScopeLease) -> QueueContext?,
    private val now: () -> Long = System::currentTimeMillis) {
    private val mutex = Mutex()
    private val recovered = mutableSetOf<ScopeLease>()
    suspend fun sync(lease: ScopeLease) = withContext(Dispatchers.IO) { mutex.withLock {
        check(lease)
        val current = context(lease) ?: return@withLock
        if (recovered.add(lease)) queue.recoverInterruptedOperations(lease.scope, now(), operations)
        if (!current.authenticated || !current.goodNetwork) return@withLock
        val transport = PigMeasurementTransport(gateway) { context(lease) }
        val dispatcher = CommandDispatcher(queue, transport, { context(lease) },
            claim = { ctx, stamp -> queue.claimOperations(ctx, stamp, operations) }, now = now)
        while (dispatcher.drainOne()) check(lease)
    } }
    companion object { val operations = setOf("RecordPigWeights", "RecordPigBackfat", "RecordPigTemperature") }
}
