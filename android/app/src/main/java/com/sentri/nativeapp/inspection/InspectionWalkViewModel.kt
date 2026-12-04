package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.pigs.cacheFirstRead
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.pigs.PigFilter
import com.sentri.nativeapp.pigs.PigLifecycle
import com.sentri.nativeapp.pigs.PigProfileOrder
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.pigs.PigProfilePage
import com.sentri.nativeapp.pigs.PigProfileReads
import com.sentri.nativeapp.pigs.PigProfileRequest
import com.sentri.nativeapp.pigs.UnitPigProfileRoster
import com.sentri.nativeapp.pigs.DataSource
import com.sentri.nativeapp.pigs.ScopeGate
import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.home.HomeUnitPenRoster
import com.sentri.nativeapp.home.HomeUnitPenRosterReads
import com.sentri.nativeapp.network.RequestContextChanged
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.production.ProductionBatch
import com.sentri.nativeapp.offline.CommandStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive

enum class InspectionLens { ALL, HEALTH, FEED }
internal fun hasRecordedCondition(pig: PigProfile): Boolean =
    activeConditions(pig)?.isNotEmpty() ?: (pig.health?.let { it.diseases.isNotEmpty() || it.symptoms.isNotEmpty() } == true)

internal fun matchesWalkFilters(pig: PigProfile, stage: String?, condition: String?, batch: String? = null): Boolean {
    if (stage != null && pig.breederProductionStatus != stage) return false
    if (batch != null && (pig.currentBatchId != batch || pig.batch?.id != batch ||
            pig.batch?.farmId != pig.farmId)) return false
    if (condition == null) return true
    if (pig.conditions != null) return activeConditions(pig).orEmpty().any { it.referenceKey() == condition }
    return when {
        condition.startsWith("d:") -> pig.health?.diseases.orEmpty().any { "d:${it.id}" == condition }
        condition.startsWith("s:") -> pig.health?.symptoms.orEmpty().any { "s:${it.id}" == condition }
        else -> false
    }
}

internal fun visibleWalkPigs(state: InspectionWalkState): List<PigProfile>? {
    if (state.lens == InspectionLens.FEED) return null // Effective feed projection is not available yet.
    val complete = state.lens == InspectionLens.HEALTH || state.stageFilter != null ||
        state.conditionFilter != null || state.batchFilter != null || state.careFilter != null
    val pigs = if (complete) state.completeRoster?.value?.pigs else state.completeRoster?.value?.pigs ?: state.page?.value?.pigs
    return pigs?.filter { pig ->
        matchesWalkFilters(pig, state.stageFilter, state.conditionFilter, state.batchFilter) &&
            (state.lens != InspectionLens.HEALTH || hasRecordedCondition(pig)) &&
            (state.careFilter == null || activeConditions(pig).orEmpty().any { conditionCareCode(it.care) == state.careFilter })
    }
}

data class InspectionWalkState(
    val lease: ScopeLease? = null,
    val unit: FarmUnit? = null,
    val page: CachedResult<PigProfilePage>? = null,
    val lens: InspectionLens = InspectionLens.ALL,
    val stageFilter: String? = null,
    val conditionFilter: String? = null,
    val batchFilter: String? = null,
    val careFilter: String? = null,
    val completeRoster: CachedResult<UnitPigProfileRoster>? = null,
    val completeRosterLoading: Boolean = false,
    val completeRosterFailed: Boolean = false,
    val loading: Boolean = false,
    val failed: Boolean = false,
    val checkInStatus: CommandStatus? = null,
    val localCheckIn: LocalCheckInReceipt? = null,
    val earlierCheckInsWaiting: Int = 0,
    val earlierCheckInsNeedReview: Int = 0,
    val outstandingCheckIns: List<LocalCheckInReceipt> = emptyList(),
    val latestCheckIn: CachedResult<UnitCheckInSummary?>? = null,
    val latestCheckInLoading: Boolean = false,
    val latestCheckInFailed: Boolean = false,
    val recentCheckIns: CachedResult<RecentUnitCheckInsPage>? = null,
    val recentCheckInsLoading: Boolean = false,
    val recentCheckInsFailed: Boolean = false,
    val checkInDetailId: String? = null,
    val checkInDetail: CachedResult<UnitInspectionRecord?>? = null,
    val checkInDetailLoading: Boolean = false,
    val checkInDetailFailed: Boolean = false,
    val saving: Boolean = false,
    val saveFailed: Boolean = false,
    val searchQuery: String = "",
    val searchPage: CachedResult<PigProfilePage>? = null,
    val searchLoading: Boolean = false,
    val searchFailed: Boolean = false,
    val pigDetailId: String? = null,
    val pigDetail: CachedResult<PigProfile?>? = null,
    val pigDetailLoading: Boolean = false,
    val pigDetailFailed: Boolean = false,
    val catalog: CachedResult<HealthReferenceCatalog>? = null,
    val catalogLoading: Boolean = false,
    val catalogFailed: Boolean = false,
    val penRoster: CachedResult<HomeUnitPenRoster>? = null,
    val penRosterLoading: Boolean = false,
    val penRosterFailed: Boolean = false,
    val penCode: String? = null,
    val penPage: CachedResult<PigProfilePage>? = null,
    val penLoading: Boolean = false,
    val penFailed: Boolean = false,
    val penDevices: CachedResult<List<DeviceInspection>>? = null,
    val penDevicesLoading: Boolean = false,
    val penDevicesFailed: Boolean = false,
    val faultDrafts: Map<String, DeviceFaultDraft> = emptyMap(),
    val faultDraftsLoading: Boolean = false,
    val faultDraftsLoadFailed: Boolean = false,
    val faultDraftSavedPens: Set<String> = emptySet(),
    val faultDraftSavingPens: Set<String> = emptySet(),
    val faultDraftSaveFailedPens: Set<String> = emptySet(),
    val penNoteDrafts: Map<String, PenNoteEditor> = emptyMap(),
    val penInventory: CachedResult<LocationInventorySnapshot>? = null,
    val penInventoryLoading: Boolean = false,
    val penInventoryFailed: Boolean = false,
    val penBatches: Map<String, CachedResult<ProductionBatch?>> = emptyMap(),
    val penBatchesLoading: Boolean = false,
    val penBatchesFailed: Boolean = false,
    val selectedPigs: Map<String, PigProfile> = emptyMap(),
    val treatmentValidationLoading: Boolean = false,
    val treatmentValidation: TreatmentSelectionReview? = null,
    val treatmentValidationProblem: TreatmentSelectionProblem? = null,
    val scannedPigs: List<ScannedPig> = emptyList(),
    val scanSerial: Long = 0,
    val scanPending: Int = 0,
    val scanProblem: ScanProblem? = null,
)

enum class TreatmentSelectionProblem { OFFLINE, FAILED }
enum class TreatmentExclusionReason { MISSING, MOVED, INACTIVE }
data class TreatmentSelectionExclusion(val pig: PigProfile, val reason: TreatmentExclusionReason)
data class TreatmentSelectionReview(val eligible: List<PigProfile>,
    val excluded: List<TreatmentSelectionExclusion>)

/** A missing server row is different from a pig that moved or left the active herd. */
internal fun reviewTreatmentSelection(selected: List<PigProfile>, latest: Map<String, PigProfile>,
    unit: FarmUnit): TreatmentSelectionReview {
    val eligible = mutableListOf<PigProfile>()
    val excluded = mutableListOf<TreatmentSelectionExclusion>()
    selected.forEach { snapshot ->
        val current = latest[snapshot.id]
        when {
            current == null -> excluded += TreatmentSelectionExclusion(snapshot, TreatmentExclusionReason.MISSING)
            current.lifecycle != "ACTIVE" -> excluded += TreatmentSelectionExclusion(snapshot, TreatmentExclusionReason.INACTIVE)
            current.farmId != unit.farmId || current.location?.unitId != unit.id ->
                excluded += TreatmentSelectionExclusion(snapshot, TreatmentExclusionReason.MOVED)
            else -> eligible += current
        }
    }
    return TreatmentSelectionReview(eligible, excluded)
}

