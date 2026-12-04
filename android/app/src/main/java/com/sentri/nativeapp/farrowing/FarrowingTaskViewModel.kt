package com.sentri.nativeapp.farrowing

import android.net.Uri
import com.sentri.nativeapp.production.hasUnopenedLitter
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentri.nativeapp.inspection.AbortionRecordActions
import com.sentri.nativeapp.inspection.AbortionRecordCallbacks
import com.sentri.nativeapp.inspection.AbortionRecordReads
import com.sentri.nativeapp.inspection.AbortionRecordReceipt
import com.sentri.nativeapp.inspection.RecordAbortionInput
import com.sentri.nativeapp.inspection.PigletQuickActions
import com.sentri.nativeapp.inspection.PigletQuickCallbacks
import com.sentri.nativeapp.inspection.PigletQuickReads
import com.sentri.nativeapp.offline.CommandQueueStore
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.ScopeLease
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.util.UUID

internal data class FarrowingDraftUi(val value: StoredFarrowingVisit? = null, val loaded: Boolean = false,
    val saving: Boolean = false, val failed: Boolean = false, val posting: Boolean = false,
    val visits: List<PendingFarrowingVisit> = emptyList()) {
    val pending get() = visits.filter { it.status == CommandStatus.QUEUED }
    val undoable get() = pending.lastOrNull()?.takeIf {
        loaded && !posting && !saving && value?.draft?.empty != false && value?.restoredFrom == null &&
            (value?.finish == null || value.baselineRevision == it.input.baseline)
    }
}

internal data class FarrowingRoomResume(val unitId: String, val lens: String, val filter: FarrowingSowFilter,
    val scrollOffset: Int, val lastPen: String?, val active: Int, val awaiting: Int, val done: Int)

internal data class FarrowingRoomHistory(val lease: ScopeLease? = null,
    private val byTask: Map<String, FarrowingRoomResume> = emptyMap()) {
    fun room(lease: ScopeLease?, taskId: String, unitIds: Set<String>): FarrowingRoomResume? =
        byTask[taskId]?.takeIf { this.lease == lease && it.unitId in unitIds }

    fun withRoom(lease: ScopeLease, taskId: String, resume: FarrowingRoomResume): FarrowingRoomHistory {
        val previous = byTask.takeIf { this.lease == lease }.orEmpty() - taskId
        return FarrowingRoomHistory(lease, (previous.toList().takeLast(23) + (taskId to resume)).toMap())
    }
}

