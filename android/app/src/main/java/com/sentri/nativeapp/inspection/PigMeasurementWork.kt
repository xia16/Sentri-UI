package com.sentri.nativeapp.inspection

import android.content.Context
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import androidx.work.*
import com.sentri.nativeapp.SentriApplication
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.offline.QueuedCommand
import com.sentri.nativeapp.pigs.DataScope
import com.sentri.nativeapp.pigs.ScopeLease
import kotlinx.coroutines.CancellationException
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

class PigMeasurementWork(private val context: Context) {
    fun schedule(lease: ScopeLease, command: QueuedCommand) {
        require(command.record.scope == lease.scope && command.input is PigMeasurementCommandInput)
        enqueue(lease.scope, command.record.id)
    }
    fun ensureScheduled(lease: ScopeLease) {
        val container = (context.applicationContext as SentriApplication).container
        container.commandQueue.list(lease.scope).filter { it.input is PigMeasurementCommandInput }.forEach {
            if (it.record.status in pending) enqueue(lease.scope, it.record.id)
            else WorkManager.getInstance(context).cancelUniqueWork(name(lease.scope, it.record.id))
        }
    }
    private fun enqueue(scope: DataScope, id: String) {
        val request = OneTimeWorkRequestBuilder<PigMeasurementWorker>()
            .setInputData(workDataOf("environment" to scope.environment, "oauth" to scope.oauthId,
                "user" to scope.userId, "farm" to scope.farmId, "command" to id))
            .setConstraints(Constraints.Builder().apply {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) setRequiredNetworkRequest(NetworkRequest.Builder()
                    .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build(), NetworkType.CONNECTED)
                else setRequiredNetworkType(NetworkType.CONNECTED)
            }.build())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS).build()
        WorkManager.getInstance(context).enqueueUniqueWork(name(scope, id), ExistingWorkPolicy.KEEP, request)
    }
    companion object {
        internal val pending = setOf(CommandStatus.QUEUED, CommandStatus.IN_FLIGHT)
        private fun name(scope: DataScope, id: String): String {
            val key = listOf(scope.environment, scope.oauthId, scope.userId, scope.farmId, id).joinToString("") { "${it.length}:$it" }
            return "sentri-measurement-" + MessageDigest.getInstance("SHA-256").digest(key.toByteArray())
                .joinToString("") { "%02x".format(it.toInt() and 255) }
        }
    }
}

class PigMeasurementWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val values = listOf("environment", "oauth", "user", "farm").map { inputData.getString(it) }
        val id = inputData.getString("command")
        if (values.any { it.isNullOrBlank() } || id.isNullOrBlank()) return Result.failure()
        val scope = DataScope(values[0]!!, values[1]!!, values[2]!!, values[3]!!)
        val container = (applicationContext as SentriApplication).container
        val row = container.commandQueue.list(scope).firstOrNull { it.record.id == id && it.input is PigMeasurementCommandInput }
        if (row?.record?.status !in PigMeasurementWork.pending) return Result.success()
        val session = container.auth.session.value
        if (session?.oauthId != scope.oauthId || session.farmId != scope.farmId) return Result.success()
        return try {
            val account = container.farms.account()
            if (account.cachedAtMillis != null) return Result.retry()
            val lease = container.scopeGate.lease(account)
            if (lease.scope != scope) return Result.success()
            container.pigMeasurementSync.sync(lease)
            val after = container.commandQueue.list(scope).firstOrNull { it.record.id == id }
            if (after?.record?.status in PigMeasurementWork.pending) Result.retry() else Result.success()
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { Result.retry() }
    }
}