/** One complete server page at a time: offline pages from different moments are never merged into a roster count. */
class InspectionWalkViewModel(private val profiles: PigProfileReads, private val gate: ScopeGate,
    private val checkIn: InspectionCheckInService? = null,
    private val onQueueChanged: () -> Unit = {},
    private val references: HealthReferenceReads? = null,
    private val history: UnitCheckInHistoryReads? = null,
    private val devices: DeviceInspectionReads? = null,
    private val recentCheckIns: RecentUnitCheckInsReads? = null,
    private val penRosters: HomeUnitPenRosterReads? = null,
    private val unitInspections: UnitInspectionReads? = null,
    private val locationInventory: LocationInventoryReads? = null,
    private val faultDraftStore: DeviceFaultDraftStore? = null,
    private val penNoteDraftStore: PenNoteDraftStore? = null,
    private val readBatch: (suspend (ScopeLease, String) -> CachedResult<ProductionBatch?>)? = null,
    private val pregnancyQuick:PregnancyQuickActions? = null,private val pregnancySync:PregnancyQuickSync? = null,private val onProductionSaved:()->Unit={},private val reEstrusQuick:ReEstrusQuickActions?=null,private val reEstrusSync:ReEstrusQuickSync?=null,private val estrusQuick:EstrusQuickActions?=null,private val estrusSync:EstrusQuickSync?=null,private val heatRecordReads:HeatRecordReads?=null,private val heatRecordActions:HeatRecordActions?=null,private val heatRecordSync:HeatRecordSync?=null,private val matingQuickReads:MatingQuickReads?=null,private val matingQuickActions:MatingQuickActions?=null,private val matingQuickSync:MatingQuickSync?=null,private val pregnantRecordReads:PregnantRecordReads?=null,private val pregnantRecordActions:PregnantRecordActions?=null,private val pregnantRecordSync:PregnantRecordSync?=null,private val abortionRecordReads:AbortionRecordReads?=null,private val abortionRecordActions:AbortionRecordActions?=null,private val farrowingQuickReads:FarrowingQuickReads?=null,private val farrowingQuickActions:FarrowingQuickActions?=null,private val farrowingQuickSync:FarrowingQuickSync?=null,private val farrowingEntryReads:FarrowingEntryReads?=null,private val farrowingEntryActions:FarrowingEntryActions?=null,private val farrowingEntrySync:FarrowingEntrySync?=null,private val pigletQuickReads:PigletQuickReads?=null,private val pigletQuickActions:PigletQuickActions?=null,private val pigletQuickSync:PigletQuickSync?=null,private val abortionRecordSync:AbortionRecordSync?=null,private val postpartumQuickReads:PostpartumQuickReads?=null,private val postpartumQuickActions:PostpartumQuickActions?=null,private val postpartumQuickSync:PostpartumQuickSync?=null,private val weaningQuickReads:WeaningQuickReads?=null,private val weaningQuickActions:WeaningQuickActions?=null,private val weaningQuickSync:WeaningQuickSync?=null,private val taskMarkReads:TaskMarkReads?=null,private val taskMarkActions:TaskMarkActions?=null,private val taskMarkSync:TaskMarkSync?=null,private val growingQuickReads:GrowingQuickReads?=null,private val growingQuickActions:GrowingQuickActions?=null,private val growingQuickSync:GrowingQuickSync?=null,private val batchMembershipReads:BatchMembershipReads?=null,private val batchMembershipActions:BatchMembershipActions?=null,private val batchMembershipSync:BatchMembershipSync?=null,private val pigIdentityReads:PigIdentityReads?=null,private val pigIdentityActions:PigIdentityActions?=null,private val pigIdentitySync:PigIdentitySync?=null,private val breederRoleReads:BreederRoleReads?=null,private val breederRoleActions:BreederRoleActions?=null,private val breederRoleSync:BreederRoleSync?=null,private val growingCompletionReads:GrowingCompletionReads?=null,private val growingCompletionActions:GrowingCompletionActions?=null,private val growingCompletionSync:GrowingCompletionSync?=null,private val scheduleGrowingCompletion:((ScopeLease)->Unit)?=null) : ViewModel() {
    suspend fun savePregnancyQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile,draft:PregnancyQuickDraft):PregnancyQuickResult {
        val lease=requireNotNull(state.value.lease)
        require(pig.location?.unitId==state.value.unit?.id)
        val actions=requireNotNull(pregnancyQuick)
        val id=actions.save(lease,pig,task,draft)
        try{pregnancySync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Durable record remains. */}
        runCatching{onQueueChanged()}
        return actions.result(lease,id).also{notifyPregnancySynced(it,pig)}
    }
    suspend fun loadPregnancyQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile):PregnancyQuickState {
        require(pig.location?.unitId==state.value.unit?.id)
        return requireNotNull(pregnancyQuick).state(requireNotNull(state.value.lease),task.id,pig.id).also{it.result?.let{result->notifyPregnancySynced(result,pig)}}
    }
    suspend fun cancelPregnancyQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile,id:String) {
        require(task.farmId==state.value.lease?.scope?.farmId&&pig.location?.unitId==state.value.unit?.id)
        requireNotNull(pregnancyQuick).cancel(requireNotNull(state.value.lease),task.id,pig.id,id)
        runCatching{onQueueChanged()}
    }
    suspend fun saveReEstrusQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile,draft:ReEstrusQuickDraft):ReEstrusQuickResult {
        val lease=requireNotNull(state.value.lease)
        require(pig.location?.unitId==state.value.unit?.id)
        val actions=requireNotNull(reEstrusQuick)
        val id=actions.save(lease,pig,task,draft)
        try{reEstrusSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Durable record remains. */}
        runCatching{onQueueChanged()}
        return actions.result(lease,id).also{notifyReEstrusSynced(it,pig)}
    }
    suspend fun loadReEstrusQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile):ReEstrusQuickState {
        require(pig.location?.unitId==state.value.unit?.id)
        return requireNotNull(reEstrusQuick).state(requireNotNull(state.value.lease),task.id,pig.id).also{it.result?.let{result->notifyReEstrusSynced(result,pig)}}
    }
    suspend fun cancelReEstrusQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile,id:String) {
        require(task.farmId==state.value.lease?.scope?.farmId&&pig.location?.unitId==state.value.unit?.id)
        requireNotNull(reEstrusQuick).cancel(requireNotNull(state.value.lease),task.id,pig.id,id)
        runCatching{onQueueChanged()}
    }
    suspend fun saveEstrusQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile,draft:EstrusQuickDraft):EstrusQuickResult {
        val lease=requireNotNull(state.value.lease)
        require(pig.location?.unitId==state.value.unit?.id)
        val actions=requireNotNull(estrusQuick)
        val id=actions.save(lease,pig,task,draft)
        try{estrusSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Durable record remains. */}
        runCatching{onQueueChanged()}
        return actions.result(lease,id).also{notifyEstrusSynced(it,pig)}
    }
    suspend fun loadEstrusQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile):EstrusQuickState {
        require(pig.location?.unitId==state.value.unit?.id)
        return requireNotNull(estrusQuick).state(requireNotNull(state.value.lease),task.id,pig.id).also{it.result?.let{result->notifyEstrusSynced(result,pig)}}
    }
    suspend fun cancelEstrusQuick(task:com.sentri.nativeapp.production.TaskMetadata,pig:PigProfile,id:String) {
        require(task.farmId==state.value.lease?.scope?.farmId&&pig.location?.unitId==state.value.unit?.id)
        requireNotNull(estrusQuick).cancel(requireNotNull(state.value.lease),task.id,pig.id,id)
        runCatching{onQueueChanged()}
    }
    suspend fun loadHeatRecordContext(pigId:String):HeatRecordContext = requireNotNull(heatRecordReads).context(requireNotNull(state.value.lease),pigId)
    suspend fun loadHeatRecordBatches(offset:Int):com.sentri.nativeapp.production.BatchPage = requireNotNull(heatRecordReads).batches(requireNotNull(state.value.lease),offset)
    suspend fun saveHeatRecord(context:HeatRecordContext,draft:HeatRecordDraft):HeatRecordResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease)
        val actions=requireNotNull(heatRecordActions)
        val saved=actions.save(lease,context,draft)
        try{heatRecordSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* The intent is durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.load(lease,context.pig.id,saved.operationId)).also{notifyHeatRecordSynced(it)}
    }
    suspend fun loadHeatRecord(pigId:String,id:String?):HeatRecordResult? =
        requireNotNull(heatRecordActions).load(requireNotNull(state.value.lease),pigId,id).also{it?.let(::notifyHeatRecordSynced)}
    suspend fun cancelHeatRecord(pigId:String,id:String) {
        requireNotNull(heatRecordActions).cancel(requireNotNull(state.value.lease),pigId,id)
        runCatching{onQueueChanged()}
    }
    private fun notifyHeatRecordSynced(result:HeatRecordResult) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    suspend fun loadMatingContext(taskId:String,pigId:String):MatingQuickContext = requireNotNull(matingQuickReads).context(requireNotNull(state.value.lease),taskId,pigId)
    suspend fun findMatingBoar(code:String):PigProfile? = profiles.exactEarCode(requireNotNull(state.value.lease),code).value.singleOrNull{matingBoarEligible(it)}
    suspend fun loadMatingBoars(offset:Int):com.sentri.nativeapp.pigs.PigProfilePage = requireNotNull(matingQuickReads).boars(requireNotNull(state.value.lease),offset)
    suspend fun saveMatingQuick(context:MatingQuickContext,draft:MatingQuickDraft):MatingQuickResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease)
        val actions=requireNotNull(matingQuickActions)
        val saved=actions.save(lease,context,draft)
        try{matingQuickSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Durable intent remains. */}
        runCatching{onQueueChanged()}
        return actions.records(lease,context.task.id,context.pig.id).single{it.operationId==saved.operationId}.also{notifyMatingSynced(it)}
    }
    suspend fun loadMatingRecords(taskId:String,pigId:String):List<MatingQuickResult> =
        requireNotNull(matingQuickActions).records(requireNotNull(state.value.lease),taskId,pigId).also{rows->rows.lastOrNull{it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED}?.let(::notifyMatingSynced)}
    suspend fun cancelMatingQuick(taskId:String,pigId:String,id:String) {
        requireNotNull(matingQuickActions).cancel(requireNotNull(state.value.lease),taskId,pigId,id)
        runCatching{onQueueChanged()}
    }
    private fun notifyMatingSynced(result:MatingQuickResult) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    suspend fun loadPregnantRecordContext(pigId:String):PregnantRecordContext = requireNotNull(pregnantRecordReads).context(requireNotNull(state.value.lease),pigId)
    suspend fun loadPregnantRecordBatches(offset:Int):com.sentri.nativeapp.production.BatchPage = requireNotNull(pregnantRecordReads).batches(requireNotNull(state.value.lease),offset)
    suspend fun savePregnantRecord(context:PregnantRecordContext,draft:PregnantRecordDraft):PregnantRecordResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease)
        val actions=requireNotNull(pregnantRecordActions)
        val saved=actions.save(lease,context,draft)
        try{pregnantRecordSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Durable intent remains. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.load(lease,context.pig.id,saved.operationId)).also{notifyPregnantRecordSynced(it)}
    }
    suspend fun loadPregnantRecord(pigId:String,id:String?):PregnantRecordResult? =
        requireNotNull(pregnantRecordActions).load(requireNotNull(state.value.lease),pigId,id).also{it?.let(::notifyPregnantRecordSynced)}
    suspend fun cancelPregnantRecord(pigId:String,id:String) {
        requireNotNull(pregnantRecordActions).cancel(requireNotNull(state.value.lease),pigId,id)
        runCatching{onQueueChanged()}
    }
    private fun notifyPregnantRecordSynced(result:PregnantRecordResult) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    suspend fun loadAbortionRecordContext(pigId:String):AbortionRecordContext =
        requireNotNull(abortionRecordReads).context(requireNotNull(state.value.lease),pigId)
    suspend fun saveAbortionRecord(context:AbortionRecordContext,draft:AbortionRecordDraft):AbortionRecordResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(abortionRecordActions)
        val saved=actions.save(lease,context,draft)
        try{abortionRecordSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Event remains durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.load(lease,context.pig.id,saved.operationId)).also(::notifyAbortionSynced)
    }
    suspend fun loadAbortionRecord(pigId:String,id:String?):AbortionRecordResult? =
        requireNotNull(abortionRecordActions).load(requireNotNull(state.value.lease),pigId,id).also{it?.let(::notifyAbortionSynced)}
    suspend fun cancelAbortionRecord(pigId:String,id:String) {
        requireNotNull(abortionRecordActions).cancel(requireNotNull(state.value.lease),pigId,id)
        runCatching{onQueueChanged()}
    }
    suspend fun loadFarrowingContext(taskId:String,pigId:String):FarrowingQuickContext =
        requireNotNull(farrowingQuickReads).context(requireNotNull(state.value.lease),taskId,pigId)
    suspend fun saveFarrowingQuick(context:FarrowingQuickContext,draft:FarrowingQuickDraft):FarrowingQuickResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(farrowingQuickActions)
        val saved=actions.save(lease,context,draft)
        try{farrowingQuickSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Durable record remains. */}
        runCatching{onQueueChanged()}
        return actions.records(lease,context.task.id,context.pig.id).single{it.operationId==saved.operationId}.also{notifyFarrowingSynced(it)}
    }
    suspend fun loadFarrowingRecords(taskId:String,pigId:String):List<FarrowingQuickResult> =
        requireNotNull(farrowingQuickActions).records(requireNotNull(state.value.lease),taskId,pigId).also{rows->rows.lastOrNull{it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED}?.let(::notifyFarrowingSynced)}
    suspend fun cancelFarrowingQuick(taskId:String,pigId:String,id:String) {
        requireNotNull(farrowingQuickActions).cancel(requireNotNull(state.value.lease),taskId,pigId,id)
        runCatching{onQueueChanged()}
    }
    private fun notifyFarrowingSynced(result:FarrowingQuickResult) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    suspend fun loadFarrowingEntryContext(pigId:String):FarrowingEntryContext =
        requireNotNull(farrowingEntryReads).context(requireNotNull(state.value.lease),pigId)
    suspend fun loadFarrowingEntryBatches(offset:Int):com.sentri.nativeapp.production.BatchPage =
        requireNotNull(farrowingEntryReads).batches(requireNotNull(state.value.lease),offset)
    suspend fun loadFarrowingEntrySelection(input:JoinFarrowingBatchInput):FarrowingEntrySelection =
        requireNotNull(farrowingEntryReads).selection(requireNotNull(state.value.lease),input)
    suspend fun saveFarrowingEntry(context:FarrowingEntryContext,draft:FarrowingEntryDraft):FarrowingEntryResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(farrowingEntryActions)
        val saved=actions.save(lease,context,draft)
        try{farrowingEntrySync?.sync(lease);farrowingQuickSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Both intentions remain durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.load(lease,context.pig.id,saved.joinOperationId)).also(::notifyFarrowingEntrySynced)
    }
    suspend fun loadFarrowingEntry(pigId:String,id:String?):FarrowingEntryResult? =
        requireNotNull(farrowingEntryActions).load(requireNotNull(state.value.lease),pigId,id).also{it?.let(::notifyFarrowingEntrySynced)}
    suspend fun cancelFarrowingEntry(pigId:String,id:String) {
        requireNotNull(farrowingEntryActions).cancel(requireNotNull(state.value.lease),pigId,id)
        runCatching{onQueueChanged()}
    }
    private fun notifyFarrowingEntrySynced(result:FarrowingEntryResult) {
        val ids=listOfNotNull(result.joinOperationId.takeIf{result.joinStatus==com.sentri.nativeapp.offline.CommandStatus.SYNCED},result.recordOperationId.takeIf{result.recordStatus==com.sentri.nativeapp.offline.CommandStatus.SYNCED})
        if(ids.map{notifiedProduction.add(it)}.any{it}) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    suspend fun loadPigIdentity(pig:String):PigIdentityContext=requireNotNull(pigIdentityReads).context(requireNotNull(state.value.lease),pig)
    suspend fun savePigIdentity(context:PigIdentityContext,next:PigIdentityNumbers):PigIdentityResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(pigIdentityActions)
        actions.save(lease,context,next)
        try{pigIdentitySync?.sync(lease)}catch(c:kotlinx.coroutines.CancellationException){throw c}catch(_:Exception){/* Identity edit remains durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.record(lease,context.pig.id)).also{notifyIdentitySynced(it)}
    }
    suspend fun pigIdentityRecord(pig:String):PigIdentityResult?=requireNotNull(pigIdentityActions).record(requireNotNull(state.value.lease),pig)?.also{notifyIdentitySynced(it)}
    private fun notifyIdentitySynced(result:PigIdentityResult){
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED)notifyPigProductionSynced(result.operationId,result.input.before.pigId)
    }
    private fun notifyPigProductionSynced(id:String,pig:String){
        if(notifiedProduction.add(id)){
            if(state.value.pigDetailId==pig)openPigDetail(pig)
            refresh();if(state.value.penCode!=null)loadPen(state.value.penPage?.value?.request?.offset?:0)
            val lease=state.value.lease
            if(lease!=null)viewModelScope.launch {
                try{val result=profiles.detail(lease,pig);gate.check(lease);val fresh=requireNotNull(result.value)
                    require(result.source==DataSource.NETWORK)
                    if(state.value.lease==lease){val current=state.value
                        mutable.value=current.copy(selectedPigs=if(fresh.id in current.selectedPigs)current.selectedPigs+(fresh.id to fresh)else current.selectedPigs,
                            scannedPigs=current.scannedPigs.map{if(it.pig.id==fresh.id)it.copy(pig=fresh,source=DataSource.NETWORK)else it})
                    }
                }catch(c:kotlinx.coroutines.CancellationException){throw c}catch(_:Exception){/* The authoritative form read remains available. */}
            }
            onProductionSaved()
        }
    }
    suspend fun refreshProductionResults(){
        val current=state.value;val lease=current.lease?:return;val unit=current.unit?:return
        val visible=buildSet{addAll(current.page?.value?.pigs.orEmpty().map{it.id});addAll(current.penPage?.value?.pigs.orEmpty().map{it.id});addAll(current.selectedPigs.keys);addAll(current.scannedPigs.map{it.pig.id});current.pigDetailId?.let(::add)}
        if(visible.isEmpty())return
        try{
            val ended=growingCompletionActions?.completed(lease,unit.id,visible).orEmpty()
            if(state.value.lease!=lease||state.value.unit?.id!=unit.id)return
            if(ended.map{notifiedProduction.add(it.operationId)}.any{it})onProductionSaved()
            val changed=batchMembershipActions?.completed(lease,unit.id,visible).orEmpty().map{it.operationId to it.input.before.pigId}+pigIdentityActions?.completed(lease,unit.id,visible).orEmpty().map{it.operationId to it.input.before.pigId}+
                breederRoleActions?.completed(lease,unit.id,visible).orEmpty().map{it.operationId to it.input.before.pigId}
            if(state.value.lease!=lease||state.value.unit?.id!=unit.id)return
            changed.filter{it.first !in notifiedProduction}.groupBy{it.second}.values.forEach{rows->
                rows.dropLast(1).forEach{notifiedProduction.add(it.first)}
                rows.last().let{notifyPigProductionSynced(it.first,it.second)}
            }
        }catch(c:kotlinx.coroutines.CancellationException){throw c}catch(_:Exception){/* A local queue read cannot discard the current roster. */}
    }
    suspend fun loadBreederRole(pig:String):BreederRoleContext=requireNotNull(breederRoleReads).context(requireNotNull(state.value.lease),pig)
    suspend fun saveBreederRole(context:BreederRoleContext,sex:com.sentri.nativeapp.production.PigletSex?):BreederRoleResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(breederRoleActions)
        actions.save(lease,context,sex)
        try{pigIdentitySync?.sync(lease);breederRoleSync?.sync(lease)}catch(c:kotlinx.coroutines.CancellationException){throw c}catch(_:Exception){/* Role change remains durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.record(lease,context.pig.id)).also{if(it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED)notifyPigProductionSynced(it.operationId,it.input.before.pigId)}
    }
    suspend fun breederRoleRecord(pig:String):BreederRoleResult?=requireNotNull(breederRoleActions).record(requireNotNull(state.value.lease),pig)?.also{if(it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED)notifyPigProductionSynced(it.operationId,it.input.before.pigId)}
    suspend fun cancelBreederRole(pig:String,id:String){requireNotNull(breederRoleActions).cancel(requireNotNull(state.value.lease),pig,id);runCatching{onQueueChanged()}}
    suspend fun cancelPigIdentity(pig:String,id:String){requireNotNull(pigIdentityActions).cancel(requireNotNull(state.value.lease),pig,id);runCatching{onQueueChanged()}}
    suspend fun loadBatchMembership(pig:String):BatchMembershipContext=requireNotNull(batchMembershipReads).context(requireNotNull(state.value.lease),pig)
    suspend fun saveBatchMembership(shown:BatchMembershipContext,target:com.sentri.nativeapp.production.ProductionBatch,removing:Boolean):BatchMembershipResult {
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(batchMembershipActions)
        val saved=actions.save(lease,shown,target,removing)
        try{batchMembershipSync?.sync(lease)}catch(c:kotlinx.coroutines.CancellationException){throw c}catch(_:Exception){/* Durable membership intent. */}
        return (actions.record(lease,shown.pig.id)?:saved).also{if(it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED)notifyPigProductionSynced(it.operationId,it.input.before.pigId)}
    }
    suspend fun batchMembershipRecord(pig:String):BatchMembershipResult?=requireNotNull(batchMembershipActions).record(requireNotNull(state.value.lease),pig)?.also{if(it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED)notifyPigProductionSynced(it.operationId,it.input.before.pigId)}
    suspend fun cancelBatchMembership(pig:String,id:String){requireNotNull(batchMembershipActions).cancel(requireNotNull(state.value.lease),pig,id);runCatching{onQueueChanged()}}
    suspend fun batchMembershipCandidates(offset:Int):com.sentri.nativeapp.production.BatchPage=requireNotNull(batchMembershipReads).candidates(requireNotNull(state.value.lease),offset)
    suspend fun lookupPigletTag(code:String):PigletTagAvailability {
        val lease=requireNotNull(state.value.lease);require(pigletMatchCode(code)!=null)
        return try{val result=profiles.exactEarCode(lease,code);gate.check(lease)
            if(result.source!=DataSource.NETWORK)PigletTagAvailability.UNVERIFIED else if(result.value.isEmpty())PigletTagAvailability.AVAILABLE else PigletTagAvailability.IN_USE
        }catch(c:kotlinx.coroutines.CancellationException){throw c}
        catch(_:com.sentri.nativeapp.network.ApiFailure.Network){PigletTagAvailability.UNVERIFIED}
        catch(_:com.sentri.nativeapp.auth.AuthUnavailable){PigletTagAvailability.UNVERIFIED}
        catch(_:com.sentri.nativeapp.pigs.CacheMiss){PigletTagAvailability.UNVERIFIED}
    }
    suspend fun loadGrowingCompletion(task:String):GrowingCompletionContext=requireNotNull(growingCompletionReads).context(requireNotNull(state.value.lease),task)
    suspend fun submitGrowingCompletion(shown:GrowingCompletionContext):GrowingCompletionResult {
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(growingCompletionActions)
        val saved=actions.prepare(lease,shown)
        try{growingCompletionSync?.sendConfirmed(lease,saved.operationId)}
        finally{runCatching{scheduleGrowingCompletion?.invoke(lease)};runCatching{onQueueChanged()}}
        return requireNotNull(actions.record(lease,shown.task.id)).also{if(it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(it.operationId))onProductionSaved()}
    }
    suspend fun growingCompletionRecord(task:String):GrowingCompletionResult?=requireNotNull(growingCompletionActions).record(requireNotNull(state.value.lease),task)?.also{if(it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(it.operationId))onProductionSaved()}
    suspend fun cancelGrowingCompletion(task:String,id:String){requireNotNull(growingCompletionActions).cancel(requireNotNull(state.value.lease),task,id);runCatching{onQueueChanged()}}
    suspend fun loadGrowingContext(task:String,pig:String):GrowingQuickContext=requireNotNull(growingQuickReads).context(requireNotNull(state.value.lease),task,pig)
    suspend fun saveGrowingQuick(context:GrowingQuickContext,value:com.sentri.nativeapp.production.GrowingAssessment,confirmed:Boolean):GrowingQuickResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(growingQuickActions)
        actions.save(lease,context,value,confirmed)
        try{growingQuickSync?.sync(lease)}catch(c:kotlinx.coroutines.CancellationException){throw c}catch(_:Exception){/* Pen report remains durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.record(lease,context.task.id,requireNotNull(context.location))).also{if(it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED)onProductionSaved()}
    }
    suspend fun growingRecord(task:String,location:String):GrowingQuickResult?=requireNotNull(growingQuickActions).record(requireNotNull(state.value.lease),task,location)
    suspend fun cancelGrowingRecord(id:String){requireNotNull(growingQuickActions).cancel(requireNotNull(state.value.lease),id);runCatching{onQueueChanged()}}
    suspend fun loadTaskMark(task:String,pig:String):TaskMarkContext=requireNotNull(taskMarkReads).context(requireNotNull(state.value.lease),task,pig)
    suspend fun saveTaskMark(context:TaskMarkContext,text:String?):TaskMarkResult {
        require(context.pig.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(taskMarkActions)
        actions.save(lease,context,text)
        try{taskMarkSync?.sync(lease)}catch(c:kotlinx.coroutines.CancellationException){throw c}catch(_:Exception){/* Durable mark remains. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.record(lease,context.task.id,context.pig.id)).also{if(it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED)onProductionSaved()}
    }
    suspend fun taskMarkRecord(task:String,pig:String):TaskMarkResult?=requireNotNull(taskMarkActions).record(requireNotNull(state.value.lease),task,pig)
    suspend fun cancelTaskMark(task:String,pig:String,id:String){requireNotNull(taskMarkActions).cancel(requireNotNull(state.value.lease),task,pig,id);runCatching{onQueueChanged()}}
    suspend fun loadWeaningContext(taskId:String,pigId:String):WeaningQuickContext = requireNotNull(weaningQuickReads).context(requireNotNull(state.value.lease),taskId,pigId)
    suspend fun executeWean(context:WeaningQuickContext,draft:WeaningQuickDraft):WeaningQuickResult {
        require(context.row?.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(weaningQuickActions)
        actions.save(lease,context,draft,execute=true)
        try{weaningQuickSync?.sync(lease)}catch(c:kotlinx.coroutines.CancellationException){throw c}catch(_:Exception){/* Execution remains durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.record(lease,context.task.id,context.pig.id,execute=true)).also(::notifyWeaningSynced)
    }
    suspend fun loadWeanExecution(task:String,pig:String):WeaningQuickResult?=requireNotNull(weaningQuickActions).record(requireNotNull(state.value.lease),task,pig,execute=true)
        .also{it?.let(::notifyWeaningSynced)}
    suspend fun saveWeaningQuick(context:WeaningQuickContext,draft:WeaningQuickDraft):WeaningQuickResult {
        require(context.row?.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(weaningQuickActions)
        actions.save(lease,context,draft)
        try{weaningQuickSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Original record remains durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.record(lease,context.task.id,context.pig.id)).also(::notifyWeaningSynced)
    }
    suspend fun loadWeaningRecord(taskId:String,pigId:String):WeaningQuickResult? = requireNotNull(weaningQuickActions).record(requireNotNull(state.value.lease),taskId,pigId)
        .also{it?.let(::notifyWeaningSynced)}
    suspend fun cancelWeaningQuick(taskId:String,pigId:String,id:String) {
        requireNotNull(weaningQuickActions).cancel(requireNotNull(state.value.lease),taskId,pigId,id);runCatching{onQueueChanged()}
    }
    private fun notifyWeaningSynced(result:WeaningQuickResult) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    suspend fun loadPostpartumContext(taskId:String,pigId:String):PostpartumQuickContext = requireNotNull(postpartumQuickReads).context(requireNotNull(state.value.lease),taskId,pigId)
    suspend fun savePostpartumQuick(context:PostpartumQuickContext,draft:PostpartumQuickDraft):PostpartumQuickResult {
        require(context.row?.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(postpartumQuickActions)
        actions.save(lease,context,draft)
        try{postpartumQuickSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Original check remains durable. */}
        runCatching{onQueueChanged()}
        return requireNotNull(actions.record(lease,context.task.id,context.pig.id)).also(::notifyPostpartumSynced)
    }
    suspend fun loadPostpartumRecord(taskId:String,pigId:String):PostpartumQuickResult? = requireNotNull(postpartumQuickActions).record(requireNotNull(state.value.lease),taskId,pigId)
        .also{it?.let(::notifyPostpartumSynced)}
    suspend fun cancelPostpartumQuick(taskId:String,pigId:String,id:String) {
        requireNotNull(postpartumQuickActions).cancel(requireNotNull(state.value.lease),taskId,pigId,id);runCatching{onQueueChanged()}
    }
    private fun notifyPostpartumSynced(result:PostpartumQuickResult) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    suspend fun loadPigletContext(taskId:String,pigId:String):PigletQuickContext = requireNotNull(pigletQuickReads).context(requireNotNull(state.value.lease),taskId,pigId)
    suspend fun savePigletQuick(context:PigletQuickContext,draft:PigletQuickDraft):PigletQuickResult {
        require(context.row?.location?.unitId==state.value.unit?.id)
        val lease=requireNotNull(state.value.lease);val actions=requireNotNull(pigletQuickActions)
        val saved=actions.save(lease,context,draft)
        try{pigletQuickSync?.sync(lease)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Durable record remains. */}
        runCatching{onQueueChanged()}
        return actions.records(lease,context.task.id,context.pig.id).single{it.operationId==saved.operationId}.also(::notifyPigletSynced)
    }
    suspend fun loadPigletRecords(taskId:String,pigId:String):List<PigletQuickResult> = requireNotNull(pigletQuickActions).records(requireNotNull(state.value.lease),taskId,pigId)
        .also{rows->rows.filter{it.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED}.forEach(::notifyPigletSynced)}
    suspend fun cancelPigletQuick(taskId:String,pigId:String,id:String) {
        requireNotNull(pigletQuickActions).cancel(requireNotNull(state.value.lease),taskId,pigId,id);runCatching{onQueueChanged()}
    }
    private fun notifyPigletSynced(result:PigletQuickResult) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    private fun notifyAbortionSynced(result:AbortionRecordResult) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==result.input.pigId)openPigDetail(result.input.pigId)
            onProductionSaved()
        }
    }
    private val notifiedProduction=java.util.Collections.synchronizedSet(mutableSetOf<String>())
    private fun notifyPregnancySynced(result:PregnancyQuickResult,pig:PigProfile) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)){
            if(state.value.pigDetailId==pig.id)openPigDetail(pig.id)
            onProductionSaved()
        }
    }
    private fun notifyReEstrusSynced(result:ReEstrusQuickResult,pig:PigProfile) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==pig.id)openPigDetail(pig.id)
            onProductionSaved()
        }
    }
    private fun notifyEstrusSynced(result:EstrusQuickResult,pig:PigProfile) {
        if(result.status==com.sentri.nativeapp.offline.CommandStatus.SYNCED&&notifiedProduction.add(result.operationId)) {
            if(state.value.pigDetailId==pig.id)openPigDetail(pig.id)
            onProductionSaved()
        }
    }
    private val mutable = MutableStateFlow(InspectionWalkState())
    val state = mutable.asStateFlow()
    private var job: Job? = null
    private var searchJob: Job? = null
    private var pigJob: Job? = null
    private var treatmentValidationJob: Job? = null
    private var catalogJob: Job? = null
    private var penJob: Job? = null
    private var historyJob: Job? = null
    private var deviceJob: Job? = null
    private var recentJob: Job? = null
    private var penRosterJob: Job? = null
    private var penInventoryJob: Job? = null
    private var detailJob: Job? = null
    private var checkInOverviewJob: Job? = null
    private var completeRosterJob: Job? = null
    private var rosterWarmJob: Job? = null
    private var faultDraftLoadJob: Job? = null
    private var faultDraftSession = Any()
    private var penNoteSession = Any()
    private val penNoteLoads = mutableMapOf<String, Job>()
    private var scanSupervisor = SupervisorJob(viewModelScope.coroutineContext[Job])

    /** Warm only the selected unit's local roster; never fetch or start a walk in the background. */
    fun prefetchLocalRoster(lease: ScopeLease, unit: FarmUnit) {
        try { gate.check(lease) } catch (_: RequestContextChanged) { return }
        if (profiles.peekUnitRoster(lease, unit.id) != null) return
        rosterWarmJob?.cancel()
        rosterWarmJob = viewModelScope.launch {
            try { profiles.completeUnitRoster(lease, unit.id, cacheOnly = true) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { /* Missing/corrupt local data is handled when the walk is opened. */ }
        }
    }

    private fun firstRosterPage(roster: CachedResult<UnitPigProfileRoster>, unitId: String): CachedResult<PigProfilePage> {
        val request = PigProfileRequest(PigFilter(pageSize = 100), lifecycles = setOf(PigLifecycle.ACTIVE),
            order = PigProfileOrder.LOCATION_IDENTITY, unitId = unitId)
        return CachedResult(PigProfilePage(request, roster.value.pigs.take(100), roster.value.total),
            roster.source, roster.fetchedAt, roster.refreshFailure)
    }

    fun open(lease: ScopeLease, unit: FarmUnit) {
        try { gate.check(lease) } catch (_: RequestContextChanged) { clear(); return }
        // Opening the same retained walk is navigation, not a new inspection or lens reset.
        if (state.value.lease == lease && state.value.unit?.id == unit.id) return
        job?.cancel()
        searchJob?.cancel()
        pigJob?.cancel()
        treatmentValidationJob?.cancel()
        catalogJob?.cancel()
        penJob?.cancel()
        historyJob?.cancel()
        deviceJob?.cancel()
        recentJob?.cancel()
        penRosterJob?.cancel()
        penInventoryJob?.cancel()
        detailJob?.cancel()
        checkInOverviewJob?.cancel()
        completeRosterJob?.cancel()
        scanSupervisor.cancel()
        scanSupervisor = SupervisorJob(viewModelScope.coroutineContext[Job])
        faultDraftSession = Any()
        penNoteSession = Any()
        penNoteLoads.values.forEach { it.cancel() }
        penNoteLoads.clear()
        val localRoster = profiles.peekUnitRoster(lease, unit.id)
        mutable.value = InspectionWalkState(lease, unit, completeRoster = localRoster,
            page = localRoster?.let { firstRosterPage(it, unit.id) }, completeRosterLoading = localRoster == null)
        loadFaultDrafts()
        loadCompleteRoster()
        loadLatestCheckIn()
        refreshCheckIn()
    }

    fun clear() {
        rosterWarmJob?.cancel()
        penNoteSession = Any()
        penNoteLoads.values.forEach { it.cancel() }
        penNoteLoads.clear()
        faultDraftSession = Any()
        faultDraftLoadJob?.cancel()
        job?.cancel()
        searchJob?.cancel()
        pigJob?.cancel()
        treatmentValidationJob?.cancel()
        catalogJob?.cancel()
        penJob?.cancel()
        historyJob?.cancel()
        deviceJob?.cancel()
        recentJob?.cancel()
        penRosterJob?.cancel()
        penInventoryJob?.cancel()
        detailJob?.cancel()
        checkInOverviewJob?.cancel()
        completeRosterJob?.cancel()
        scanSupervisor.cancel()
        scanSupervisor = SupervisorJob(viewModelScope.coroutineContext[Job])
        mutable.value = InspectionWalkState()
    }

    fun refresh() {
        loadCompleteRoster()
        if (state.value.penRoster != null || state.value.penRosterLoading || state.value.penRosterFailed)
            loadPenRoster()
        loadLatestCheckIn()
    }

    fun selectLens(lens: InspectionLens) {
        if (state.value.lens == lens) return
        mutable.value = state.value.copy(lens = lens)
        if (lens == InspectionLens.HEALTH && state.value.completeRoster == null && !state.value.completeRosterLoading) loadCompleteRoster()
    }

    fun retryHealthLens() = loadCompleteRoster()

    fun prepareFilters() {
        if (state.value.completeRoster == null && !state.value.completeRosterLoading) loadCompleteRoster()
    }

    fun applyFilters(stage: String?, condition: String?, batch: String? = null, care: String? = null) {
        require(care == null || care in setOf("none", "monitor", "treat", "hospital"))
        if ((stage != null || condition != null || batch != null || care != null) && state.value.completeRoster == null) return
        mutable.value = state.value.copy(stageFilter = stage, conditionFilter = condition, batchFilter = batch, careFilter = care)
    }

    private fun loadCompleteRoster() {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        completeRosterJob?.cancel()
        mutable.value = state.value.copy(completeRosterLoading = state.value.completeRoster == null, completeRosterFailed = false)
        completeRosterJob = viewModelScope.launch {
            try {
                cacheFirstRead({ cached -> profiles.completeUnitRoster(lease, unit.id, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(completeRoster = result, page = firstRosterPage(result, unit.id), loading = false,
                        completeRosterLoading = false, completeRosterFailed = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: RequestContextChanged) {
                if (state.value.lease == lease) clear()
            }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(completeRosterLoading = false,
                        completeRosterFailed = true)
            }
        }
    }

    internal suspend fun readPigFeed(lease: ScopeLease, pig: String, cached: Boolean) = profiles.feedOverride(lease, pig, cached).value

    internal suspend fun careMarks(lease: ScopeLease, units: List<String>, cached: Boolean) = profiles.careMarks(lease, units, cached)
    internal suspend fun markedProfiles(lease: ScopeLease, ids: List<String>, cached: Boolean) =
        profiles.page(lease, PigProfileRequest(PigFilter(pageSize = 100), ids.toSet(), lifecycles = setOf(PigLifecycle.ACTIVE)), cached).value.pigs
    internal suspend fun directorySearch(lease: ScopeLease, query: String, offset: Int, cached: Boolean) =
        profiles.searchActiveFarmPigs(lease, query, offset, cached).value

    fun openPenMap() = loadPenRoster()

    private fun loadPenRoster() {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val reader = penRosters ?: return
        penRosterJob?.cancel()
        mutable.value = state.value.copy(penRosterLoading = state.value.penRoster == null, penRosterFailed = false)
        penRosterJob = viewModelScope.launch {
            try {
                cacheFirstRead({ cached -> reader.current(lease, unit.id, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id) {
                    mutable.value = state.value.copy(penRoster = result, penRosterLoading = false)
                    if (state.value.penCode in result.value.registeredPens.orEmpty().map { it.code })
                        loadPenInventory()
                }
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: RequestContextChanged) {
                if (state.value.lease == lease) clear()
            }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(penRosterLoading = false, penRosterFailed = true)
            }
        }
    }

    fun openCheckInHistory() {
        refreshCheckIn()
        loadRecentCheckIns(0)
    }
    fun openCheckInDetail(id: String) {
        if (state.value.recentCheckIns?.value?.entries?.none { it.id == id } != false) return
        loadCheckInDetail(id)
    }
    fun refreshCheckInDetail() { state.value.checkInDetailId?.let(::loadCheckInDetail) }
    fun closeCheckInDetail() {
        detailJob?.cancel()
        mutable.value = state.value.copy(checkInDetailId = null, checkInDetail = null,
            checkInDetailLoading = false, checkInDetailFailed = false)
    }
    private fun loadCheckInDetail(id: String) {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val reader = unitInspections ?: return
        detailJob?.cancel()
        mutable.value = state.value.copy(checkInDetailId = id,
            checkInDetail = state.value.checkInDetail.takeIf { state.value.checkInDetailId == id },
            checkInDetailLoading = state.value.checkInDetailId != id || state.value.checkInDetail == null, checkInDetailFailed = false)
        detailJob = viewModelScope.launch {
            try {
                cacheFirstRead({ cached -> reader.byId(lease, unit.locationCode, id, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.checkInDetailId == id)
                    mutable.value = state.value.copy(checkInDetail = result,
                        checkInDetailLoading = false, checkInDetailFailed = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: RequestContextChanged) {
                if (state.value.lease == lease) clear()
            }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.checkInDetailId == id)
                    mutable.value = state.value.copy(checkInDetailLoading = false, checkInDetailFailed = true)
            }
        }
    }
    fun refreshCheckInHistory() {
        refreshCheckIn()
        loadRecentCheckIns(state.value.recentCheckIns?.value?.offset ?: 0)
    }
    fun nextCheckInHistory() {
        val page = state.value.recentCheckIns?.value ?: return
        if (page.hasMore) loadRecentCheckIns(page.offset + RecentUnitCheckInsReads.PAGE_SIZE)
    }
    fun previousCheckInHistory() {
        val page = state.value.recentCheckIns?.value ?: return
        if (page.offset > 0) loadRecentCheckIns(page.offset - RecentUnitCheckInsReads.PAGE_SIZE)
    }

    private fun loadRecentCheckIns(offset: Int) {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val reader = recentCheckIns ?: return
        recentJob?.cancel()
        mutable.value = state.value.copy(recentCheckInsLoading = state.value.recentCheckIns == null, recentCheckInsFailed = false)
        recentJob = viewModelScope.launch {
            try {
                cacheFirstRead({ cached -> reader.page(lease, unit.locationCode, offset, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(recentCheckIns = result,
                        recentCheckInsLoading = false, recentCheckInsFailed = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(recentCheckInsLoading = false, recentCheckInsFailed = true)
            }
        }
    }

    private fun loadLatestCheckIn() {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val reader = history ?: return
        historyJob?.cancel()
        mutable.value = state.value.copy(latestCheckInLoading = state.value.latestCheckIn == null, latestCheckInFailed = false)
        historyJob = viewModelScope.launch {
            try {
                cacheFirstRead({ cached -> reader.latest(lease, unit.locationCode, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(latestCheckIn = result,
                        latestCheckInLoading = false, latestCheckInFailed = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(latestCheckInLoading = false, latestCheckInFailed = true)
            }
        }
    }

    /** A farm-checked profile supplied by another feature is not necessarily in the active unit roster. */
    fun beginProfile(lease: ScopeLease, unit: FarmUnit, pig: PigProfile): Boolean {
        try { gate.check(lease) } catch (_: RequestContextChanged) { return false }
        if (unit.farmId != lease.scope.farmId || pig.farmId != lease.scope.farmId ||
            pig.lifecycle == "ACTIVE" && pig.location?.unitId != unit.id) return false
        open(lease, unit)
        if (state.value.lease != lease || state.value.unit?.id != unit.id) return false
        mutable.value = state.value.copy(pigDetailId = pig.id,
            pigDetail = CachedResult(pig, DataSource.CACHE, System.currentTimeMillis()),
            pigDetailLoading = false, pigDetailFailed = false)
        return true
    }

    fun openPigDetail(pigId: String) {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val healthVisible = visibleWalkPigs(state.value).orEmpty().any { it.id == pigId }
        if (state.value.page?.value?.pigs.orEmpty().none { it.id == pigId } &&
            state.value.searchPage?.value?.pigs.orEmpty().none { it.id == pigId } &&
            state.value.penPage?.value?.pigs.orEmpty().none { it.id == pigId } &&
            state.value.scannedPigs.none { it.pig.id == pigId } && !healthVisible &&
            !(state.value.pigDetailId == pigId && state.value.pigDetail?.value?.id == pigId)) return
        pigJob?.cancel()
        mutable.value = state.value.copy(pigDetailId = pigId, pigDetail = state.value.pigDetail.takeIf { state.value.pigDetailId == pigId },
            pigDetailLoading = state.value.pigDetailId != pigId || state.value.pigDetail == null, pigDetailFailed = false)
        pigJob = viewModelScope.launch {
            try {
                cacheFirstRead({ cached -> profiles.detail(lease, pigId, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.pigDetailId == pigId)
                    mutable.value = state.value.copy(pigDetail = result, pigDetailLoading = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.pigDetailId == pigId)
                    mutable.value = state.value.copy(pigDetailLoading = false, pigDetailFailed = true)
            }
        }
    }

    fun openCatalog() {
        val lease = state.value.lease ?: return
        val reader = references ?: return
        catalogJob?.cancel()
        mutable.value = state.value.copy(catalogLoading = state.value.catalog == null, catalogFailed = false)
        catalogJob = viewModelScope.launch {
            try {
                cacheFirstRead({ cached -> reader.catalog(lease, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease)
                    mutable.value = state.value.copy(catalog = result, catalogLoading = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease)
                    mutable.value = state.value.copy(catalogLoading = false, catalogFailed = true)
            }
        }
    }

    fun updateFaultDraft(lease: ScopeLease, penCode: String, draft: DeviceFaultDraft) {
        val current = state.value
        if (current.lease != lease || current.unit?.farmId != lease.scope.farmId ||
            current.penCode != penCode || penCode.isBlank() || current.faultDraftsLoading ||
            current.faultDraftsLoadFailed || penCode in current.faultDraftSavingPens) return
        try { gate.check(lease) } catch (_: RequestContextChanged) { return }
        require(draft.photoUris.size <= 12 && draft.photoUris.distinct().size == draft.photoUris.size)
        require(draft.type == null || draft.type in setOf("Feed", "Water", "Other"))
        mutable.value = current.copy(faultDrafts = if (draft.empty) current.faultDrafts - penCode
            else current.faultDrafts + (penCode to draft),
            faultDraftSavedPens = current.faultDraftSavedPens - penCode,
            faultDraftSaveFailedPens = current.faultDraftSaveFailedPens - penCode)
        if (draft.empty) saveFaultDraft(lease, penCode)
    }

    fun loadFaultDrafts() {
        val store = faultDraftStore ?: return
        val session = faultDraftSession
        val current = state.value
        val lease = current.lease ?: return
        val unit = current.unit ?: return
        if (unit.farmId != lease.scope.farmId) return
        faultDraftLoadJob?.cancel()
        mutable.value = current.copy(faultDraftsLoading = true, faultDraftsLoadFailed = false)
        faultDraftLoadJob = viewModelScope.launch {
            try {
                gate.check(lease)
                val drafts = store.load(lease.scope, unit.id)
                gate.check(lease)
                if (faultDraftSession === session && state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(faultDrafts = drafts.drafts,
                        faultDraftSavedPens = drafts.drafts.keys - drafts.unavailablePhotoPens,
                        faultDraftSaveFailedPens = drafts.unavailablePhotoPens, faultDraftsLoading = false, faultDraftsLoadFailed = false)
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (faultDraftSession === session && state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(faultDraftsLoading = false, faultDraftsLoadFailed = true)
            }
        }
    }

    fun saveFaultDraft(lease: ScopeLease, penCode: String) {
        val store = faultDraftStore ?: return
        val session = faultDraftSession
        val current = state.value
        val unit = current.unit ?: return
        if (current.lease != lease || unit.farmId != lease.scope.farmId || current.penCode != penCode ||
            current.faultDraftsLoading || current.faultDraftsLoadFailed || penCode in current.faultDraftSavingPens) return
        try { gate.check(lease) } catch (_: RequestContextChanged) { return }
        val draft = current.faultDrafts[penCode] ?: DeviceFaultDraft()
        mutable.value = current.copy(faultDraftSavingPens = current.faultDraftSavingPens + penCode,
            faultDraftSaveFailedPens = current.faultDraftSaveFailedPens - penCode)
        viewModelScope.launch {
            try {
                gate.check(lease)
                val saved = store.save(lease.scope, unit.id, penCode, draft)
                gate.check(lease)
                if (faultDraftSession === session && state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(
                        faultDrafts = if (saved.empty) state.value.faultDrafts - penCode
                            else state.value.faultDrafts + (penCode to saved),
                        faultDraftSavingPens = state.value.faultDraftSavingPens - penCode,
                        faultDraftSavedPens = if (saved.empty) state.value.faultDraftSavedPens - penCode
                            else state.value.faultDraftSavedPens + penCode)
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (faultDraftSession === session && state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(faultDraftSavingPens = state.value.faultDraftSavingPens - penCode,
                        faultDraftSaveFailedPens = state.value.faultDraftSaveFailedPens + penCode)
            }
        }
    }

    fun openPenNoteDraft(lease: ScopeLease, penCode: String) {
        val store = penNoteDraftStore ?: return
        val unit = checkedPen(lease, penCode) ?: return
        val editor = state.value.penNoteDrafts[penCode] ?: PenNoteEditor()
        if (editor.loaded || editor.loading || editor.saving) return
        val session = penNoteSession
        setPenNoteEditor(penCode, editor.copy(loading = true, loadFailed = false))
        penNoteLoads[penCode]?.cancel()
        penNoteLoads[penCode] = viewModelScope.launch {
            try {
                val draft = store.read(lease, unit.id, penCode)
                gate.check(lease)
                if (session === penNoteSession && state.value.lease == lease && state.value.unit?.id == unit.id)
                    setPenNoteEditor(penCode, PenNoteEditor(draft?.text.orEmpty(), draft, loaded = true))
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (session === penNoteSession && state.value.lease == lease && state.value.unit?.id == unit.id)
                    setPenNoteEditor(penCode, editor.copy(loadFailed = true))
            }
        }
    }

    fun updatePenNoteDraft(lease: ScopeLease, penCode: String, text: String) {
        checkedPen(lease, penCode) ?: return
        val editor = state.value.penNoteDrafts[penCode] ?: return
        if (!editor.loaded || editor.loading || editor.saving) return
        setPenNoteEditor(penCode, editor.copy(text = text, saveFailed = false))
    }

    fun updatePenNoteDays(lease: ScopeLease, penCode: String, days: Int) {
        checkedPen(lease, penCode) ?: return
        val editor = state.value.penNoteDrafts[penCode] ?: return
        if (editor.loaded && !editor.loading && !editor.saving && days in 1..60)
            setPenNoteEditor(penCode, editor.copy(showDays = days, saveFailed = false))
    }

    fun savePenNoteDraft(lease: ScopeLease, penCode: String) = writePenNoteDraft(lease, penCode, clear = false)
    fun clearPenNoteDraft(lease: ScopeLease, penCode: String) = writePenNoteDraft(lease, penCode, clear = true)

    private fun writePenNoteDraft(lease: ScopeLease, penCode: String, clear: Boolean) {
        val store = penNoteDraftStore ?: return
        val unit = checkedPen(lease, penCode) ?: return
        val editor = state.value.penNoteDrafts[penCode] ?: return
        if (editor.loading || editor.saving || (!clear && (!editor.loaded || editor.text.isBlank()))) return
        val session = penNoteSession
        setPenNoteEditor(penCode, editor.copy(saving = true, saveFailed = false))
        viewModelScope.launch {
            try {
                val draft = store.write(lease, unit.id, penCode, if (clear) null else editor.text, editor.showDays)
                gate.check(lease)
                if (session === penNoteSession && state.value.lease == lease && state.value.unit?.id == unit.id)
                    setPenNoteEditor(penCode, PenNoteEditor(draft?.text.orEmpty(), draft, loaded = true))
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (session === penNoteSession && state.value.lease == lease && state.value.unit?.id == unit.id)
                    setPenNoteEditor(penCode, editor.copy(saveFailed = true))
            }
        }
    }

    private fun checkedPen(lease: ScopeLease, penCode: String): FarmUnit? {
        val current = state.value
        if (current.lease != lease || current.unit?.farmId != lease.scope.farmId ||
            current.penCode != penCode || penCode.isBlank()) return null
        return try { gate.check(lease); current.unit } catch (_: RequestContextChanged) { null }
    }

    private fun setPenNoteEditor(penCode: String, editor: PenNoteEditor) {
        mutable.value = state.value.copy(penNoteDrafts = state.value.penNoteDrafts + (penCode to editor))
    }

    fun openPen(penCode: String) {
        val healthVisible = visibleWalkPigs(state.value).orEmpty().any {
            it.location?.penLocation == penCode && it.location.unitId == state.value.unit?.id
        }
        if (penCode.isBlank() || state.value.page?.value?.pigs.orEmpty().none {
            it.location?.penLocation == penCode && it.location.unitId == state.value.unit?.id
        } && state.value.penRoster?.value?.pens.orEmpty().none { it.code == penCode } &&
            state.value.penRoster?.value?.registeredPens.orEmpty().none { it.code == penCode } &&
            !healthVisible) return
        showPen(penCode)
    }

    /** The Home stock reader validates the complete roster and its registered pen codes. */
    fun openPenFromStock(lease: ScopeLease, penCode: String,
        roster: com.sentri.nativeapp.home.HomeUnitPenRoster): Boolean {
        val current = state.value
        if (current.lease != lease || current.unit?.farmId != lease.scope.farmId) return false
        try { gate.check(lease) } catch (_: RequestContextChanged) { return false }
        if (penCode.isBlank() || current.unit?.id != roster.unitId ||
            roster.registeredPens?.any { it.code == penCode } != true) return false
        showPen(penCode)
        return true
    }

    /** Home maintenance already verified this open fault and its registered pen for the exact unit. */
    fun openFaultFromMaintenance(issue: DeviceInspection,
        maintenance: com.sentri.nativeapp.home.HomeUnitMaintenance): Boolean {
        val current = state.value
        if (issue.id.isBlank() || issue.penCode.isBlank() || issue.status != "Fault" ||
            current.lease == null || current.unit?.id != maintenance.unitId ||
            issue.farmId != current.lease.scope.farmId || issue.penCode !in maintenance.penCodes ||
            maintenance.records.none { it.id == issue.id && it == issue } || maintenance.records.any {
                it.farmId != current.lease.scope.farmId
            }) return false
        showPen(issue.penCode)
        return true
    }

    private fun showPen(penCode: String) {
        penJob?.cancel()
        penInventoryJob?.cancel()
        mutable.value = state.value.copy(penCode = penCode, penPage = state.value.penPage.takeIf { state.value.penCode == penCode },
            penLoading = false, penFailed = false, penDevices = null,
            penDevicesLoading = false, penDevicesFailed = false,
            penInventory = null, penInventoryLoading = false, penInventoryFailed = false,
            penBatches = emptyMap(), penBatchesLoading = false, penBatchesFailed = false)
        loadPen(0)
        loadPenDevices()
        if (state.value.penRoster?.value?.registeredPens?.any { it.code == penCode } == true)
            loadPenInventory()
        else loadPenRoster()
    }

    fun closePen() {
        penJob?.cancel()
        deviceJob?.cancel()
        penInventoryJob?.cancel()
        mutable.value = state.value.copy(penCode = null, penPage = null,
            penLoading = false, penFailed = false, penDevices = null,
            penDevicesLoading = false, penDevicesFailed = false,
            penInventory = null, penInventoryLoading = false, penInventoryFailed = false,
            penBatches = emptyMap(), penBatchesLoading = false, penBatchesFailed = false)
    }

    fun refreshPenInventory() = loadPenInventory()

    private fun loadPenInventory() {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val penCode = state.value.penCode ?: return
        val reader = locationInventory ?: return
        if (state.value.penRoster?.value?.registeredPens?.none { it.code == penCode } != false) return
        penInventoryJob?.cancel()
        mutable.value = state.value.copy(penInventoryLoading = state.value.penInventory == null, penInventoryFailed = false,
            penBatchesLoading = false, penBatchesFailed = false)
        penInventoryJob = viewModelScope.launch {
            fun current() = state.value.lease == lease && state.value.unit?.id == unit.id && state.value.penCode == penCode
            try {
                cacheFirstRead({ cached -> reader.current(lease, unit.id, penCode, cached) }) { result ->
                    gate.check(lease)
                    if (current()) mutable.value = state.value.copy(penInventory = result,
                        penInventoryLoading = false, penInventoryFailed = false)
                }
                if (!current()) return@launch
                val batchReader = readBatch ?: return@launch
                val ids = state.value.penInventory?.value?.nonIdentityByBatch?.keys.orEmpty().filterNotNull().sorted()
                mutable.value = state.value.copy(penBatchesLoading = ids.isNotEmpty())
                val batches = mutableMapOf<String, CachedResult<ProductionBatch?>>()
                var failed = false
                for (id in ids) {
                    try {
                        val batch = batchReader(lease, id)
                        currentCoroutineContext().ensureActive(); gate.check(lease)
                        batch.value?.let { require(it.id == id && it.farmId == lease.scope.farmId && it.serial.isNotBlank()) }
                        batches[id] = batch
                    } catch (cancelled: CancellationException) { throw cancelled }
                    catch (changed: RequestContextChanged) { throw changed }
                    catch (_: Exception) { failed = true }
                }
                gate.check(lease)
                if (current()) mutable.value = state.value.copy(penBatches = batches,
                    penBatchesLoading = false, penBatchesFailed = failed)
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: RequestContextChanged) { if (state.value.lease == lease) clear() }
            catch (_: Exception) {
                if (current()) mutable.value = state.value.copy(penInventoryLoading = false, penInventoryFailed = true)
            }
        }
    }

    fun beginSharedAction(lease: ScopeLease, unit: FarmUnit, pigs: List<PigProfile>): Boolean {
        try { gate.check(lease) } catch (_: RequestContextChanged) { return false }
        if (unit.farmId != lease.scope.farmId || pigs.isEmpty() || pigs.map { it.id }.distinct().size != pigs.size ||
            pigs.any { it.farmId != lease.scope.farmId || it.location?.unitId != unit.id || it.lifecycle != "ACTIVE" }) return false
        try { open(lease, unit) } catch (_: RequestContextChanged) { return false }
        if (state.value.lease != lease || state.value.unit?.id != unit.id) return false
        mutable.value = state.value.copy(selectedPigs = pigs.associateBy { it.id })
        return true
    }

    /** Selection is transient and unit-scoped; it records intent, never an inspection result. */
    fun togglePigSelection(pigId: String) {
        val current = state.value
        val next = InspectionSelection.togglePig(current.selectedPigs,
            current.penPage?.value?.pigs.orEmpty() + current.page?.value?.pigs.orEmpty() +
                current.completeRoster?.value?.pigs.orEmpty() +
                current.searchPage?.value?.pigs.orEmpty() + current.scannedPigs.map(ScannedPig::pig), pigId,
            current.unit?.id ?: return, current.lease?.scope?.farmId ?: return)
        treatmentValidationJob?.cancel()
        mutable.value = current.copy(selectedPigs = next, treatmentValidationLoading = false,
            treatmentValidation = null, treatmentValidationProblem = null)
    }

    fun toggleVisiblePenSelection(penCode: String) {
        val current = state.value
        treatmentValidationJob?.cancel()
        mutable.value = current.copy(selectedPigs = InspectionSelection.togglePen(current.selectedPigs,
            visibleWalkPigs(current).orEmpty(), penCode,
            current.unit?.id ?: return, current.lease?.scope?.farmId ?: return),
            treatmentValidationLoading = false, treatmentValidation = null,
            treatmentValidationProblem = null)
    }

    fun clearSelection() {
        treatmentValidationJob?.cancel()
        mutable.value = state.value.copy(selectedPigs = emptyMap(), treatmentValidationLoading = false,
            treatmentValidation = null, treatmentValidationProblem = null)
    }

    /** Read every selected identity from the server before offering a multi-pig treatment preview. */
    fun validateTreatmentSelection() {
        val current = state.value
        val lease = current.lease ?: return
        val unit = current.unit ?: return
        val selected = current.selectedPigs.values.toList().takeIf { it.isNotEmpty() } ?: return
        val ids = selected.map(PigProfile::id)
        treatmentValidationJob?.cancel()
        mutable.value = current.copy(treatmentValidationLoading = true, treatmentValidation = null,
            treatmentValidationProblem = null)
        treatmentValidationJob = viewModelScope.launch {
            try {
                val latest = mutableMapOf<String, PigProfile>()
                ids.chunked(20).forEach { batch ->
                    val request = PigProfileRequest(filter = PigFilter(pageSize = batch.size),
                        ids = batch.toSet(), includeCount = false)
                    val result = profiles.page(lease, request)
                    if (result.source != DataSource.NETWORK) {
                        if (state.value.lease == lease && state.value.unit?.id == unit.id &&
                            state.value.selectedPigs.keys.toList() == ids)
                            mutable.value = state.value.copy(treatmentValidationLoading = false,
                                treatmentValidationProblem = TreatmentSelectionProblem.OFFLINE)
                        return@launch
                    }
                    result.value.pigs.forEach { latest[it.id] = it }
                }
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id &&
                    state.value.selectedPigs.keys.toList() == ids)
                    mutable.value = state.value.copy(treatmentValidationLoading = false,
                        treatmentValidation = reviewTreatmentSelection(selected, latest, unit))
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: RequestContextChanged) {
                if (state.value.lease == lease) clear()
            }
            catch (failure: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id &&
                    state.value.selectedPigs.keys.toList() == ids)
                    mutable.value = state.value.copy(treatmentValidationLoading = false,
                        treatmentValidationProblem = if (failure is ApiFailure.Network)
                            TreatmentSelectionProblem.OFFLINE else TreatmentSelectionProblem.FAILED)
            }
        }
    }

    fun closeTreatmentValidation() {
        treatmentValidationJob?.cancel()
        mutable.value = state.value.copy(treatmentValidationLoading = false,
            treatmentValidation = null, treatmentValidationProblem = null)
    }

    /** Scan results remain in this walk across visits to the scanner page; each code resolves exactly in this farm. */
    fun recordScan(code: String) {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        if (code.isBlank()) return
        val sequence = state.value.scanSerial + 1
        mutable.value = state.value.copy(scanSerial = sequence,
            scanPending = state.value.scanPending + 1, scanProblem = null)
        viewModelScope.launch(scanSupervisor) {
            try {
                var first = true
                cacheFirstRead({ cached -> profiles.exactEarCode(lease, code, cached) }) { result ->
                    gate.check(lease)
                    if (state.value.lease == lease && state.value.unit?.id == unit.id) {
                        when (result.value.size) {
                            1 -> {
                                val pig = result.value.single()
                                val selected = state.value.selectedPigs
                                mutable.value = state.value.copy(scannedPigs = InspectionScanResults.add(
                                    state.value.scannedPigs, pig, result.source, sequence),
                                    selectedPigs = if ((first || pig.id in selected) && InspectionScanResults.selectable(pig, unit.farmId, unit.id))
                                        selected + (pig.id to pig) else selected,
                                    scanProblem = if (state.value.scanSerial == sequence) null else state.value.scanProblem)
                            }
                            else -> if (state.value.scanSerial == sequence)
                                mutable.value = state.value.copy(scanProblem = if (result.value.isEmpty())
                                    if (result.source == DataSource.CACHE) ScanProblem.NO_CACHED_MATCH else ScanProblem.NO_MATCH
                                    else ScanProblem.AMBIGUOUS)
                        }
                        first = false
                    }
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: RequestContextChanged) {
                if (state.value.lease == lease) clear()
            }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.scanSerial == sequence)
                    mutable.value = state.value.copy(scanProblem = ScanProblem.READ_FAILED)
            } finally {
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(scanPending = (state.value.scanPending - 1).coerceAtLeast(0))
            }
        }
    }

    fun nextPenPage() {
        val page = state.value.penPage?.value ?: return
        if (!state.value.penLoading && page.total?.let { page.request.offset + page.pigs.size < it } == true)
            loadPen(page.request.offset + page.request.filter.pageSize)
    }

    fun previousPenPage() {
        val page = state.value.penPage?.value ?: return
        if (!state.value.penLoading && page.request.offset > 0)
            loadPen((page.request.offset - page.request.filter.pageSize).coerceAtLeast(0))
    }

    private fun loadPen(offset: Int) {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val penCode = state.value.penCode ?: return
        penJob?.cancel()
        mutable.value = state.value.copy(penLoading = state.value.penPage == null, penFailed = false)
        penJob = viewModelScope.launch {
            try {
                val request = PigProfileRequest(PigFilter(penLocation = penCode, pageSize = 100),
                    lifecycles = setOf(PigLifecycle.ACTIVE), order = PigProfileOrder.LOCATION_IDENTITY,
                    offset = offset, unitId = unit.id)
                cacheFirstRead({ cached -> profiles.page(lease, request, cached) }) { result ->
                gate.check(lease)
                require(result.value.pigs.isNotEmpty() || offset >= (result.value.total ?: 0)) {
                    "Incomplete pen roster page"
                }
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.penCode == penCode)
                    mutable.value = state.value.copy(penPage = result, penLoading = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.penCode == penCode)
                    mutable.value = state.value.copy(penLoading = false, penFailed = true)
            }
        }
    }

    fun refreshPenDevices() = loadPenDevices()

    private fun loadPenDevices() {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val penCode = state.value.penCode ?: return
        val reader = devices ?: return
        deviceJob?.cancel()
        mutable.value = state.value.copy(penDevicesLoading = state.value.penDevices == null, penDevicesFailed = false)
        deviceJob = viewModelScope.launch {
            try {
                cacheFirstRead({ cached -> reader.forPen(lease, penCode, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.penCode == penCode)
                    mutable.value = state.value.copy(penDevices = result, penDevicesLoading = false,
                        penDevicesFailed = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.penCode == penCode)
                    mutable.value = state.value.copy(penDevicesLoading = false, penDevicesFailed = true)
            }
        }
    }

    fun findPig(query: String, offset: Int = 0) {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val normalized = query.trim()
        searchJob?.cancel()
        if (normalized.isEmpty()) {
            mutable.value = state.value.copy(searchQuery = "", searchPage = null,
                searchLoading = false, searchFailed = false)
            return
        }
        val retained = state.value.searchPage.takeIf { state.value.searchQuery == normalized && it?.value?.request?.offset == offset }
        mutable.value = state.value.copy(searchQuery = normalized, searchPage = retained,
            searchLoading = retained == null, searchFailed = false)
        searchJob = viewModelScope.launch {
            try {
                val request = PigProfileRequest(PigFilter(search = normalized, pageSize = 30),
                    lifecycles = setOf(PigLifecycle.ACTIVE), order = PigProfileOrder.LOCATION_IDENTITY,
                    offset = offset)
                cacheFirstRead({ cached -> profiles.page(lease, request, cached) }) { result ->
                gate.check(lease)
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.searchQuery == normalized)
                    mutable.value = state.value.copy(searchPage = result, searchLoading = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id && state.value.searchQuery == normalized)
                    mutable.value = state.value.copy(searchLoading = false, searchFailed = true)
            }
        }
    }

    fun nextSearchPage() {
        val page = state.value.searchPage?.value ?: return
        if (!state.value.searchLoading && page.total?.let { page.request.offset + page.pigs.size < it } == true) {
            findPig(state.value.searchQuery, page.request.offset + page.request.filter.pageSize)
        }
    }

    fun previousSearchPage() {
        val page = state.value.searchPage?.value ?: return
        if (!state.value.searchLoading && page.request.offset > 0) {
            findPig(state.value.searchQuery,
                (page.request.offset - page.request.filter.pageSize).coerceAtLeast(0))
        }
    }

    fun refreshCheckIn() {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val service = checkIn ?: return
        checkInOverviewJob?.cancel()
        checkInOverviewJob = viewModelScope.launch {
            try {
                val overview = service.localOverview(lease, unit)
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(checkInStatus = overview.latest?.status,
                        localCheckIn = overview.latest,
                        earlierCheckInsWaiting = overview.earlierWaitingCount,
                        earlierCheckInsNeedReview = overview.earlierNeedsReviewCount,
                        outstandingCheckIns = overview.outstanding)
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { /* Status read cannot replace the roster. */ }
        }
    }

    fun saveCheckIn() {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        val service = checkIn ?: return
        if (state.value.saving) return
        checkInOverviewJob?.cancel()
        mutable.value = state.value.copy(saving = true, saveFailed = false)
        viewModelScope.launch {
            try {
                val saved = service.save(lease, unit)
                val overview = try { service.localOverview(lease, unit) }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { null }
                onQueueChanged()
                if (state.value.lease == lease && state.value.unit?.id == unit.id) {
                    val previous = state.value.localCheckIn?.status
                    mutable.value = state.value.copy(saving = false, checkInStatus = CommandStatus.QUEUED,
                        localCheckIn = LocalCheckInReceipt(saved.record.operationId,
                            saved.record.createdAtMillis, CommandStatus.QUEUED),
                        earlierCheckInsWaiting = overview?.earlierWaitingCount ?: state.value.earlierCheckInsWaiting +
                            if (previous == CommandStatus.QUEUED || previous == CommandStatus.IN_FLIGHT) 1 else 0,
                        earlierCheckInsNeedReview = overview?.earlierNeedsReviewCount ?: state.value.earlierCheckInsNeedReview +
                            if (previous == CommandStatus.UNCERTAIN || previous == CommandStatus.FAILED ||
                                previous == CommandStatus.CONFLICTED) 1 else 0,
                        outstandingCheckIns = overview?.outstanding ?: listOf(
                            LocalCheckInReceipt(saved.record.operationId, saved.record.createdAtMillis,
                                CommandStatus.QUEUED)) + state.value.outstandingCheckIns)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(saving = false, saveFailed = true)
                return@launch
            }
            try { service.sync(lease) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { /* The durable command remains queued or uncertain. */ }
            onQueueChanged()
            refreshCheckIn()
            loadLatestCheckIn()
        }
    }

    fun next() {
        val page = state.value.page?.value ?: return
        if (!state.value.loading && page.total?.let { page.request.offset + page.pigs.size < it } == true)
            load(page.request.offset + page.request.filter.pageSize)
    }

    fun previous() {
        val page = state.value.page?.value ?: return
        if (!state.value.loading && page.request.offset > 0)
            load((page.request.offset - page.request.filter.pageSize).coerceAtLeast(0))
    }

    private fun load(offset: Int) {
        val lease = state.value.lease ?: return
        val unit = state.value.unit ?: return
        job?.cancel()
        mutable.value = state.value.copy(loading = state.value.page == null, failed = false)
        job = viewModelScope.launch {
            try {
                val request = PigProfileRequest(PigFilter(pageSize = 100),
                    lifecycles = setOf(PigLifecycle.ACTIVE), order = PigProfileOrder.LOCATION_IDENTITY,
                    offset = offset, unitId = unit.id)
                cacheFirstRead({ cached -> profiles.page(lease, request, cached) }) { result ->
                gate.check(lease)
                require(result.value.pigs.isNotEmpty() || offset >= (result.value.total ?: 0)) {
                    "Incomplete inspection roster page"
                }
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(page = result, loading = false, failed = false)
                }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) {
                if (state.value.lease == lease && state.value.unit?.id == unit.id)
                    mutable.value = state.value.copy(loading = false, failed = true)
            }
        }
    }
}

internal object InspectionSelection {
    fun togglePig(selected: Map<String, PigProfile>, visible: List<PigProfile>, pigId: String,
        unitId: String, farmId: String): Map<String, PigProfile> {
        if (pigId in selected) return selected - pigId
        val pig = visible.firstOrNull { it.id == pigId } ?: return selected
        if (pig.location?.unitId != unitId || pig.farmId != farmId) return selected
        return selected + (pigId to pig)
    }

    fun togglePen(selected: Map<String, PigProfile>, visible: List<PigProfile>, penCode: String,
        unitId: String, farmId: String): Map<String, PigProfile> {
        if (penCode.isBlank()) return selected
        val pigs = visible.filter { it.location?.penLocation == penCode &&
            it.location.unitId == unitId && it.farmId == farmId }
        if (pigs.isEmpty()) return selected
        return if (pigs.all { it.id in selected }) selected - pigs.map { it.id }.toSet()
            else selected + pigs.associateBy { it.id }
    }
}
