package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.production.FarrowingLedgerApi
import com.sentri.nativeapp.production.LedgerRejected
import com.sentri.nativeapp.production.LedgerWriteKey
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

internal fun CommandInput.farrowingLedgerVersion(): Int? = when (this) {
    is FarrowingVisitInput -> expectedVersion
    is FarrowingFinishInput -> expectedVersion
    is FarrowingPigletDisposition -> expectedVersion
    is FarrowingLedgerActionInput -> version
    else -> null
}

internal fun CommandInput.canSyncFarrowing(): Boolean = farrowingLedgerVersion() != null ||
    this is FarrowingSowDeathInput

internal fun ledgerTime(at: Long): String = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.ROOT)
    .apply { timeZone = TimeZone.getTimeZone("UTC") }.format(Date(at))

internal class FarrowingLedgerSync(private val queue: SqliteCommandQueue, private val api: FarrowingLedgerApi,
    private val photos: FarrowingMortalityPhotoStore, private val context: (ScopeLease) -> QueueContext?) {
    private val mutex = Mutex()
    private val updates = kotlinx.coroutines.flow.MutableSharedFlow<ScopeLease>(extraBufferCapacity = 1)
    val changedScopes = updates.asSharedFlow()
    private val recovered = mutableSetOf<ScopeLease>()
    private fun key(command: QueuedCommand) = LedgerWriteKey(requireNotNull(command.input.taskId),
        (command.input as? FarrowingPigletDisposition)?.sourcePigId ?: command.input.targetPigIds.single(), command.record.operationId, requireNotNull(command.input.farrowingLedgerVersion()),
        ledgerTime(command.record.createdAtMillis))

    private suspend fun uploadPhotos(lease: ScopeLease, uris: List<android.net.Uri>): List<Pair<String, String>> =
        uris.map { uri ->
            photos.uploaded(uri) ?: api.uploadDeathPhoto(lease, photos.uploadData(uri)).also { (key, url) ->
                photos.uploaded(uri, key, url)
            }
        }

    suspend fun sync(lease: ScopeLease): Boolean = withContext(Dispatchers.IO) { mutex.withLock {
        val ctx = context(lease) ?: return@withLock false
        if (recovered.add(lease)) queue.recoverInterruptedOperations(lease.scope, System.currentTimeMillis(),
            setOf(FarrowingSowDeathInput.OPERATION, FarrowingSowNoteInput.OPERATION, FarrowingVisitInput.OPERATION, FarrowingFinishInput.OPERATION, FarrowingPigletDisposition.OPERATION, "FarrowingLedgerAction"))
        if (!ctx.authenticated || !ctx.goodNetwork) return@withLock false
        var changed = false
        for (command in queue.list(lease.scope).filter { it.record.status == CommandStatus.UNCERTAIN && it.input.farrowingLedgerVersion() != null }) {
            val sow = ((command.input as? FarrowingPigletDisposition)?.destination as? FarrowingPigletDestination.Sow)?.pigId
            val receipt = try { if (sow == null) api.receipt(lease, key(command)) else api.fosterReceipt(lease, key(command), sow) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { null }
            if (receipt != null) {
                queue.finish(command, CommandOutcome.Success(receipt.encoded), System.currentTimeMillis())
                changed = true
            }
        }
        for (command in queue.list(lease.scope).filter { it.record.status == CommandStatus.UNCERTAIN && it.input is FarrowingSowDeathInput }) {
            val input = command.input as FarrowingSowDeathInput
            val accepted = try { api.sowDeathReceipt(lease, input.pigId, command.record.operationId) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { false }
            if (accepted) {
                queue.finish(command, CommandOutcome.Success("report_pig_death:SUCCESS"), System.currentTimeMillis())
                changed = true
            }
        }
        val dispatcher = CommandDispatcher(queue, object : CommandTransport {
            override suspend fun send(command: QueuedCommand): CommandOutcome {
                return try {
                    val input = command.input
                    val uploads = try {
                        val uris = when (input) {
                            is FarrowingVisitInput -> photos.visitUris(lease.scope, input.taskId, input.pigId, input.photos)
                            is FarrowingSowDeathInput -> photos.sowDeathUris(lease.scope, input)
                            else -> emptyList()
                        }
                        uploadPhotos(lease, uris)
                    } catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: LedgerRejected) { return CommandOutcome.Rejected("FARROWING_PHOTO_REJECTED") }
                    catch (_: java.io.FileNotFoundException) { return CommandOutcome.Rejected("FARROWING_PHOTO_UNAVAILABLE") }
                    catch (_: Exception) { return CommandOutcome.NotSent("FARROWING_PHOTO_UPLOAD") }
                    if (input is FarrowingSowDeathInput) {
                        api.reportSowDeath(lease, input.pigId, command.record.operationId,
                            listOfNotNull(input.cause.name, input.details).joinToString(": "), uploads.map { it.second })
                        return if (api.sowDeathReceipt(lease, input.pigId, command.record.operationId))
                            CommandOutcome.Success("report_pig_death:SUCCESS") else CommandOutcome.Uncertain
                    }
                    val key = key(command)
                    val result = when (input) {
                        is FarrowingVisitInput -> if (input.afterFinish) api.death(lease, key, input.counts, null, null, uploads.map { it.first })
                            else api.submit(lease, key, input.counts, null, uploads.map { it.first })
                        is FarrowingFinishInput -> api.submit(lease, key, null, input.details)
                        is FarrowingPigletDisposition -> {
                            val tags = input.identified.mapNotNull { it.earTag }
                            val notches = input.identified.filter { it.earTag == null }.mapNotNull { it.earNotch }
                            when (val destination = input.destination) {
                                is FarrowingPigletDestination.Pen -> api.move(lease, key, requireNotNull(input.sourceLocation),
                                    destination.code, input.unidentified, tags, notches)
                                is FarrowingPigletDestination.Sow -> api.foster(lease, key, destination.pigId, tags, notches, input.unidentified)
                            }
                        }
                        is FarrowingLedgerActionInput -> when (input.kind) {
                            "UNDO" -> api.undo(lease, key, input.value)
                            "OUTCOME" -> api.outcome(lease, key, input.value, requireNotNull(input.reason))
                            "RECONCILE" -> api.reconcile(lease, key, input.value.toInt(), requireNotNull(input.reason))
                            else -> error("Invalid ledger action")
                        }
                        else -> return CommandOutcome.NotSent("LEDGER_UNSUPPORTED")
                    }
                    CommandOutcome.Success(result.encoded)
                } catch (rejected: LedgerRejected) {
                    val reason = when {
                        rejected.reason == "farrowing_version_conflict" -> "FARROWING_VERSION_CHANGED"
                        rejected.reason.contains("operation_content_conflict", true) ||
                            rejected.reason.contains("operation_id", true) -> "FARROWING_OPERATION_CONFLICT"
                        rejected.reason.contains("insufficient", true) -> "FARROWING_INSUFFICIENT"
                        rejected.reason.contains("photo", true) -> "FARROWING_PHOTO_REJECTED"
                        rejected.reason == "farrowing_sow_death_rejected" -> "FARROWING_SOW_DEATH_REJECTED"
                        else -> "FARROWING_REJECTED"
                    }
                    CommandOutcome.Rejected(reason, reason in setOf("FARROWING_VERSION_CHANGED", "FARROWING_OPERATION_CONFLICT"))
                }
            }
        }, { context(lease) }, claim = queue::claimFarrowingLedger)
        while (dispatcher.drainOne()) changed = true
        if (changed) updates.tryEmit(lease)
        changed
    } }
}

internal data class FarrowingLedgerActionInput(override val taskId: String, val sow: String, val version: Int,
    val kind: String, val value: String, val reason: String? = null) : CommandInput {
    init {
        require(taskId.isNotBlank() && sow.isNotBlank() && value.isNotBlank() && version >= 0)
        require(when (kind) {
            "UNDO" -> reason == null
            "OUTCOME" -> value in setOf("NOT_IN_PIG", "LEFT_BATCH", "ABORTED") && !reason.isNullOrBlank()
            "RECONCILE" -> (value.toIntOrNull() ?: -1) >= 0 && !reason.isNullOrBlank()
            else -> false
        })
    }
    override val operationName = "FarrowingLedgerAction"
    override val productionType = "farrowing"
    override val targetPigIds = setOf(sow)
    override val groupKeys = setOf("farrowing-ledger:$taskId:$sow")
}