/** Session editing state; it never labels a draft as a posted visit. */
class FarrowingTaskViewModel internal constructor(private val store: FarrowingVisitDraftStore, private val check: (ScopeLease) -> Unit,
    private val roster: (suspend (ScopeLease, String, Boolean) -> com.sentri.nativeapp.pigs.CachedResult<com.sentri.nativeapp.home.HomeUnitPenRoster>)? = null,
    private val unitPigs: (suspend (ScopeLease, String, Boolean) -> com.sentri.nativeapp.pigs.CachedResult<com.sentri.nativeapp.pigs.UnitPigProfileRoster>)? = null,
    private val queue: CommandQueueStore? = null,
    private val onQueueChanged: () -> Unit = {},
    private val farmScan: (suspend (ScopeLease, String) -> com.sentri.nativeapp.pigs.CachedResult<List<com.sentri.nativeapp.pigs.PigProfile>>)? = null,
    private val sowProfile: (suspend (ScopeLease, String) -> com.sentri.nativeapp.pigs.CachedResult<com.sentri.nativeapp.pigs.PigProfile?>)? = null,
    private val processingReads: PigletQuickReads? = null, private val processingActions: PigletQuickActions? = null,
    private val mortalityPhotos: FarrowingMortalityPhotoStore? = null,
    private val abortionReads: AbortionRecordReads? = null,
    private val abortionActions: AbortionRecordActions? = null,
    private val farmSearch: (suspend (ScopeLease, String, Int, Boolean) -> com.sentri.nativeapp.pigs.CachedResult<com.sentri.nativeapp.pigs.PigProfilePage>)? = null,
    private val farrowingHistory: (suspend (ScopeLease, String, String, String, Boolean) -> com.sentri.nativeapp.pigs.CachedResult<com.sentri.nativeapp.production.FarrowingHistory>)? = null,
    private val measurementActions: com.sentri.nativeapp.inspection.PigMeasurementActions? = null,
    private val synchronizeLedger: (suspend (ScopeLease) -> Boolean)? = null,
    private val pigNoteWriter: com.sentri.nativeapp.pigs.PigNoteWriter? = null,
    private val refreshNoteProfiles: (suspend (ScopeLease, List<String>) -> Unit)? = null,
    private val scheduleLedger: (ScopeLease) -> Unit = {},
    private val ledgerApi: com.sentri.nativeapp.production.FarrowingLedgerApi? = null) : ViewModel() {
    private var lease: ScopeLease? = null
    private var taskId: String? = null
    private val writeLock = Mutex()
    private val mutable = MutableStateFlow<Map<String, FarrowingDraftUi>>(emptyMap())
    internal val drafts = mutable.asStateFlow()
    private val rooms = MutableStateFlow(FarrowingRoomHistory())
    internal val roomHistory = rooms.asStateFlow()
    private val localOutcomesChanged = MutableStateFlow(0)
    internal val localOutcomeRevision = localOutcomesChanged.asStateFlow()

    private val ledgerChanges = MutableStateFlow(0)
    internal val serverRevision = ledgerChanges.asStateFlow()

    internal suspend fun fosterCandidates() = ledgerApi?.candidates(requireNotNull(lease), requireNotNull(taskId))
    internal suspend fun dashboardTarget() = ledgerApi?.target(requireNotNull(lease))
    internal val hasLedgerApi get() = ledgerApi != null

    private suspend fun namedReceipt(scope: ScopeLease, data: org.json.JSONObject): FarrowingEndReceipt {
        val receipt = readFarrowingEndReceipt(data)
        val operator = receipt.operatorId ?: return receipt
        val name = try { ledgerApi?.operators(scope, setOf(operator))?.get(operator) }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { null }
        return receipt.copy(facts = receipt.facts.copy(endedBy = name))
    }

    internal suspend fun readEndReceipt(): FarrowingEndReceipt? {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val value = ledgerApi?.context(scope, task)?.optJSONObject("end_receipt") ?: return null
        return namedReceipt(scope, value)
    }

    internal suspend fun completeTask(batch: String, awaiting: Set<String>): FarrowingEndReceipt {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val api = requireNotNull(ledgerApi)
        return writeLock.withLock {
            check(scope)
            val existing = requireNotNull(api.context(scope, task))
            require(existing.getString("batch_id") == batch)
            existing.optJSONObject("end_receipt")?.let { return@withLock namedReceipt(scope, it) }
            val groups = existing.getJSONArray("groups")
            val rows = (0 until groups.length()).map(groups::getJSONObject)
            require(rows.none { it.getString("status") == "FARROWING" })
            require(rows.filter { it.getString("status") == "NOT_FARROWING" }.map { it.getString("pig_id") }.toSet() == awaiting)
            val outstanding = withContext(Dispatchers.IO) { queue?.list(scope.scope).orEmpty().any {
                it.input !is FarrowingSowNoteInput && it.input.taskId == task &&
                    it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
            } }
            require(!outstanding)
            val result = api.complete(scope, task, batch, ledgerTime(System.currentTimeMillis()), awaiting.sorted())
            namedReceipt(scope, org.json.JSONObject(result.encoded))
        }
    }

    internal suspend fun enqueueLedgerAction(row: FarrowingRoomRow, kind: String, value: String, reason: String? = null) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val version = requireNotNull(row.pig.result?.ledgerRead?.version)
        withContext(Dispatchers.IO) { writeLock.withLock {
            check(scope)
            require(lease == scope && taskId == task)
            val outbox = requireNotNull(queue)
            require(outbox.list(scope.scope).none {
                it.input.taskId == task && row.pig.id in it.input.targetPigIds &&
                    it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
            })
            outbox.enqueue(scope.scope, UUID.randomUUID().toString(),
                FarrowingLedgerActionInput(task, row.pig.id, version, kind, value, reason), emptySet(), System.currentTimeMillis())
        } }
        onQueueChanged()
        sendLedger(scope, row.pig.id)
    }

    private fun sendLedger(scope: ScopeLease, pig: String) {
        runCatching { scheduleLedger(scope) }
        val send = synchronizeLedger ?: return
        viewModelScope.launch {
            try {
                if (send(scope)) {
                    if (lease == scope) {
                        ledgerChanges.value++
                        localOutcomesChanged.value++
                        openPig(pig)
                    }
                    onQueueChanged()
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { /* The durable queue retains the outcome for the next pass. */ }
        }
    }

    internal fun rememberRoom(lease: ScopeLease, taskId: String, resume: FarrowingRoomResume) {
        if (this.lease != lease || this.taskId != taskId) return
        try { check(lease) } catch (_: com.sentri.nativeapp.network.RequestContextChanged) { return }
        rooms.value = rooms.value.withRoom(lease, taskId, resume)
    }
    internal val canSaveVisit get() = queue != null
    fun bind(lease: ScopeLease, taskId: String) {
        try { check(lease) } catch (_: com.sentri.nativeapp.network.RequestContextChanged) {
            this.lease = null; this.taskId = null; mutable.value = emptyMap(); return
        }
        require(taskId.isNotBlank())
        if (this.lease == lease && this.taskId == taskId) return
        this.lease = lease; this.taskId = taskId; mutable.value = emptyMap()
    }
    internal suspend fun readRoster(unitId: String, cached: Boolean) = lease?.let { scope ->
        check(scope); roster?.invoke(scope, unitId, cached)
    }
    internal suspend fun readUnitPigs(unitId: String, cached: Boolean) = lease?.let { scope ->
        check(scope); unitPigs?.invoke(scope, unitId, cached)
    }
    internal suspend fun lookupScan(code: String): com.sentri.nativeapp.pigs.CachedResult<List<com.sentri.nativeapp.pigs.PigProfile>>? {
        val scope = lease ?: return null
        val task = taskId ?: return null
        check(scope)
        val result = farmScan?.invoke(scope, code)
        check(scope)
        return result.takeIf { lease == scope && taskId == task }
    }
    internal val canSearchFarm get() = farmSearch != null
    internal val canReadHistory get() = farrowingHistory != null
    internal suspend fun readHistory(row: FarrowingRoomRow, cacheOnly: Boolean): com.sentri.nativeapp.pigs.CachedResult<com.sentri.nativeapp.production.FarrowingHistory> {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        check(scope)
        val result = requireNotNull(farrowingHistory).invoke(scope, row.pig.id, task,
            requireNotNull(row.pig.result?.firstAt), cacheOnly)
        check(scope)
        check(lease == scope && taskId == task)
        return result
    }
    internal suspend fun searchFarm(query: String, offset: Int, cacheOnly: Boolean): com.sentri.nativeapp.pigs.CachedResult<com.sentri.nativeapp.pigs.PigProfilePage> {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        check(scope)
        val result = requireNotNull(farmSearch).invoke(scope, query, offset, cacheOnly)
        check(scope)
        check(lease == scope && taskId == task)
        return result
    }
    internal suspend fun readNote(pigId: String): FarrowingNoteDraft? {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val draft = store.readNote(scope, task, pigId)
        check(scope)
        check(lease == scope && taskId == task)
        return draft
    }

    internal suspend fun saveNote(pigId: String, draft: FarrowingNoteDraft) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        store.saveNote(scope, task, pigId, draft)
        check(scope)
        check(lease == scope && taskId == task)
    }

    internal suspend fun readLogOperators(ids: Set<String>): Map<String, String> =
        ledgerApi?.operators(requireNotNull(lease), ids).orEmpty()

    internal suspend fun readSowAudit(pig: String, cacheOnly: Boolean): List<FarrowingSowAudit> =
        ledgerApi?.audit(requireNotNull(lease), pig, cacheOnly).orEmpty()

    internal suspend fun readSharedNote(pigId: String): String? {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val shared = readSowProfile(pigId, activeOnly = false)?.remark
        check(scope)
        check(lease == scope && taskId == task)
        return shared
    }

    internal val canSaveBatchNotes get() = pigNoteWriter != null

    internal suspend fun commitNote(row: FarrowingRoomRow, draft: FarrowingNoteDraft) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        check(scope)
        require(!row.sowDied && (row.confirmedAbortion || row.status != FarrowingRoomStatus.LEFT && !row.abortionBlocksRecording))
        requireNotNull(pigNoteWriter).save(scope, listOf(row.pig.id), draft.text, batch = false)
        check(scope)
        if (lease == scope && taskId == task) {
            com.sentri.nativeapp.pigs.refreshPigNotes { store.clearNote(scope, task, row.pig.id) }
            refreshSavedNotes(scope, listOf(row.pig.id))
        }
    }

    internal suspend fun saveNotes(pigs: List<com.sentri.nativeapp.pigs.PigProfile>, input: com.sentri.nativeapp.inspection.VerifyInput) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        check(scope)
        require(input.action == com.sentri.nativeapp.inspection.InspectionVerifyAction.NOTE)
        val subjects = pigs.associateBy { it.id }
        require(input.pigIds.all { id ->
            subjects[id]?.let { it.farmId == scope.scope.farmId && it.lifecycle == "ACTIVE" } == true
        })
        requireNotNull(pigNoteWriter).save(scope, input.pigIds, input.note, batch = true)
        if (lease == scope && taskId == task) refreshSavedNotes(scope, input.pigIds)
    }

    private fun refreshSavedNotes(scope: ScopeLease, ids: List<String>) {
        viewModelScope.launch {
            com.sentri.nativeapp.pigs.refreshPigNotes { refreshNoteProfiles?.invoke(scope, ids) }
        }
    }

    internal suspend fun readSowProfile(pigId: String, activeOnly: Boolean = true): com.sentri.nativeapp.pigs.PigProfile? {
        val scope = lease ?: return null
        val task = taskId ?: return null
        val result = sowProfile?.invoke(scope, pigId)
        check(scope)
        return result?.value?.takeIf { lease == scope && taskId == task &&
            it.id == pigId && it.farmId == scope.scope.farmId && (!activeOnly || it.lifecycle == "ACTIVE") }
    }

    internal val canAttachMortalityPhotos get() = mortalityPhotos != null
    internal val canRecordSowDeath get() = queue != null

    internal val canSaveDisposition get() = queue != null

    internal suspend fun saveSowDisposition(row: FarrowingRoomRow, batchId: String,
        kind: FarrowingSowDispositionKind, reason: FarrowingSowDispositionReason,
        note: String?): PendingFarrowingSowDisposition {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val saved = writeLock.withLock {
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == task)
                require(row.status == FarrowingRoomStatus.AWAITING && !row.sowDied && !row.abortionBlocksRecording)
                require(row.pig.hasUnopenedLitter())
                val draft = store.read(scope, task, row.pig.id)
                require(draft == null || draft.draft.empty && draft.finish == null)
                val input = FarrowingSowDispositionInput(task, batchId, row.pig.id,
                    com.sentri.nativeapp.inspection.farrowingObservation(row.pig).toString(), kind, reason, note)
                val command = requireNotNull(queue).enqueue(scope.scope, UUID.randomUUID().toString(), input,
                    emptySet(), System.currentTimeMillis())
                PendingFarrowingSowDisposition(command.record.id, input)
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
        return saved
    }

    internal suspend fun withdrawSowDisposition(saved: PendingFarrowingSowDisposition) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        writeLock.withLock {
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == task && saved.input.taskId == task)
                val command = requireNotNull(queue).list(scope.scope).single { it.record.id == saved.queueId }
                require(command.input == saved.input)
                queue.cancel(scope.scope, saved.queueId, System.currentTimeMillis())
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
    }

    internal suspend fun readIdentities(pigId: String): List<PendingFarrowingIdentity> {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        return withContext(Dispatchers.IO) {
            check(scope)
            val saved = requireNotNull(queue).list(scope.scope).mapNotNull { command ->
                (command.input as? FarrowingPigletIdentityInput)?.takeIf {
                    it.taskId == task && it.pigId == pigId && command.record.status == CommandStatus.QUEUED
                }?.let { PendingFarrowingIdentity(command.record.id, it) }
            }
            check(scope)
            check(lease == scope && taskId == task)
            saved
        }
    }

    internal suspend fun saveIdentity(row: FarrowingRoomRow, sequence: Int?, earTag: String?, earNotch: String?,
        sex: com.sentri.nativeapp.production.PigletSex?, weight: java.math.BigDecimal?) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        writeLock.withLock {
            check(scope)
            check(lease == scope && taskId == task)
            val stock = withContext(Dispatchers.IO) {
                requireNotNull(farrowingPigletStock(row, task, requireNotNull(queue).list(scope.scope)))
            }
            require(sequence == null || stock.identified.any { it.sequence == sequence })
            require(stock.identified.none { it.sequence != sequence &&
                (earTag != null && earTag == it.earTag || earNotch != null && earNotch == it.earNotch) })
            val input = FarrowingPigletIdentityInput(task, row.pig.id, requireNotNull(farrowingStockBaseline(row)),
                stock.untagged, sequence, earTag, earNotch, sex, weight)
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == task)
                requireNotNull(queue).enqueue(scope.scope, UUID.randomUUID().toString(), input, emptySet(), System.currentTimeMillis())
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
    }

    internal suspend fun withdrawIdentity(saved: PendingFarrowingIdentity) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        writeLock.withLock {
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == task && saved.input.taskId == task)
                val command = requireNotNull(queue).list(scope.scope).single { it.record.id == saved.queueId }
                require(command.input == saved.input)
                queue.cancel(scope.scope, saved.queueId, System.currentTimeMillis())
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
    }

    internal suspend fun readDispositions(pigId: String): List<PendingFarrowingDisposition> {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        return withContext(Dispatchers.IO) {
            check(scope)
            val saved = requireNotNull(queue).list(scope.scope).mapNotNull { command ->
                val input = command.input as? FarrowingPigletDisposition
                input?.takeIf { it.taskId == task && pigId in it.targetPigIds && command.record.status == CommandStatus.QUEUED }
                    ?.let { PendingFarrowingDisposition(command.record.id, it) }
            }
            check(scope)
            check(lease == scope && taskId == task)
            saved
        }
    }

    internal suspend fun withdrawDisposition(saved: PendingFarrowingDisposition) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        writeLock.withLock {
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == task && saved.input.taskId == task)
                val command = requireNotNull(queue).list(scope.scope).single { it.record.id == saved.queueId }
                require(command.input == saved.input)
                queue.cancel(scope.scope, saved.queueId, System.currentTimeMillis())
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
    }

    internal suspend fun readAvailablePiglets(row: FarrowingRoomRow): FarrowingPigletStock = writeLock.withLock {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        withContext(Dispatchers.IO) {
            check(scope)
            val commands = requireNotNull(queue).list(scope.scope)
            val stock = requireNotNull(farrowingPigletStock(row, task, commands))
            check(scope)
            check(lease == scope && taskId == task)
            stock.availableFor(row, task, commands)
        }
    }

    internal suspend fun readPigletStock(row: FarrowingRoomRow): FarrowingPigletStock? {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        return withContext(Dispatchers.IO) {
            check(scope)
            val stock = farrowingPigletStock(row, task, requireNotNull(queue).list(scope.scope))
            check(scope)
            check(lease == scope && taskId == task)
            stock
        }
    }

    internal suspend fun saveDisposition(source: FarrowingRoomRow, identified: List<com.sentri.nativeapp.production.IdentityPiglet>,
        unidentified: Int, destination: FarrowingPigletDestination, sourcePen: String? = null) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val saved = writeLock.withLock {
            check(scope)
            check(lease == scope && taskId == task)
            val stock = withContext(Dispatchers.IO) {
                val commands = requireNotNull(queue).list(scope.scope)
                val base = requireNotNull(farrowingPigletStock(source, task, commands))
                val available = base.availableFor(source, task, commands)
                require(!available.needsIdCheck && identified.all { it in available.identified } && unidentified in 0..available.untagged)
                base
            }
            val input = FarrowingPigletDisposition(task, source.pig.id, requireNotNull(farrowingStockBaseline(source)),
                stock.untagged, identified.map { MortalityIdentity(it.sequence, it.earTag, it.earNotch) }, unidentified, destination,
                source.pig.result?.ledgerRead?.version.takeIf { synchronizeLedger != null },
                sourcePen)
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == task)
                val outbox = requireNotNull(queue)
                val queued = outbox.list(scope.scope)
                if (input.expectedVersion != null) require(queued.none { command ->
                    command.input.taskId == task && source.pig.id in command.input.targetPigIds &&
                        command.input.farrowingLedgerVersion() != null &&
                        command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
                })
                outbox.enqueue(scope.scope, UUID.randomUUID().toString(), input, emptySet(), System.currentTimeMillis())
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
        if (saved.input.farrowingLedgerVersion() != null) sendLedger(scope, source.pig.id)
    }

    internal suspend fun saveFinish(row: FarrowingRoomRow): PendingFarrowingFinish {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val saved = writeLock.withLock {
            check(scope)
            check(lease == scope && taskId == task)
            require(row.canFinishFarrowing())
            val editor = requireNotNull(mutable.value[row.pig.id])
            check(editor.loaded && !editor.failed && !editor.saving && !editor.posting && editor.value?.draft?.empty != false)
            val baseline = com.sentri.nativeapp.inspection.farrowingObservation(row.pig).toString()
            require(editor.value == null || editor.value.baselineRevision == baseline)
            val litter = requireNotNull(localFarrowingLitter(row, editor.pending))
            val details = requireNotNull((editor.value?.finish ?: FarrowingFinishDraft()).details(litter.alive))
            val version = row.pig.result?.ledgerRead?.version?.let { base ->
                Math.addExact(base, editor.pending.count { (it.input.expectedVersion ?: -1) >= base })
            }.takeIf { synchronizeLedger != null }
            val input = FarrowingFinishInput(task, row.pig.id, baseline, litter.born, litter.alive, details, version)
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == task)
                val queued = requireNotNull(queue).enqueue(scope.scope, UUID.randomUUID().toString(), input,
                    editor.pending.mapTo(hashSetOf()) { it.queueId }, System.currentTimeMillis())
                PendingFarrowingFinish(queued.record.id, input, queued.record.createdAtMillis)
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
        if (saved.input.expectedVersion != null) sendLedger(scope, row.pig.id)
        return saved
    }

    internal suspend fun withdrawFinish(finish: PendingFarrowingFinish) {
        val scope = requireNotNull(lease)
        writeLock.withLock {
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == finish.input.taskId)
                val commands = requireNotNull(queue)
                require(commands.list(scope.scope).any { it.record.id == finish.queueId && it.input == finish.input &&
                    it.record.status == CommandStatus.QUEUED && it.record.attempts == 0 })
                commands.cancel(scope.scope, finish.queueId, System.currentTimeMillis())
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
    }

    internal suspend fun saveSowDeath(row: FarrowingRoomRow, cause: FarrowingSowDeathCause, details: String?,
        sources: List<Uri>): FarrowingSowDeathInput {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val saved = writeLock.withLock {
            check(scope)
            check(lease == scope && taskId == task)
            require(!row.abortionBlocksRecording && !row.sowDied &&
                (row.status in setOf(FarrowingRoomStatus.AWAITING, FarrowingRoomStatus.ACTIVE) || row.finishedLitter))
            val editor = requireNotNull(mutable.value[row.pig.id])
            check(editor.loaded && !editor.failed && !editor.saving && !editor.posting && editor.value?.draft?.empty != false)
            val baseline = com.sentri.nativeapp.inspection.farrowingObservation(row.pig).toString()
            require(editor.pending.all { it.input.baseline == baseline })
            val id = UUID.randomUUID().toString()
            withContext(Dispatchers.IO) {
                check(scope)
                val input = FarrowingSowDeathInput(task, row.pig.id, baseline, cause, details)
                val prepared = if (sources.isEmpty()) input else input.copy(photos =
                    requireNotNull(mortalityPhotos).prepareSowDeath(scope.scope, task, row.pig.id, id, sources))
                check(scope)
                check(lease == scope && taskId == task)
                requireNotNull(queue).enqueue(scope.scope, id, prepared,
                    setOfNotNull(editor.pending.lastOrNull()?.queueId), System.currentTimeMillis())
                prepared
            }
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
        sendLedger(scope, row.pig.id)
        return saved
    }

    internal fun visitPhotos(pigId: String, photos: MortalityPhotoSet?): List<Uri> {
        val scope = lease ?: return emptyList()
        val task = taskId ?: return emptyList()
        return mortalityPhotos?.visitUris(scope.scope, task, pigId, photos).orEmpty()
    }

    internal fun actionPhotos(input: com.sentri.nativeapp.offline.CommandInput): List<Uri> {
        val scope = lease ?: return emptyList()
        if (input.taskId != taskId) return emptyList()
        return when (input) {
            is FarrowingMortalityInput -> mortalityPhotos?.uris(scope.scope, input)
            is FarrowingSowDeathInput -> mortalityPhotos?.sowDeathUris(scope.scope, input)
            else -> null
        }.orEmpty()
    }

    internal suspend fun editVisitDeaths(pigId: String, baseline: String?, deaths: FarrowingDeaths,
        sources: List<Uri>, afterFinish: Boolean = false) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        writeLock.withLock {
            check(lease == scope && taskId == task)
            val current = requireNotNull(mutable.value[pigId])
            val old = current.value
            check(current.loaded && !current.posting && !current.saving && !current.failed)
            check(old == null || old.baselineRevision == baseline)
            check(old?.draft?.empty != false || old.afterFinish == afterFinish)
            val draft = (old?.draft ?: FarrowingVisitDraft()).copy(deaths = deaths)
            require(deaths.total > 0 || sources.isEmpty())
            val photos = withContext(Dispatchers.IO) {
                check(scope)
                val previous = mortalityPhotos?.visitUris(scope.scope, task, pigId, old?.photos).orEmpty()
                when {
                    sources.isEmpty() -> null
                    sources == previous -> old?.photos
                    else -> requireNotNull(mortalityPhotos).prepareVisit(scope.scope, task, pigId, sources, old?.photos)
                }
            }
            check(lease == scope && taskId == task && mutable.value[pigId] == current)
            val saved = store.save(scope, task, pigId, draft, baseline, old?.finish,
                photos = photos, restoredFrom = old?.restoredFrom?.takeUnless { draft.empty },
                afterFinish = afterFinish && !draft.empty)
            if (lease == scope && taskId == task && mutable.value[pigId] == current)
                mutable.value = mutable.value + (pigId to current.copy(value = saved))
        }
    }

    internal suspend fun readMortality(scope: ScopeLease, parentTask: String, pigId: String): List<LocalFarrowingMortality> =
        writeLock.withLock {
            withContext(Dispatchers.IO) {
                check(scope)
                check(lease == scope && taskId == parentTask)
                val rows = requireNotNull(queue).list(scope.scope)
                val retained = rows.mapNotNull { (it.input as? FarrowingMortalityInput)
                    ?.takeIf { input -> input.taskId == parentTask && input.pigId == pigId }?.photos?.id }.toSet()
                mortalityPhotos?.removeOrphans(scope.scope, parentTask, pigId, retained)
                check(scope)
                rows.pendingFarrowingMortality(parentTask, pigId).map { localMortality(scope, it.input as FarrowingMortalityInput) }
            }
        }

    internal suspend fun saveMortality(scope: ScopeLease, input: FarrowingMortalityInput, operationId: String,
        sources: List<Uri> = emptyList()): LocalFarrowingMortality = writeLock.withLock {
        val saved = withContext(Dispatchers.IO) {
            check(scope)
            check(lease == scope && taskId == input.taskId)
            require(input.photos == null)
            val prepared = if (sources.isEmpty()) input else input.copy(photos =
                requireNotNull(mortalityPhotos).prepare(scope.scope, input, operationId, sources))
            check(scope)
            val row = requireNotNull(queue).enqueue(scope.scope, operationId, prepared, emptySet(), System.currentTimeMillis())
            check(scope)
            localMortality(scope, row.input as FarrowingMortalityInput)
        }
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
        saved
    }

    private fun localMortality(scope: ScopeLease, input: FarrowingMortalityInput) =
        LocalFarrowingMortality(input, mortalityPhotos?.uris(scope.scope, input).orEmpty())

    internal suspend fun checkSyncReceipts() {
        val scope = requireNotNull(lease)
        if (synchronizeLedger?.invoke(scope) == true) ledgerChanges.value++
        localOutcomesChanged.value++
        onQueueChanged()
    }

    internal suspend fun readSyncIssues(): List<FarrowingSyncIssue> = withContext(Dispatchers.IO) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val store = queue as? com.sentri.nativeapp.offline.SqliteCommandQueue ?: return@withContext emptyList()
        check(scope)
        val rows = store.list(scope.scope)
        val errors = store.farrowingAttemptErrors(scope.scope)
        val issues = rows.filter { it.input.taskId == task && it.input.canSyncFarrowing() }.mapNotNull { command ->
            val state = command.record.status
            val code = errors[command.record.id]
            if (state !in setOf(CommandStatus.FAILED, CommandStatus.CONFLICTED, CommandStatus.UNCERTAIN) &&
                (state != CommandStatus.QUEUED || code == null)) return@mapNotNull null
            val companions = rows.any { row -> row.record.id != command.record.id &&
                row.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
                (command.record.id in row.record.dependsOn || row.input.taskId == task &&
                    row.input.targetPigIds.any(command.input.targetPigIds::contains)) }
            FarrowingSyncIssue(command, code, !companions)
        }
        check(scope)
        check(lease == scope && taskId == task)
        issues
    }

    internal suspend fun reviewSyncIssue(issue: FarrowingSyncIssue): FarrowingRetryPreview = withContext(Dispatchers.IO) {
        require(issue.canRebase)
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val api = requireNotNull(ledgerApi)
        val input = issue.command.input as FarrowingVisitInput
        require(input.taskId == task)
        val key = com.sentri.nativeapp.production.LedgerWriteKey(task, input.pigId, issue.command.record.operationId,
            requireNotNull(input.expectedVersion), ledgerTime(issue.command.record.createdAtMillis))
        require(api.receipt(scope, key) == null)
        val remote = requireNotNull(api.context(scope, task))
        require(remote.getString("status") in setOf("RUNNING", "SCHEDULED"))
        val group = remote.getJSONArray("groups").objects().single { it.getString("pig_id") == input.pigId }
        require(!group.getBoolean("is_disabled") && group.getString("status") != "COMPLETED")
        val version = group.getInt("record_version")
        require(version > key.version)
        val bornAlive = group.getInt("born_alive_count")
        val bornDead = Math.addExact(group.getInt("stillborn_count"), group.getInt("mummified_count"))
        check(scope)
        check(lease == scope && taskId == task)
        FarrowingRetryPreview(issue, version, bornAlive, bornDead, input.counts.bornAlive, input.counts.deaths.bornDead)
    }

    internal suspend fun applySyncReview(preview: FarrowingRetryPreview) {
        val current = reviewSyncIssue(preview.issue)
        require(current == preview)
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        val issue = preview.issue
        writeLock.withLock { withContext(Dispatchers.IO) {
            check(scope)
            check(lease == scope && taskId == task && issue.command.input.taskId == task)
            (queue as com.sentri.nativeapp.offline.SqliteCommandQueue).requeueFarrowingVisit(scope.scope,
                issue.command.record.id, UUID.randomUUID().toString(), preview.version, System.currentTimeMillis())
        } }
        localOutcomesChanged.value++
        onQueueChanged()
        sendLedger(scope, issue.command.input.targetPigIds.single())
    }

    internal suspend fun discardSyncIssue(issue: FarrowingSyncIssue) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        require(issue.canDiscard)
        writeLock.withLock { withContext(Dispatchers.IO) {
            check(scope)
            check(lease == scope && taskId == task && issue.command.input.taskId == task)
            (queue as com.sentri.nativeapp.offline.SqliteCommandQueue).discardRejectedFarrowing(scope.scope,
                issue.command.record.id, System.currentTimeMillis())
        } }
        localOutcomesChanged.value++
        onQueueChanged()
    }

    internal suspend fun readQueueReview(scope: ScopeLease, parentTask: String, batch: String,
        checkDrafts: Boolean = false): FarrowingQueueReview = writeLock.withLock {
        withContext(Dispatchers.IO) {
            check(scope)
            check(lease == scope && taskId == parentTask)
            val rows = requireNotNull(queue).list(scope.scope)
            val results = rows.mapNotNull { command ->
                val input = command.input as? RecordAbortionInput ?: return@mapNotNull null
                if (input.originBatchId != batch || parentTask !in input.streamIds || command.record.status == CommandStatus.CANCELLED)
                    return@mapNotNull null
                val receipt = command.receipt?.let {
                    runCatching { AbortionRecordReceipt.decode(it) }.getOrNull()
                        ?.takeIf { it.validates(input, command.record.operationId) }
                }
                val status = command.record.status.takeUnless { it == CommandStatus.SYNCED && receipt?.confirmed != true }
                    ?: CommandStatus.UNCERTAIN
                val canAdvance = status in setOf(CommandStatus.QUEUED, CommandStatus.IN_FLIGHT) ||
                    status == CommandStatus.UNCERTAIN && receipt != null
                input.pigId to FarrowingAbortionOutcome(input, status, canAdvance)
            }.toMap()
            check(scope)
            val pending = rows.filter { row ->
                row.input !is FarrowingSowNoteInput && row.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) && when (val input = row.input) {
                    is RecordAbortionInput -> input.originBatchId == batch && parentTask in input.streamIds
                    else -> input.taskId == parentTask
                }
            }.map { FarrowingQueuedWork(it.input.targetPigIds, it.input.operationName, it.record.status) }
            val finishes = rows.mapNotNull { command ->
                val finish = command.input as? FarrowingFinishInput ?: return@mapNotNull null
                finish.takeIf { it.taskId == parentTask && command.record.status == CommandStatus.QUEUED }
                    ?.let { it.pigId to PendingFarrowingFinish(command.record.id, it, command.record.createdAtMillis) }
            }.toMap()
            val draftSows = if (checkDrafts) {
                val bySow = rows.mapNotNull { row ->
                    val visit = row.input as? FarrowingVisitInput ?: return@mapNotNull null
                    if (visit.taskId != parentTask) return@mapNotNull null
                    visit.pigId to (row.record.operationId to row.record.status)
                }.groupBy({ it.first }, { it.second }).mapValues { it.value.toMap() }
                val stored = store.readTask(scope, parentTask)
                fun hasWork(pig: String, entry: StoredFarrowingVisit?): Boolean {
                    val draft = entry?.recover { bySow[pig]?.get(it) }
                    return draft != null && (!draft.draft.empty ||
                        pig !in finishes && draft.finish?.let { it != FarrowingFinishDraft() } == true)
                }
                buildSet<String> {
                    stored.forEach { (pig, draft) -> if (hasWork(pig, draft)) add(pig) }
                    mutable.value.forEach { (pig, editor) ->
                        if (editor.loaded && (editor.saving || editor.failed) && hasWork(pig, editor.value)) add(pig)
                    }
                }
            } else null
            check(scope)
            check(lease == scope && taskId == parentTask)
            val sowDeaths = rows.mapNotNull { command ->
                val death = command.input as? FarrowingSowDeathInput ?: return@mapNotNull null
                death.takeIf { it.taskId == parentTask && command.record.status in setOf(CommandStatus.QUEUED,
                    CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN, CommandStatus.SYNCED) }?.let { it.pigId to it }
            }.toMap()
            val dispositions = rows.mapNotNull { command ->
                val input = command.input as? FarrowingSowDispositionInput ?: return@mapNotNull null
                input.takeIf { it.taskId == parentTask && command.record.status == CommandStatus.QUEUED }
                    ?.let { it.pigId to PendingFarrowingSowDisposition(command.record.id, it) }
            }.toMap()
            val visits = rows.mapNotNull { command ->
                val input = command.input as? FarrowingVisitInput ?: return@mapNotNull null
                if (input.taskId != parentTask || command.record.status != CommandStatus.QUEUED) return@mapNotNull null
                PendingFarrowingVisit(command.record.operationId, command.record.id, command.record.createdAtMillis,
                    command.record.status, input)
            }.groupBy { it.input.pigId }
            val cancelledIds = rows.filter { it.record.status == CommandStatus.CANCELLED && it.input.belongsToFarrowingLog(parentTask, batch) }
                .mapTo(hashSetOf()) { it.record.id }
            val cancellations = (queue as? com.sentri.nativeapp.offline.SqliteCommandQueue)
                ?.cancellationTimes(scope.scope, cancelledIds).orEmpty()
            check(scope)
            check(lease == scope && taskId == parentTask)
            val confirmedRemovals = rows.mapNotNull { command ->
                val input = command.input as? FarrowingSowDispositionInput ?: return@mapNotNull null
                input.pigId.takeIf { input.taskId == parentTask && input.kind == FarrowingSowDispositionKind.REMOVE_FROM_BATCH &&
                    command.record.status == CommandStatus.SYNCED }
            }.toSet()
            val reductions = mutableMapOf<String, Long>()
            fun reduce(pig: String, count: Long) { reductions[pig] = (reductions[pig] ?: 0L) + count }
            rows.filter { it.record.status in setOf(CommandStatus.QUEUED, CommandStatus.IN_FLIGHT) }.forEach { command ->
                when (val input = command.input) {
                    is FarrowingPigletDisposition -> if (input.taskId == parentTask) reduce(input.sourcePigId, input.total)
                    is FarrowingVisitInput -> if (input.taskId == parentTask && input.afterFinish) reduce(input.pigId, input.counts.deaths.total.toLong())
                    else -> Unit
                }
            }
            FarrowingQueueReview(results, pending, draftSows, sowDeaths, finishes, dispositions, visits,
                farrowingLocalLog(rows, parentTask, cancellations, batch), confirmedRemovals, reductions)
        }
    }

    internal val canSaveMeasurements get() = measurementActions != null
    internal suspend fun saveMeasurements(input: com.sentri.nativeapp.inspection.VerifyInput,
        pigs: List<com.sentri.nativeapp.pigs.PigProfile>, operationId: String, at: Long) {
        val scope = requireNotNull(lease)
        val task = requireNotNull(taskId)
        check(scope)
        requireNotNull(measurementActions).save(scope, task, pigs, input, operationId, at)
        localOutcomesChanged.value++
        runCatching { onQueueChanged() }
    }

    internal val hasAbortionAction get() = abortionReads != null && abortionActions != null

    internal fun abortion(scope: ScopeLease, parentTask: String, batchId: String, row: FarrowingRoomRow,
        onSynced: () -> Unit): AbortionRecordCallbacks? {
        val reads = abortionReads ?: return null
        val actions = abortionActions ?: return null
        val pigId = row.pig.id
        var notifiedOperation: String? = null
        fun validate(id: String) {
            check(scope)
            check(lease == scope && taskId == parentTask && id == pigId)
        }
        return AbortionRecordCallbacks(
            context = { id -> validate(id); reads.context(scope, id).also { validate(it.pig.id) } },
            save = { shown, draft ->
                validate(shown.pig.id)
                require(shown.matchesFarrowingAbortion(parentTask, batchId, row))
                val local = store.read(scope, parentTask, pigId)
                require(local == null || local.draft.empty && local.finish == null)
                actions.save(scope, shown, draft, sourceFarrowingTaskId = parentTask)
                    .also { runCatching { onQueueChanged() } }
            },
            load = { id, operation ->
                validate(id)
                actions.load(scope, id, operation)?.takeIf { record ->
                    record.input.originBatchId == batchId && parentTask in record.input.streamIds
                }?.also { result ->
                    validate(id)
                    if (result.status == CommandStatus.SYNCED && notifiedOperation != result.operationId) {
                        notifiedOperation = result.operationId
                        runCatching { onQueueChanged() }
                        onSynced()
                    }
                }
            },
            cancel = { id, operation ->
                validate(id)
                actions.cancel(scope, id, operation)
                runCatching { onQueueChanged() }
                Unit
            },
        )
    }

    internal val hasPigletProcessing get() = processingReads != null && processingActions != null

    internal fun processing(target: FarrowingProcessingTarget): PigletQuickCallbacks? {
        val scope = lease ?: return null
        val parentTask = taskId ?: return null
        val reads = processingReads ?: return null
        val actions = processingActions ?: return null
        fun validate(task: String, pig: String) {
            check(scope)
            check(lease == scope && taskId == parentTask)
            require(task == target.taskId && pig == target.pigId)
        }
        return PigletQuickCallbacks(
            context = { task, pig ->
                validate(task, pig)
                reads.context(scope, task, pig).also {
                    validate(it.task.id, it.pig.id)
                    require(it.task.farmId == scope.scope.farmId && it.task.batchId == target.batchId)
                }
            },
            save = { shown, draft ->
                validate(shown.task.id, shown.pig.id)
                require(shown.task.batchId == target.batchId)
                actions.save(scope, shown, draft).also { runCatching { onQueueChanged() } }
            },
            records = { task, pig -> validate(task, pig); actions.records(scope, task, pig) },
            cancel = { task, pig, id -> validate(task, pig); actions.cancel(scope, task, pig, id); runCatching { onQueueChanged() }; Unit },
        )
    }

    internal fun openPig(pigId: String) {
        val scope = lease ?: return; val task = taskId ?: return
        if (mutable.value[pigId]?.failed == false) return
        mutable.value = mutable.value + (pigId to FarrowingDraftUi())
        viewModelScope.launch {
            try {
                val (draft, pending) = writeLock.withLock {
                    val draft = store.read(scope, task, pigId)
                    val pending = readVisits(scope, task, pigId)
                    withContext(Dispatchers.IO) {
                        check(scope)
                        mortalityPhotos?.removeOrphans(scope.scope, task, pigId,
                            (pending.mapNotNull { it.input.photos?.id } + listOfNotNull(draft?.photos?.id)).toSet(), visit = true)
                    }
                    draft to pending
                }
                val editable = draft?.recover { id -> pending.firstOrNull { it.id == id }?.status }
                if (lease == scope && taskId == task) mutable.value = mutable.value + (pigId to FarrowingDraftUi(editable, loaded = true, visits = pending))
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (lease == scope && taskId == task) mutable.value = mutable.value + (pigId to FarrowingDraftUi(failed = true))
            }
        }
    }
    internal fun edit(pigId: String, draft: FarrowingVisitDraft, baseline: String?) {
        val old = mutable.value[pigId] ?: return
        if (!old.loaded || old.posting) return
        mutable.value = mutable.value + (pigId to old.copy(value = StoredFarrowingVisit(draft,
            if (old.value == null) baseline else old.value.baselineRevision, System.currentTimeMillis(), old.value?.finish,
            photos = old.value?.photos?.takeIf { draft.deaths.total > 0 },
            restoredFrom = old.value?.restoredFrom?.takeUnless { draft.empty }),
            saving = true, failed = false))
        persist(pigId)
    }
    internal fun editFinish(pigId: String, finish: FarrowingFinishDraft, baseline: String?) {
        val old = mutable.value[pigId] ?: return
        if (!old.loaded || old.posting) return
        mutable.value = mutable.value + (pigId to old.copy(value = StoredFarrowingVisit(old.value?.draft ?: FarrowingVisitDraft(),
            if (old.value == null) baseline else old.value.baselineRevision, System.currentTimeMillis(),
            finish.takeUnless { it == FarrowingFinishDraft() },
            photos = old.value?.photos, restoredFrom = old.value?.restoredFrom), saving = true, failed = false))
        persist(pigId)
    }
    internal fun clear(pigId: String, includeFinish: Boolean = false) {
        val current = mutable.value[pigId] ?: return
        if (current.posting || !current.loaded && !current.failed) return
        val retained = current.value?.finish?.takeUnless { includeFinish }?.let {
            StoredFarrowingVisit(FarrowingVisitDraft(), current.value.baselineRevision, System.currentTimeMillis(), it)
        }
        mutable.value = mutable.value + (pigId to current.copy(value = retained, loaded = true, saving = true, failed = false))
        persist(pigId)
    }
    internal fun retry(pigId: String) {
        if (mutable.value[pigId]?.loaded == true) persist(pigId) else openPig(pigId)
    }

    internal fun saveVisit(pigId: String, currentBaseline: String?, lockedRow: FarrowingRoomRow? = null, ledgerVersion: Int? = lockedRow?.pig?.result?.ledgerRead?.version) {
        val outbox = queue ?: return
        val scope = lease ?: return
        val task = taskId ?: return
        val current = mutable.value[pigId] ?: return
        val draft = current.value ?: return
        if (!current.loaded || current.saving || current.posting || current.failed || draft.draft.empty ||
            draft.baselineRevision != currentBaseline || current.pending.any { it.input.baseline != currentBaseline }) return
        val id = draft.publishId ?: UUID.randomUUID().toString()
        val intent = draft.copy(publishId = id)
        mutable.value = mutable.value + (pigId to current.copy(value = intent, posting = true))
        viewModelScope.launch { writeLock.withLock {
            if (scope != lease || task != taskId) return@withLock
            try {
                store.save(scope, task, pigId, intent.draft, intent.baselineRevision, intent.finish, id,
                    intent.photos, intent.restoredFrom, intent.afterFinish)
                val pending = withContext(Dispatchers.IO) {
                    check(scope)
                    if (intent.afterFinish && lockedRow != null) {
                        require(lockedRow.pig.id == pigId)
                        val commands = outbox.list(scope.scope)
                        val stock = requireNotNull(farrowingPigletStock(lockedRow, task, commands))
                        require(intent.draft.deaths.total <= stock.availableFor(lockedRow, task,
                            commands.filterNot { it.record.operationId == id }).total)
                    }
                    val version = ledgerVersion?.let { base ->
                        Math.addExact(base, current.pending.count { (it.input.expectedVersion ?: -1) >= base })
                    }.takeIf { synchronizeLedger != null }
                    val input = FarrowingVisitInput(task, pigId, currentBaseline, intent.draft,
                        intent.photos, intent.restoredFrom, intent.afterFinish, version)
                    val saved = outbox.enqueue(scope.scope, id, input, setOfNotNull(current.pending.lastOrNull()?.queueId), System.currentTimeMillis())
                    current.visits.filterNot { it.id == id } + PendingFarrowingVisit(id, saved.record.id, saved.record.createdAtMillis, saved.record.status, input)
                }
                val retained = intent.finish?.let { StoredFarrowingVisit(FarrowingVisitDraft(), currentBaseline, intent.updatedAt, it) }
                // The committed outbox entry wins even if cleanup is interrupted.
                if (scope == lease && task == taskId) mutable.value = mutable.value + (pigId to FarrowingDraftUi(retained, loaded = true, visits = pending))
                runCatching { onQueueChanged() }
                if (pending.lastOrNull()?.input?.expectedVersion != null) sendLedger(scope, pigId)
                try { store.save(scope, task, pigId, retained?.draft, retained?.baselineRevision, retained?.finish) }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { /* The persisted publish ID prevents the old draft from reopening. */ }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (scope == lease && task == taskId) mutable.value = mutable.value + (pigId to current.copy(value = intent, failed = true))
            }
        } }
    }

    internal fun undoVisit(pigId: String, visit: PendingFarrowingVisit) {
        val outbox = queue ?: return
        val scope = lease ?: return
        val task = taskId ?: return
        val current = mutable.value[pigId] ?: return
        if (current.undoable != visit) return
        mutable.value = mutable.value + (pigId to current.copy(posting = true, failed = false))
        viewModelScope.launch { writeLock.withLock {
            if (scope != lease || task != taskId) return@withLock
            try {
                withContext(Dispatchers.IO) {
                    check(scope)
                    val actions = farrowingLocalLog(outbox.list(scope.scope), task)[pigId].orEmpty()
                    require(visit.beforeOtherActions(actions))
                }
                val draft = requireNotNull(store.save(scope, task, pigId, visit.input.counts, visit.input.baseline,
                    current.value?.finish, photos = visit.input.photos, restoredFrom = visit.id, afterFinish = visit.input.afterFinish))
                val withdrawnAt = System.currentTimeMillis()
                withContext(Dispatchers.IO) {
                    check(scope)
                    outbox.cancel(scope.scope, visit.queueId, withdrawnAt)
                }
                if (scope == lease && task == taskId) {
                    val visits = current.visits.map { if (it.id == visit.id) it.copy(status = CommandStatus.CANCELLED, withdrawnAt = withdrawnAt) else it }
                    mutable.value = mutable.value + (pigId to current.copy(value = draft, visits = visits, posting = false, failed = false))
                }
                runCatching { onQueueChanged() }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (scope == lease && task == taskId) mutable.value = mutable.value + (pigId to current.copy(failed = true))
            }
        } }
    }

    private suspend fun readVisits(scope: ScopeLease, task: String, pigId: String): List<PendingFarrowingVisit> = withContext(Dispatchers.IO) {
        check(scope)
        val rows = queue?.list(scope.scope).orEmpty()
        val cancelled = rows.filter {
            val input = it.input as? FarrowingVisitInput
            input?.taskId == task && input.pigId == pigId && it.record.status == CommandStatus.CANCELLED
        }.mapTo(hashSetOf()) { it.record.id }
        val withdrawn = (queue as? com.sentri.nativeapp.offline.SqliteCommandQueue)?.cancellationTimes(scope.scope, cancelled).orEmpty()
        val visits = rows.mapNotNull { row ->
            val input = row.input as? FarrowingVisitInput ?: return@mapNotNull null
            if (input.taskId != task || input.pigId != pigId) return@mapNotNull null
            PendingFarrowingVisit(row.record.operationId, row.record.id, row.record.createdAtMillis, row.record.status, input, withdrawn[row.record.id])
        }
        val ids = visits.mapTo(hashSetOf()) { it.queueId }
        val dependedOn = rows.filter { it.record.id in ids && it.record.status == CommandStatus.QUEUED }
            .flatMapTo(hashSetOf()) { it.record.dependsOn }
        check(scope)
        visits.sortedBy { it.queueId !in dependedOn }
    }
    private fun persist(pigId: String) {
        val scope = lease ?: return; val task = taskId ?: return
        viewModelScope.launch { writeLock.withLock {
            if (scope != lease || task != taskId) return@withLock
            val saving = mutable.value[pigId] ?: return@withLock
            try {
                if (saving.posting) return@withLock
                val committed = store.save(scope, task, pigId, saving.value?.draft, saving.value?.baselineRevision,
                    saving.value?.finish, saving.value?.publishId, saving.value?.photos, saving.value?.restoredFrom,
                    saving.value?.afterFinish == true)
                if (scope == lease && task == taskId && mutable.value[pigId] == saving)
                    mutable.value = mutable.value + (pigId to saving.copy(value = committed, loaded = true, saving = false, failed = false))
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (scope == lease && task == taskId && mutable.value[pigId] == saving)
                    mutable.value = mutable.value + (pigId to saving.copy(saving = false, failed = true))
            }
        } }
    }
}

private fun FarrowingPigletStock.availableFor(row: FarrowingRoomRow, task: String,
    commands: List<com.sentri.nativeapp.offline.QueuedCommand>): FarrowingPigletStock {
    val held = commands.filter { it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) }
        .mapNotNull { it.input.pigletReservation() }.filter { it.taskId == task && it.pigId == row.pig.id }
    require(held.all { it.baseline == farrowingStockBaseline(row) && it.stock == untagged })
    return afterReservations(held.flatMapTo(hashSetOf()) { it.sequences }, held.sumOf { it.unidentified.toLong() },
        commands.farrowingRecordedDeaths(task, row.pig.id))
}
