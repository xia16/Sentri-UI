package com.sentri.nativeapp.farrowing

import android.content.Context
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import androidx.work.*
import com.sentri.nativeapp.SentriApplication
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.DataScope
import com.sentri.nativeapp.pigs.ScopeLease
import kotlinx.coroutines.CancellationException
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

internal class FarrowingLedgerWork(private val context: Context) {
    fun ensureScheduled(lease: ScopeLease) {
        val container = (context.applicationContext as SentriApplication).container
        if (container.commandQueue.list(lease.scope).any { it.input.canSyncFarrowing() && it.record.status in pending }) schedule(lease)
    }

    fun schedule(lease: ScopeLease) {
        val scope = lease.scope
        val key = listOf(scope.environment, scope.oauthId, scope.userId, scope.farmId).joinToString("") { "${it.length}:$it" }
        val hash = MessageDigest.getInstance("SHA-256").digest(key.toByteArray()).joinToString("") { "%02x".format(it) }
        val request = OneTimeWorkRequestBuilder<FarrowingLedgerWorker>()
            .setInputData(workDataOf("environment" to scope.environment, "oauth" to scope.oauthId,
                "user" to scope.userId, "farm" to scope.farmId))
            .setConstraints(Constraints.Builder().apply {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) setRequiredNetworkRequest(NetworkRequest.Builder()
                    .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build(), NetworkType.CONNECTED)
                else setRequiredNetworkType(NetworkType.CONNECTED)
            }.build())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS).build()
        WorkManager.getInstance(context).enqueueUniqueWork("sentri-farrowing-$hash", ExistingWorkPolicy.KEEP, request)
    }

    companion object {
        val pending = setOf(CommandStatus.QUEUED, CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN)
    }
}

class FarrowingLedgerWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val keys = listOf("environment", "oauth", "user", "farm").map { inputData.getString(it) }
        if (keys.any { it.isNullOrBlank() }) return Result.failure()
        val scope = DataScope(keys[0]!!, keys[1]!!, keys[2]!!, keys[3]!!)
        val container = (applicationContext as SentriApplication).container
        val session = container.auth.session.value
        if (session?.oauthId != scope.oauthId || session.farmId != scope.farmId) return Result.success()
        return try {
            val account = container.farms.account()
            if (account.cachedAtMillis != null) return Result.retry()
            val lease = container.scopeGate.lease(account)
            if (lease.scope != scope) return Result.success()
            container.farrowingLedgerSync.sync(lease)
            val rows = container.commandQueue.list(scope)
            // A rejected predecessor requires review; there is no useful background work on its dependents.
            val blocked = rows.filter { it.record.status in setOf(CommandStatus.FAILED, CommandStatus.CONFLICTED,
                CommandStatus.UNCERTAIN, CommandStatus.CANCELLED) }.mapTo(mutableSetOf()) { it.record.id }
            var grew: Boolean
            do {
                val size = blocked.size
                rows.filter { row -> row.record.dependsOn.any(blocked::contains) }.mapTo(blocked) { it.record.id }
                grew = blocked.size != size
            } while (grew)
            val awaitingReceipt = runAttemptCount < 3 && rows.any { it.record.status == CommandStatus.UNCERTAIN &&
                (it.input.farrowingLedgerVersion() != null || it.input is FarrowingSowDeathInput) }
            if (awaitingReceipt || rows.any { it.input.canSyncFarrowing() && it.record.id !in blocked &&
                    it.record.status in setOf(CommandStatus.QUEUED, CommandStatus.IN_FLIGHT) }) Result.retry()
            else Result.success()
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { Result.retry() }
    }
}
