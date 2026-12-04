package com.sentri.nativeapp.inspection

import kotlinx.coroutines.launch
import com.sentri.nativeapp.design.SentriPageNavigation
import com.sentri.nativeapp.design.SentriPageRoute
import com.sentri.nativeapp.design.SentriScrollColumn
import com.sentri.nativeapp.design.SentriScrollScope
import com.sentri.nativeapp.design.rememberSentriScrollState
import com.sentri.nativeapp.home.moveDestinationMap
import com.sentri.nativeapp.design.SentriSheetSubject
import com.sentri.nativeapp.design.SentriPenMapSheet
import com.sentri.nativeapp.design.SentriDetailPage
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.Box
import androidx.compose.ui.platform.testTag
import com.sentri.nativeapp.design.SentriSegment
import com.sentri.nativeapp.design.SentriSegmentOption
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.Text
import androidx.compose.material3.Surface
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.TriStateCheckbox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.key
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.withFrameNanos
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import android.view.HapticFeedbackConstants
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.state.ToggleableState
import com.sentri.nativeapp.R
import com.sentri.nativeapp.devices.AndroidScannerInput
import com.sentri.nativeapp.devices.ScannerKeyboard
import com.sentri.nativeapp.design.SentriActionGrid
import com.sentri.nativeapp.design.SentriActionTile
import com.sentri.nativeapp.design.SentriButton
import com.sentri.nativeapp.design.SentriField
import com.sentri.nativeapp.design.SentriIconButton
import com.sentri.nativeapp.design.SentriIcon
import com.sentri.nativeapp.design.SentriPanel
import com.sentri.nativeapp.design.SentriRow
import com.sentri.nativeapp.design.SentriAnimalRow
import com.sentri.nativeapp.design.SentriSectionHeading
import com.sentri.nativeapp.design.SentriSheet
import com.sentri.nativeapp.design.SentriTheme
import com.sentri.nativeapp.design.SentriType
import com.sentri.nativeapp.production.TaskMetadata
import com.sentri.nativeapp.pigs.DataSource
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.home.HomeUnitPenRoster
import com.sentri.nativeapp.home.HomeUnitMaintenanceDetail
import com.sentri.nativeapp.home.HomeUnitOverviewState
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.pigs.PigHealthHistory
import com.sentri.nativeapp.pigs.PigOperator
import com.sentri.nativeapp.therapy.MedicineDirectoryState
import com.sentri.nativeapp.therapy.TreatmentDraftScreen
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.network.JsonValue
import com.sentri.nativeapp.network.TimestampInstant
import org.json.JSONArray
import java.text.DateFormat
import java.util.Date
import java.util.Locale
import kotlinx.coroutines.delay

/** The current walk roster, farm-scoped find flow and independently saved unit check-in. */
private data class RecordedConditionRead(val pigId: String, val name: String, val kindLabel: String,
    val createdAt: String?, val operator: PigOperator?, val catalogId: String, val disease: Boolean,
    val category: String?, val description: String?)
private data class CatalogReadDetail(val name: String, val kind: String, val category: String?,
    val description: String?)

private data class WalkPageDestination(val page: String, val walk: InspectionWalkState, val pig: PigProfile?)

internal fun inspectionVerificationEnabled(): Boolean = com.sentri.nativeapp.BuildConfig.DEBUG &&
    com.sentri.nativeapp.config.AppConfig.current().environment == "dev"

@Composable
fun InspectionWalkScreen(unit: FarmUnit, state: InspectionWalkState, onRefresh: () -> Unit,
    onPrevious: () -> Unit, onNext: () -> Unit, onCheckIn: () -> Unit, onBack: () -> Unit,
    onFind: (String) -> Unit = {}, onPreviousSearch: () -> Unit = {}, onNextSearch: () -> Unit = {},
    onPigOpen: (String) -> Unit = {}, onCatalogOpen: () -> Unit = {},
    onLensSelected: (InspectionLens) -> Unit = {}, onHealthLensRetry: () -> Unit = {},
    onFilterOpen: () -> Unit = {}, onFilterApply: (String?, String?, String?, String?) -> Unit = { _, _, _, _ -> },
    onPenMapOpen: () -> Unit = {},
    unitMaintenance: HomeUnitOverviewState? = null,
    onMaintenanceRetry: () -> Unit = {}, onMaintenanceFaultOpen: (DeviceInspection) -> Unit = {},
    onPenOpen: (String) -> Unit = {}, onPenBack: () -> Unit = {},
    onPenPrevious: () -> Unit = {}, onPenNext: () -> Unit = {},
    onPigSelection: (String) -> Unit = {}, onPenSelection: (String) -> Unit = {},
    onClearSelection: () -> Unit = {},
    onPenDevicesRetry: () -> Unit = {}, onCheckInHistoryOpen: () -> Unit = {},
    onFaultDraftChange: (String, DeviceFaultDraft) -> Unit = { _, _ -> },
    onFaultDraftSave: ((String) -> Unit)? = null, onFaultDraftRetry: () -> Unit = {},
    onPenNoteOpen: ((String) -> Unit)? = null,
    onPenNoteChange: (String, String) -> Unit = { _, _ -> },
    onPenNoteDaysChange: (String, Int) -> Unit = { _, _ -> },
    onPenNoteSave: (String) -> Unit = {}, onPenNoteClear: (String) -> Unit = {},
    onPenInventoryRetry: () -> Unit = {},
    onCheckInHistoryRefresh: () -> Unit = {}, onCheckInHistoryPrevious: () -> Unit = {},
    onCheckInHistoryNext: () -> Unit = {},
    onCheckInDetailOpen: (String) -> Unit = {}, onCheckInDetailRefresh: () -> Unit = {},
    onCheckInDetailClose: () -> Unit = {},
    onScannedTag: (String) -> Unit = {},
    focusedFaultId: String? = null,
    medicineDirectory: MedicineDirectoryState? = null,
    onTreatmentOpen: () -> Unit = {}, onRefreshMedicines: () -> Unit = {},
    onTreatmentValidate: () -> Unit = {}, onTreatmentReviewClose: () -> Unit = {},
    productionTasks: List<TaskMetadata> = emptyList(), onProductionTaskOpen: (TaskMetadata) -> Unit = {},
    productionTaskContent: (@Composable (TaskMetadata) -> Unit)? = null,
    onPregnancySave:(suspend(TaskMetadata,PigProfile,PregnancyQuickDraft)->PregnancyQuickResult)? = null,
    onPregnancyLoad:(suspend(TaskMetadata,PigProfile)->PregnancyQuickState)? = null,
    onPregnancyRecover:(suspend(TaskMetadata,PigProfile,String)->Unit)? = null,
    returnHeat:ReEstrusQuickCallbacks? = null,heatCheck:EstrusQuickCallbacks? = null,heatRecord:HeatRecordCallbacks? = null,matingQuick:MatingQuickCallbacks?=null,pregnantRecord:PregnantRecordCallbacks?=null,abortionRecord:AbortionRecordCallbacks?=null,farrowingQuick:FarrowingQuickCallbacks?=null,farrowingEntry:FarrowingEntryCallbacks?=null,pigletQuick:PigletQuickCallbacks?=null,postpartumQuick:PostpartumQuickCallbacks?=null,weaningQuick:WeaningQuickCallbacks?=null,taskMark:TaskMarkCallbacks?=null,growingQuick:GrowingQuickCallbacks?=null,batchMembership:BatchMembershipCallbacks?=null,pigIdentity:PigIdentityCallbacks?=null,breederRole:BreederRoleCallbacks?=null,
    healthCallbacks: InspectionHealthCallbacks? = null,
    actionEntry: InspectionActionEntry? = null, onActionEntryClosed: () -> Unit = {},
    enableActionVerification: Boolean = inspectionVerificationEnabled(),
    farrowingPen: Boolean = false, moveUnits: List<FarmUnit> = emptyList(),
    readMoveRoster: (suspend (String, Boolean) -> HomeUnitPenRoster?)? = null,
    readPigFeed: (suspend (String, Boolean) -> com.sentri.nativeapp.pigs.PigFeedOverride?)? = null,
    initialFindingId: String? = null, profileEntry: PigProfile? = null, onExternalProfileClosed: () -> Unit = {},
    onActionEntryHealthSaved: (String, com.sentri.nativeapp.health.SavedHealthRequest) -> Unit = { _, _ -> },
    onActionEntryFinished: (String, VerifyRecord?) -> Unit = { _, _ -> },
    pigNotes: com.sentri.nativeapp.pigs.PigNotes? = null, onPigNotesSaved: (List<String>) -> Unit = {}) {
    var selectedPig by remember { mutableStateOf<PigProfile?>(null) }
    var selectedCondition by remember { mutableStateOf<RecordedConditionRead?>(null) }
    LaunchedEffect(selectedPig?.id) { selectedCondition = null }
    var historyOpen by remember { mutableStateOf(false) }
    var pigLogOpen by remember(unit.id,state.lease) { mutableStateOf(false) }
    var confirmCheckIn by remember { mutableStateOf(false) }
    var checkInReceiptOpen by remember { mutableStateOf(false) }
    var checkInReceiptWaiting by remember { mutableStateOf(false) }
    var previousCheckInOperationId by remember { mutableStateOf<String?>(null) }
    var savedCheckInThisVisit by remember { mutableStateOf(false) }
    var findOpen by remember { mutableStateOf(false) }
    var returnToFindAfterPig by remember { mutableStateOf(false) }
    var searchTransferCandidate by remember { mutableStateOf<PigProfile?>(null) }
    var penMapOpen by remember { mutableStateOf(false) }
    var maintenanceOpen by remember { mutableStateOf(false) }
    var catalogOpen by remember { mutableStateOf(false) }
    var filterOpen by remember { mutableStateOf(false) }
    var filterDraft by remember(unit.id, state.lease) { mutableStateOf<InspectionFilterDraft?>(null) }
    LaunchedEffect(state.stageFilter, state.conditionFilter, state.careFilter, state.batchFilter) { filterDraft = null }
    var catalogDetail by remember { mutableStateOf<CatalogReadDetail?>(null) }
    var selectedOpen by remember { mutableStateOf(false) }
    var actionsOpen by remember { mutableStateOf(false) }
    var singlePigActionsOpen by remember { mutableStateOf(false) }
    var treatmentPigs by remember { mutableStateOf<List<PigProfile>>(emptyList()) }
    var checkInHistoryOpen by remember { mutableStateOf(false) }
    var walkLogOpen by remember { mutableStateOf(false) }
    var scanOpen by remember { mutableStateOf(false) }
    var returnToFindAfterScan by remember { mutableStateOf(false) }
    var catalogQuery by remember { mutableStateOf("") }
    var expandedCatalogGroups by remember { mutableStateOf(emptySet<String>()) }
    var searchDraft by remember { mutableStateOf("") }
    var penObservationPreviews by remember(unit.id, state.lease) { mutableStateOf(emptyMap<String, List<PenObservationPreview>>()) }
    LaunchedEffect(state.penCode, state.penPage?.value?.total) {
        val penPage = state.penPage?.value
        if (state.penCode != null && penPage?.total?.let { it > penPage.pigs.size } == true &&
            state.completeRoster == null && !state.completeRosterLoading && !state.completeRosterFailed) onHealthLensRetry()
    }
    var verification by remember(unit.id, state.lease) { mutableStateOf(InspectionVerification()) }
    var savingPigNote by remember(unit.id, state.lease) { mutableStateOf(false) }
    var pigNoteFailed by remember(unit.id, state.lease) { mutableStateOf(false) }
    val noteScope = rememberCoroutineScope()
    var verificationAction by remember(unit.id, state.lease) { mutableStateOf<InspectionVerifyAction?>(null) }
    var verificationSubjects by remember(unit.id, state.lease) { mutableStateOf(emptyList<PigProfile>()) }
    var verificationRecordsOpen by remember(unit.id, state.lease) { mutableStateOf(false) }
    var treatmentVerification by remember(unit.id, state.lease) { mutableStateOf(false) }
    val verificationChinese = LocalConfiguration.current.locales[0].language == "zh"
    val healthState = remember(unit.id, state.lease, healthCallbacks) { healthCallbacks?.let(::InspectionHealthState) }
    val healthDrafts = remember(unit.id, state.lease) { mutableMapOf<String, InspectionHealthDraft>() }
    var healthDraft by remember(unit.id, state.lease) { mutableStateOf<InspectionHealthDraft?>(null) }
    var healthSubjects by remember(unit.id, state.lease) { mutableStateOf(emptyList<PigProfile>()) }
    var healthTrail by remember(unit.id, state.lease) { mutableStateOf(emptyList<InspectionHealthDraft>()) }
    var healthFeedback by remember(unit.id, state.lease) { mutableStateOf(false) }
    var feedbackMessage by remember(unit.id, state.lease) { mutableIntStateOf(R.string.hu_saved) }
    LaunchedEffect(healthFeedback) { if (healthFeedback) { delay(4000); healthFeedback = false } }
    fun openHealth(action: InspectionHealthAction, pigs: List<PigProfile>, conditionId: String? = null) {
        val key = "$action|${pigs.map { it.id }}|$conditionId"
        healthSubjects = pigs
        healthDraft = healthDrafts.getOrPut(key) { InspectionHealthDraft(action, pigs.map { it.id }, conditionId) }
    }
    val openVerification: (InspectionVerifyAction, List<PigProfile>) -> Unit = { action, pigs ->
        if (healthState != null && action in healthActions) {
            healthTrail = emptyList()
            openHealth(action.healthAction(), pigs)
        } else {
        verification = verification.seed(pigs.map { verificationPig(it, verificationChinese) })
        verificationSubjects = pigs
        if (action == InspectionVerifyAction.FEED) {
            verification = verification.copy(feedPigs = pigs.mapIndexed { index, pig ->
                pig.id to sampleFeedPig(verification.pigs.getValue(pig.id), index, pig.lifecycle == "ACTIVE")
            }.toMap() + verification.feedPigs)
        }
        if (action == InspectionVerifyAction.TREAT) {
            treatmentVerification = true
            treatmentPigs = pigs
            onTreatmentOpen()
        } else {
            pigNoteFailed = false
            verificationAction = action
        }
        }
    }
    var consumedActionEntry by remember(unit.id, state.lease) { mutableStateOf<String?>(null) }
    var externalActionActive by remember(unit.id, state.lease) { mutableStateOf(false) }
    var externalResult by remember(unit.id, state.lease) { mutableStateOf<VerifyRecord?>(null) }
    fun saveVerification(input: VerifyInput) {
        verification = verification.save(input)
        if (externalActionActive) {
            externalResult = verification.records.first()
        } else {
            actionsOpen = false
            singlePigActionsOpen = false
            healthSubjects = verificationSubjects.filter { it.id in input.pigIds }
            feedbackMessage = R.string.inspection_verify_saved
            healthFeedback = true
        }
    }
    LaunchedEffect(actionEntry, state.selectedPigs, enableActionVerification, healthState) {
        val entry = actionEntry
        val supported = enableActionVerification || healthState != null && entry?.action in healthActions
        if (supported && entry != null && entry.id != consumedActionEntry && entry.unitId == unit.id &&
            entry.pigIds.isNotEmpty() && entry.pigIds == state.selectedPigs.keys) {
            consumedActionEntry = entry.id
            externalResult = null
            externalActionActive = true
            openVerification(entry.action, state.selectedPigs.values.toList())
        }
    }
    LaunchedEffect(externalActionActive, verificationAction, treatmentVerification, healthDraft) {
        if (externalActionActive && verificationAction == null && !treatmentVerification && healthDraft == null) {
            externalActionActive = false
            verificationRecordsOpen = false
            consumedActionEntry?.let { onActionEntryFinished(it, externalResult) }
            externalResult = null
            onActionEntryClosed()
        }
    }
    var selectedGroups by remember(unit.id,state.lease) { mutableStateOf(emptyMap<String,Int>()) }
    var groupCountCode by remember(unit.id,state.lease) { mutableStateOf<String?>(null) }
    var movePenSource by remember(unit.id, state.lease) { mutableStateOf<Pair<String, List<PigProfile>>?>(null) }
    var moveSubjects by remember(unit.id, state.lease) { mutableStateOf<List<PigProfile>?>(null) }
    var moveGroups by remember(unit.id, state.lease) { mutableStateOf(emptyMap<String, Int>()) }
    var groupActions by remember { mutableStateOf(false) }
    val selectionCount = state.selectedPigs.size + selectedGroups.values.sum()
    val openSelectionActions = { if (selectedGroups.isEmpty()) actionsOpen = true else groupActions = true }
    var landedPen by remember { mutableStateOf<String?>(null) }
    var landingVisible by remember { mutableStateOf(false) }
    LaunchedEffect(landedPen) { if(landedPen!=null) { landingVisible=true; delay(900);landingVisible=false;delay(700);landedPen=null } }
    val walkListState = rememberSentriScrollState(unit.id, state.lease)
    LaunchedEffect(unit.id, state.lease) {
        selectedPig = null
        selectedCondition = null
        historyOpen = false
        confirmCheckIn = false
        checkInReceiptOpen = false
        checkInReceiptWaiting = false
        previousCheckInOperationId = null
        savedCheckInThisVisit = false
        findOpen = false
        returnToFindAfterPig = false
        searchTransferCandidate = null
        penMapOpen = false
        maintenanceOpen = false
        catalogOpen = false
        filterOpen = false
        filterDraft = null
        catalogDetail = null
        selectedOpen = false
        actionsOpen = false
        singlePigActionsOpen = false
        treatmentPigs = emptyList()
        checkInHistoryOpen = false
        walkLogOpen = false
        scanOpen = false
        returnToFindAfterScan = false
    }
    LaunchedEffect(state.localCheckIn?.operationId, previousCheckInOperationId,
        checkInReceiptWaiting, state.saveFailed) {
        if (checkInReceiptWaiting && !state.saveFailed && state.localCheckIn != null &&
            state.localCheckIn.operationId != previousCheckInOperationId)
            savedCheckInThisVisit = true
    }
    var consumedProfileEntry by remember(unit.id, state.lease) { mutableStateOf<String?>(null) }
    LaunchedEffect(profileEntry?.id, state.lease) {
        val entry = profileEntry
        if (entry != null && entry.farmId == unit.farmId && entry.id != consumedProfileEntry) {
            consumedProfileEntry = entry.id
            selectedPig = entry
            onPigOpen(entry.id)
        } else if (entry == null && consumedProfileEntry != null) {
            consumedProfileEntry = null
            selectedPig = null
        }
    }
    val closePigDetail = {
        // The host owns the exit animation; retain its profile until that animation ends.
        if (profileEntry == null) selectedPig = null
        selectedCondition = null
        pigLogOpen = false
        singlePigActionsOpen = false
        if (returnToFindAfterPig) findOpen = true
        returnToFindAfterPig = false
        if (profileEntry != null) onExternalProfileClosed()
    }
    BackHandler { when {
        walkLogOpen -> walkLogOpen = false;
        verificationRecordsOpen -> verificationRecordsOpen = false;
        verificationAction != null -> if (!savingPigNote) verificationAction = null;
        treatmentPigs.isNotEmpty() -> { treatmentPigs = emptyList(); treatmentVerification = false };
        checkInHistoryOpen && state.checkInDetailId != null -> onCheckInDetailClose();
        checkInHistoryOpen -> checkInHistoryOpen = false;
        historyOpen -> historyOpen = false; selectedCondition != null -> selectedCondition = null;
        singlePigActionsOpen -> singlePigActionsOpen = false;
        selectedPig != null -> closePigDetail();
        searchTransferCandidate != null -> { searchTransferCandidate = null; findOpen = true };
        actionsOpen && (state.treatmentValidationLoading || state.treatmentValidation != null ||
            state.treatmentValidationProblem != null) -> onTreatmentReviewClose();
        actionsOpen -> actionsOpen = false;
        selectedOpen -> selectedOpen = false;
        scanOpen -> { scanOpen = false; if (returnToFindAfterScan) findOpen = true;
            returnToFindAfterScan = false };
        checkInReceiptOpen -> checkInReceiptOpen = false;
        confirmCheckIn -> confirmCheckIn = false;
        findOpen -> findOpen = false; penMapOpen -> penMapOpen = false;
        maintenanceOpen -> maintenanceOpen = false;
        filterOpen -> filterOpen = false;
        catalogDetail != null -> { catalogDetail = null; catalogOpen = true };
        catalogOpen -> catalogOpen = false;
        state.penCode != null -> onPenBack(); else -> onBack() } }
    val colors = SentriTheme.colors
    val scopedMaintenance = unitMaintenance?.takeIf { it.lease == state.lease && it.unitId == unit.id }
    val page = state.page?.value
    val healthRoster = state.completeRoster?.value
    val pageSettled = com.sentri.nativeapp.design.LocalSentriPageSettled.current
    var showRoster by remember(unit.id, state.lease) { mutableStateOf(false) }
    LaunchedEffect(pageSettled, unit.id, state.lease, profileEntry?.id, actionEntry?.id) {
        if (pageSettled && profileEntry == null && actionEntry == null) {
            withFrameNanos { }
            showRoster = true
        }
    }
    val filteredRoster = remember(healthRoster, state.stageFilter, state.conditionFilter, state.batchFilter) {
        healthRoster?.pigs?.filter { matchesWalkFilters(it, state.stageFilter, state.conditionFilter, state.batchFilter) }
    }
    val careDataUnknown = state.careFilter != null && (healthRoster == null || healthRoster.pigs.any { it.conditions == null })
    val fullRosterView = state.completeRoster != null || state.lens == InspectionLens.HEALTH || state.stageFilter != null ||
        state.conditionFilter != null || state.batchFilter != null || state.careFilter != null
    LaunchedEffect(unit.id,state.lease,profileEntry?.id,actionEntry?.id) {
        if(profileEntry==null&&actionEntry==null&&state.completeRoster==null&&!state.completeRosterLoading)onFilterOpen()
    }
    val visiblePigs = remember(showRoster, state.completeRoster?.value, state.page?.value, state.lens, state.stageFilter,
        state.conditionFilter, state.batchFilter, state.careFilter) { if (showRoster) visibleWalkPigs(state) else null }
    val groups = remember(visiblePigs) { visiblePigs.orEmpty().groupBy { it.location?.penLocation ?: "" } }
    val splitGroups = remember(groups) { groups.mapValues { splitWalkPigs(it.value) } }
    LaunchedEffect(landedPen) {
        landedPen?.let { walkListState.animateScrollToKey("pen-$it") }
    }
    LaunchedEffect(selectionCount) {
        if (selectionCount == 0) { selectedOpen = false; actionsOpen = false; groupActions = false }
    }
    androidx.compose.foundation.layout.Box(Modifier.fillMaxSize()) {
    androidx.compose.foundation.layout.Box(Modifier.fillMaxSize().then(
        if (verificationAction == InspectionVerifyAction.FEED || treatmentPigs.isNotEmpty() || groupCountCode!=null || groupActions || selectedPig!=null || healthDraft!=null) Modifier.clearAndSetSemantics {} else Modifier)) {
    val pageKey = when {
        actionEntry != null -> "external-action"
        checkInHistoryOpen && state.checkInDetailId != null -> "check-in-detail"
        checkInHistoryOpen -> "check-in-history"
        historyOpen && selectedPig != null -> "health-history"
        selectedOpen -> "selected"
        findOpen -> "find"
        scanOpen -> "scan"
        profileEntry != null -> "external-profile"
        state.penCode != null -> "pen:${state.penCode}"
        else -> "walk"
    }
    SentriPageNavigation(WalkPageDestination(pageKey, state, selectedPig), key = { it.page }, level = {
        when (it.page) { "walk" -> 0; "selected", "health-history" -> 3; "check-in-detail", "scan" -> 2; else -> 1 }
    }) { destination ->
    val state = destination.walk
    val pagePig = destination.pig
    if (destination.page.startsWith("check-in")) {
        if (state.checkInDetailId != null)
            CheckInDetailPage(unit, state, onBack = onCheckInDetailClose,
                onRefresh = onCheckInDetailRefresh)
        else CheckInHistoryPage(unit, state, onBack = { checkInHistoryOpen = false },
            onRefresh = onCheckInHistoryRefresh, onPrevious = onCheckInHistoryPrevious,
            onNext = onCheckInHistoryNext, onOpen = onCheckInDetailOpen)
    } else if (destination.page == "health-history" && pagePig != null) {
        HealthHistoryPage(pagePig!!, state.pigDetail.takeIf { state.pigDetailId == pagePig.id },
            onBack = { historyOpen = false })
    } else if (destination.page == "selected") {
        SelectedPigsPage(unit, state.selectedPigs.values.toList(), onBack = { selectedOpen = false },
            onDeselect = onPigSelection, onPigOpen = { pig -> selectedPig = pig; onPigOpen(pig.id) },
            onClear = { selectedGroups = emptyMap(); onClearSelection() },
            groupedCounts = selectedGroups, onGroupEdit = { groupCountCode = it }, onActions = openSelectionActions)
    } else if (destination.page == "find") {
        FindPigPage(unit, state, selectionCount, searchDraft, onQueryChange = { next ->
            searchDraft = next
            if (next.isBlank()) onFind("")
        }, onFind = onFind, onCancel = { findOpen = false },
            onScan = { findOpen = false; scanOpen = true; returnToFindAfterScan = true },
            onPrevious = onPreviousSearch, onNext = onNextSearch,
            onPigSelect = onPigSelection, onSelectedOpen = { selectedOpen = true },
            onActionsOpen = openSelectionActions,
            onPenOpen = { code ->findOpen=false;onPenOpen(code)},
            onPigOpen = { pig ->
                returnToFindAfterPig = true
                selectedPig = pig
                onPigOpen(pig.id)
            }, onTransfer = { pig ->
                searchTransferCandidate = pig
                onPenMapOpen()
            })
    } else if (destination.page == "scan") {
        InspectionScanPage(unit, state, selectionCount, onBack = {
            scanOpen = false
            if (returnToFindAfterScan) findOpen = true
            returnToFindAfterScan = false
        }, onScannedTag = onScannedTag,
            onPigSelect = onPigSelection, onSelectedOpen = { selectedOpen = true },
            onActionsOpen = openSelectionActions,
            onLoadCurrentUnitPens = onPenMapOpen, suspended = selectedPig != null || actionsOpen || groupActions || healthDraft != null || moveSubjects != null,
            onPigOpen = { pig -> selectedPig = pig; onPigOpen(pig.id) })
    } else if (destination.page.startsWith("pen:") && state.penCode != null) {
        PenRosterPage(unit, state, onPenBack, onPenOpen, onPenPrevious, onPenNext,
            onSelect = onPigSelection, onSelectedOpen = { selectedOpen = true },
            onActionsOpen = openSelectionActions,
            onDevicesRetry = onPenDevicesRetry, onInventoryRetry = onPenInventoryRetry,
            onFaultDraftChange = onFaultDraftChange,
            onFaultDraftSave = onFaultDraftSave, onFaultDraftRetry = onFaultDraftRetry,
            onNoteOpen = onPenNoteOpen, onNoteChange = onPenNoteChange, onNoteDaysChange = onPenNoteDaysChange,
            onNoteSave = onPenNoteSave, onNoteClear = onPenNoteClear,
            focusedFaultId = focusedFaultId, farrowingPen = farrowingPen, onMove = { pigs ->
                if (pigs.size == 1 && pigs.single().hasWalkIdentity()) {
                    moveGroups = emptyMap()
                    moveSubjects = pigs
                } else state.penCode?.let { movePenSource = it to pigs }
            },
            observations = penObservationPreviews[state.penCode].orEmpty(),
            onObservationSave = { observation -> state.penCode?.let { code ->
                penObservationPreviews = penObservationPreviews + (code to (listOf(observation) + penObservationPreviews[code].orEmpty()))
            } },
            onUntaggedTick = {code,n->if(n>0)selectedGroups=selectedGroups+(code to n)},
            onFeedOpen = if (enableActionVerification) ({ targets -> openVerification(InspectionVerifyAction.FEED, targets) }) else null) { pig ->
            selectedPig = pig
            onPigOpen(pig.id)
        }
    } else if (actionEntry != null) Box(Modifier.fillMaxSize()) {
        // This is a lifecycle host, not another business page. The action owns its surface.
    } else if (profileEntry != null) Column(Modifier.fillMaxSize().background(colors.background).padding(18.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Text(actionEntry?.let { stringResource(verifyActionLabel(it.action)) } ?: profileEntry?.let { pigLabel(it) }.orEmpty(),
                Modifier.padding(start = 12.dp), fontSize = 20.sp)
        }
    } else Column(Modifier.fillMaxSize().background(colors.background).padding(top = 12.dp)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(stringResource(R.string.inspection_walk_title), fontFamily = SentriType.sans,
                    fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                Text(localUnitName(unit), fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            }
            SentriIconButton("history", stringResource(R.string.inspection_current_history), { walkLogOpen = true }, Modifier.testTag("walk-log"))
        }
        Text(verification.records.firstOrNull()?.let { record ->
            stringResource(R.string.inspection_last_activity_local, java.text.DateFormat.getTimeInstance(java.text.DateFormat.SHORT).format(java.util.Date(record.recordedAtMillis)))
        } ?: stringResource(R.string.inspection_last_activity_unknown), Modifier.padding(horizontal = 18.dp, vertical = 8.dp).testTag("walk-activity"),
            fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
        Spacer(Modifier.height(16.dp))
        SentriScrollColumn(Modifier.weight(1f).padding(horizontal = 18.dp).testTag("walk-list"), state = walkListState,
            verticalArrangement = Arrangement.spacedBy(0.dp)) {
            walkStatusItem {
                Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    val allCount = if (fullRosterView && filteredRoster != null) filteredRoster.size else page?.total ?: 0
                    val healthCount = (filteredRoster ?: page?.pigs).orEmpty().count(::hasRecordedCondition)
                    SentriSegment(listOf(
                        SentriSegmentOption("health", stringResource(R.string.inspection_lens_health), healthCount,
                            accessibilityLabel = stringResource(R.string.inspection_lens_health_count, healthCount)),
                        SentriSegmentOption("feed", stringResource(R.string.inspection_lens_feed), 0,
                            accessibilityLabel = stringResource(R.string.inspection_lens_feed_count, 0)),
                        SentriSegmentOption("all", stringResource(R.string.inspection_lens_all), allCount,
                            accessibilityLabel = stringResource(R.string.inspection_lens_all_count, allCount))
                    ), when (state.lens) { InspectionLens.HEALTH -> "health"; InspectionLens.FEED -> "feed"; InspectionLens.ALL -> "all" },
                        stringResource(R.string.inspection_lens_label), { id ->
                            onLensSelected(when (id) { "health" -> InspectionLens.HEALTH; "feed" -> InspectionLens.FEED; else -> InspectionLens.ALL })
                        }, Modifier.weight(1f).testTag("walk-segment"))
                    val filterCount = listOf(state.stageFilter, state.conditionFilter, state.batchFilter, state.careFilter).count { it != null }
                    Box(Modifier.fillMaxHeight().aspectRatio(1f, matchHeightConstraintsFirst = true).testTag("walk-filter")) {
                        SentriIconButton("filter", stringResource(R.string.inspection_filter_open), {
                            if (filterDraft == null) filterDraft = InspectionFilterDraft(state.stageFilter, state.conditionFilter, state.careFilter)
                            filterOpen = true
                            onFilterOpen()
                        }, Modifier.fillMaxWidth().fillMaxHeight())
                        if (filterCount > 0) Surface(Modifier.align(Alignment.TopEnd).padding(2.dp),
                            color = colors.ink, shape = RoundedCornerShape(6.dp)) {
                            Text(filterCount.toString(), Modifier.padding(horizontal = 4.dp, vertical = 1.dp),
                                color = colors.paper, fontFamily = SentriType.mono, fontSize = 9.sp)
                        }
                    }
                }
                if (state.saveFailed) WalkMessage(stringResource(R.string.inspection_save_failed))
                val appliedCount = listOf(state.stageFilter, state.conditionFilter, state.batchFilter, state.careFilter)
                    .count { it != null }
                if (appliedCount > 0) Row(verticalAlignment = Alignment.CenterVertically) {
                    val filterLabels = listOfNotNull(
                        state.stageFilter?.let { inspectionStageLabelId(it)?.let { id -> stringResource(id) } ?: it },
                        state.conditionFilter?.let { key -> conditionFilterOptions(healthRoster?.pigs.orEmpty(), verificationChinese)
                            .firstOrNull { it.first == key }?.second ?: stringResource(R.string.inspection_filter_condition) },
                        state.careFilter?.let { stringResource(inspectionFilterCareLabel(it)) },
                        state.batchFilter?.let { stringResource(R.string.inspection_filter_batch) })
                    Text(filterLabels.joinToString(" · "),
                        Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 12.sp,
                        color = colors.muted)
                    SentriButton(stringResource(R.string.inspection_filter_clear),
                        { filterDraft = null; onFilterApply(null, null, null, null); onLensSelected(InspectionLens.ALL) }, primary = false)
                }
                }
            }
            if (!showRoster) {
                item { com.sentri.nativeapp.design.SentriInlineLoading(stringResource(R.string.ui_preparing_pig_list)) }
                return@SentriScrollColumn
            }
            if (!fullRosterView) {
                if (state.page?.source == DataSource.CACHE)
                    walkStatusItem { WalkMessage(stringResource(R.string.inspection_offline_page)) }
                if (state.failed) walkStatusItem { WalkMessage(stringResource(R.string.inspection_read_failed)) }
                if (state.loading && page == null) walkStatusItem { WalkMessage(stringResource(R.string.inspection_loading)) }
            } else {
                if (state.completeRosterLoading)
                    walkStatusItem { WalkMessage(stringResource(if (state.lens == InspectionLens.HEALTH)
                        R.string.inspection_health_lens_loading else R.string.inspection_filter_loading)) }
                if (state.completeRosterFailed) walkStatusItem {
                    WalkMessage(stringResource(if (state.lens == InspectionLens.HEALTH)
                        R.string.inspection_health_lens_failed else R.string.inspection_filter_failed))
                    SentriButton(stringResource(if (state.lens == InspectionLens.HEALTH)
                        R.string.inspection_health_lens_retry else R.string.inspection_filter_retry), onHealthLensRetry,
                        Modifier.fillMaxWidth(), primary = false)
                }
                if (state.completeRoster?.source == DataSource.CACHE)
                    walkStatusItem { WalkMessage(stringResource(if (state.lens == InspectionLens.HEALTH)
                        R.string.inspection_health_lens_offline else R.string.inspection_filter_offline)) }
            }
            if (careDataUnknown) walkStatusItem { WalkMessage(stringResource(R.string.inspection_filter_care_data_pending)) }
            if (state.lens == InspectionLens.FEED) walkStatusItem {
                WalkMessage(stringResource(R.string.inspection_feed_data_pending))
            }
            if (visiblePigs != null) {
                if ((fullRosterView && (state.stageFilter != null || state.conditionFilter != null || state.batchFilter != null)) ||
                    (!fullRosterView && page != null && (page.request.offset > 0 || (page.total ?: page.pigs.size) > page.pigs.size))) walkStatusItem {
                    val start = if (!fullRosterView) page!!.request.offset +
                        if (page.pigs.isEmpty()) 0 else 1 else 0
                    val end = if (!fullRosterView) page!!.request.offset + page.pigs.size
                        else visiblePigs.size
                    if (fullRosterView && (state.stageFilter != null || state.conditionFilter != null || state.batchFilter != null))
                        Text(stringResource(R.string.inspection_filter_result, end, healthRoster!!.total),
                            fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)
                    else if (!fullRosterView && (page!!.request.offset > 0 || (page.total ?: end) > page.pigs.size))
                        Text(stringResource(R.string.inspection_page_range, start, end, page.total ?: end),
                            fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)

                }
                if (visiblePigs.isEmpty() && !careDataUnknown) walkStatusItem { WalkMessage(stringResource(when {
                    state.stageFilter != null || state.conditionFilter != null ||
                        state.batchFilter != null || state.careFilter != null -> R.string.inspection_filter_empty
                    state.lens == InspectionLens.ALL -> R.string.inspection_no_pigs
                    else -> R.string.inspection_health_lens_empty
                })) }
                groups.forEach { (penCode, pigs) ->
                    val (tagged, untagged) = splitGroups.getValue(penCode)
                    item(key = "pen-$penCode", contentType = "pen-header") {
                        InspectionPenSegment(first = true, last = tagged.isEmpty() && untagged.isEmpty(),
                            landed = landedPen == penCode, active = landingVisible) {
                            Column {
                                val penNumber = pigs.firstOrNull()?.location?.penNumber
                                val penLabel = if (penCode.isEmpty()) stringResource(R.string.inspection_unknown_pen)
                                    else if (penNumber != null && penNumber > 0) stringResource(R.string.inspection_pen_number, penNumber)
                                    else stringResource(R.string.inspection_pen_code, penCode)
                                Row(Modifier.fillMaxWidth().background(androidx.compose.animation.animateColorAsState(
                                    if(landedPen==penCode&&landingVisible&&pigs.any{it.health?.triage in setOf("Emergency","Priority")})colors.amberWash else colors.surface,
                                    androidx.compose.animation.core.tween(700),label="pen header landing").value).padding(horizontal = 12.dp),
                                    verticalAlignment = Alignment.CenterVertically) {
                                    Row(Modifier.weight(1f).heightIn(min = 48.dp)
                                        .clickable(enabled = penCode.isNotEmpty(), role = Role.Button) { onPenOpen(penCode) }
                                        .testTag("walk-pen-$penCode"), verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                        Text(penLabel, fontFamily = SentriType.mono, fontSize = 14.sp,
                                            fontWeight = FontWeight.SemiBold, color = colors.ink)
                                        Text(stringResource(R.string.inspection_pen_shown_count, pigs.size),
                                            fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)
                                        if (unitMaintenance?.maintenance?.value?.open?.any { it.penCode == penCode } == true)
                                            SentriIcon("wrench", stringResource(R.string.pen_page_fault), Modifier.size(15.dp), colors.amber)
                                        if (penCode.isNotEmpty()) SentriIcon("chevron", null, Modifier.size(13.dp), colors.muted)
                                    }
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                        SentriIcon("feed", null, Modifier.size(15.dp), colors.muted)
                                        Text(stringResource(R.string.inspection_pen_feed_unknown), fontFamily = SentriType.sans,
                                            fontSize = 11.sp, color = colors.muted)
                                    }
                                }
                                HorizontalDivider(color = colors.line)

                            }
                        }
                    }
                    items(tagged, key = { "pig-${it.id}" }, contentType = { "pig" }) { pig ->
                        val last = pig.id == tagged.lastOrNull()?.id && untagged.isEmpty()
                        InspectionPenSegment(last = last, landed = landedPen == penCode, active = landingVisible) {
                            Column {
                                InspectionAnimalRow(pig, pig.id in state.selectedPigs,
                                    { onPigSelection(pig.id) }, { selectedPig = pig; onPigOpen(pig.id) })
                                if (!last) HorizontalDivider(Modifier.padding(horizontal = 1.dp), color = colors.rule)
                            }
                        }
                    }
                    if (untagged.isNotEmpty()) item(key = "untagged-$penCode", contentType = "untagged") {
                        InspectionPenSegment(last = true, landed = landedPen == penCode, active = landingVisible) {
                            UntaggedGroupRow(untagged.size, selectedGroups[penCode], {
                                selectedGroups = if (penCode in selectedGroups) selectedGroups - penCode
                                    else selectedGroups + (penCode to untagged.size)
                            }, { groupCountCode = penCode }, untagged.flatMap { recordedConditionNames(it) }
                                .groupingBy { it }.eachCount().map { (name, n) -> "$name · $n" },
                                untagged.flatMap { recordedDiseaseNames(it) }.toSet())
                        }
                    }
                }
                if (!fullRosterView) walkStatusItem {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        if (page!!.request.offset > 0) SentriButton(stringResource(R.string.inspection_previous), onPrevious,
                            Modifier.weight(1f), primary = false)
                        if (page.total?.let { page.request.offset + page.pigs.size < it } == true)
                            SentriButton(stringResource(R.string.inspection_next), onNext,
                                Modifier.weight(1f), primary = false)
                    }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
        if (selectionCount > 0) SelectionDock(selectionCount,
            onReview = { selectedOpen = true }, onActions = openSelectionActions)
        WalkToolDock(
            onPens = { penMapOpen = true; onPenMapOpen() },
            onScan = { scanOpen = true },
            onSearch = { searchDraft = ""; findOpen = true; onFind("") },
            showMap = state.penRoster?.value?.let { (it.registeredPens?.size ?: it.pens.size) > 1 } ?: true)

    }
    } // Full-page navigation; Sheets below remain separate overlays.
    }
    }
    selectedPig?.takeUnless { historyOpen }?.let { pig ->
        val detail = state.pigDetail.takeIf { state.pigDetailId == pig.id }
        val absent = detail?.let { it.source == DataSource.NETWORK && it.value == null } == true
        val shown = detail?.value ?: pig
        val shownFromHealthSnapshot = !absent && detail?.value == null && state.lens == InspectionLens.HEALTH &&
            state.completeRoster?.takeIf { it.source == DataSource.CACHE }?.value?.pigs
                ?.any { it.id == pig.id } == true
        val activeCondition = selectedCondition?.takeIf { it.pigId == pig.id }
        @Composable fun RecordLayer(condition: RecordedConditionRead?) {
        val conditionUnchanged = condition?.let { selected ->
            if (selected.disease) detail?.value?.health?.diseases?.any {
                it.id == selected.catalogId && it.createdAt == selected.createdAt
            } == true else detail?.value?.health?.symptoms?.any {
                it.id == selected.catalogId && it.createdAt == selected.createdAt
            } == true
        } == true
        // Each level starts at the top when returning from a condition to the pig profile.
        key(condition) {
        InspectionProfileSurface(condition!=null,condition?.name ?: pigLabel(shown),
            listOfNotNull(shown.location?.unit?.let{if(verificationChinese)it.nameCn else it.nameEn}?:localUnitName(unit),shown.location?.penLocation,inspectionRosterDetail(shown)).joinToString(" · "),
            stringResource(R.string.home_back),
            stringResource(R.string.home_close),
            { if (condition != null) selectedCondition = null else closePigDetail() },
            onClose = closePigDetail, blocked=singlePigActionsOpen || activeCondition!=null || pigLogOpen || treatmentPigs.isNotEmpty() || verificationAction!=null || verificationRecordsOpen || healthDraft!=null,
            footerContent = if(condition==null) ({ close ->
                Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                    SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,leadingIcon="back")
                    SentriButton(stringResource(R.string.inspection_actions_title),{singlePigActionsOpen=true},Modifier.weight(1f),
                        enabled=detail?.value?.let{it.lifecycle=="ACTIVE"&&it.farmId==unit.farmId&&it.location?.unitId==unit.id}==true)
                }
            }) else null, hosted = profileEntry != null && condition == null) {
            if (state.pigDetailId == pig.id && state.pigDetailLoading)
                WalkMessage(stringResource(R.string.inspection_detail_loading))
            if (state.pigDetailId == pig.id && state.pigDetailFailed)
                WalkMessage(stringResource(R.string.inspection_detail_failed))
            if (detail?.source == DataSource.CACHE || shownFromHealthSnapshot)
                WalkMessage(stringResource(R.string.inspection_detail_offline))
            if (state.pigDetailFailed || detail?.source == DataSource.CACHE)
                SentriButton(stringResource(R.string.inspection_detail_refresh), { onPigOpen(pig.id) },
                    Modifier.fillMaxWidth(), primary = false, enabled = !state.pigDetailLoading)
            if (condition != null) {
                if (absent) WalkMessage(stringResource(R.string.inspection_detail_missing))
                else if (detail?.source == DataSource.NETWORK && !conditionUnchanged)
                    WalkMessage(stringResource(R.string.inspection_condition_changed))
                Text(condition.kindLabel, fontFamily = SentriType.sans, fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold, color = colors.ink)
                recordedConditionMeta(condition.createdAt, condition.operator)?.let { meta ->
                    Text(meta, fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
                }
                Text(stringResource(R.string.inspection_condition_care_unavailable),
                    fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
                if (condition.category != null || condition.description != null)
                    SentriPanel(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(stringResource(R.string.inspection_condition_catalog_info),
                                fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
                            condition.category?.let { Text(it, fontFamily = SentriType.sans,
                                fontSize = 13.sp, color = colors.muted) }
                            condition.description?.let { Text(it, fontFamily = SentriType.sans,
                                fontSize = 13.sp, color = colors.ink) }
                        }
                    }
                detail?.value?.takeIf { conditionUnchanged && it.lifecycle == "ACTIVE" && it.location?.unitId == unit.id }
                    ?.let { current -> SentriButton(stringResource(R.string.treatment_draft_title), {
                        if (enableActionVerification) openVerification(InspectionVerifyAction.TREAT, listOf(current))
                        else treatmentPigs = listOf(current)
                        onTreatmentOpen()
                    }, Modifier.fillMaxWidth(), primary = false) }
            } else {
            if (recordedConditionNames(shown).isNotEmpty()) {
                Text(stringResource(R.string.inspection_recorded_conditions),
                    fontFamily = SentriType.sans, fontSize = 14.sp, fontWeight = FontWeight.SemiBold,
                    color = colors.ink)
            }
            if (absent) Text(stringResource(R.string.inspection_detail_missing),
                fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            else if (shown.conditions != null && healthState != null) {
                InspectionConditionSummary(shown, markedId = initialFindingId.takeIf { shown.id == profileEntry?.id }, onFinding = { condition ->
                    healthTrail = emptyList(); openHealth(InspectionHealthAction.FINDING, listOf(shown), condition.id)
                }, onTasks = { healthTrail = emptyList(); openHealth(InspectionHealthAction.TASKS, listOf(shown)) })
            }
            else if(shown.health!=null) {
                val diseases = shown.health.diseases.filter { it.detail?.let{d->d.nameCn.isNotBlank()||d.nameEn.isNotBlank()}==true }
                val symptoms = shown.health.symptoms.filter { it.detail?.let{d->d.nameCn.isNotBlank()||d.nameEn.isNotBlank()}==true }
                if (diseases.isNotEmpty() || symptoms.isNotEmpty()) {
                    val chinese = LocalConfiguration.current.locales[0].language == "zh"
                    SentriPanel(Modifier.fillMaxWidth()) {
                        Column {
                            diseases.forEach { disease ->
                                val name = disease.detail?.let { if (chinese) it.nameCn else it.nameEn }
                                    ?.takeIf(String::isNotBlank)
                                    ?: stringResource(R.string.inspection_unknown_disease)
                                val kind = stringResource(R.string.inspection_catalog_diseases)
                                InspectionConditionRecordRow(name, profileAgeDays(disease.createdAt)?.let{stringResource(R.string.ir_days,it.toInt())}, "bug",
                                    if (detail?.value != null) ({ selectedCondition = RecordedConditionRead(
                                        pig.id, name, kind, disease.createdAt, disease.operator,
                                        disease.id, true,
                                        disease.detail?.let { catalogName(it.categoryCn, it.categoryEn, chinese) }
                                            ?.takeIf(String::isNotBlank),
                                        disease.detail?.let { catalogName(it.descriptionCn, it.descriptionEn, chinese) }
                                            ?.takeIf(String::isNotBlank)) }) else null,
                                    trailing = kind)
                            }
                            symptoms.forEach { symptom ->
                                val name = symptom.detail?.let { if (chinese) it.nameCn else it.nameEn }
                                    ?.takeIf(String::isNotBlank)
                                    ?: stringResource(R.string.inspection_unknown_symptom)
                                val kind = stringResource(R.string.inspection_catalog_symptoms)
                                InspectionConditionRecordRow(name, profileAgeDays(symptom.createdAt)?.let{stringResource(R.string.ir_days,it.toInt())}, "monitor",
                                    if (detail?.value != null) ({ selectedCondition = RecordedConditionRead(
                                        pig.id, name, kind, symptom.createdAt, symptom.operator,
                                        symptom.id, false,
                                        symptom.detail?.let { catalogName(it.partCn, it.partEn, chinese) }
                                            ?.takeIf(String::isNotBlank),
                                        symptom.detail?.let { catalogName(it.descriptionCn, it.descriptionEn, chinese) }
                                            ?.takeIf(String::isNotBlank)) }) else null,
                                    trailing = kind)
                            }
                        }
                    }
                }
            }
            if (!absent) InspectionPigRecord(shown,productionTasks,onProductionTaskOpen,productionTaskContent,readFeed=readPigFeed,onLogOpen={pigLogOpen=true},onPregnancySave=onPregnancySave,onPregnancyLoad=onPregnancyLoad,onPregnancyRecover=onPregnancyRecover,returnHeat=returnHeat,heatCheck=heatCheck,matingQuick=matingQuick,farrowingQuick=farrowingQuick,pigletQuick=pigletQuick,postpartumQuick=postpartumQuick,weaningQuick=weaningQuick,taskMark=taskMark,growingQuick=growingQuick)
            if (detail?.value?.location?.unitId?.let { it != unit.id } == true)
                Text(stringResource(if (pig.location?.unitId == unit.id)
                    R.string.inspection_detail_moved else R.string.inspection_detail_other_unit),
                    fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)

            }
        }
        }
        }
        RecordLayer(null)
        activeCondition?.takeUnless { treatmentPigs.isNotEmpty() || verificationAction != null || verificationRecordsOpen }?.let { RecordLayer(it) }
    }
    Box(Modifier.fillMaxSize()) {
        com.sentri.nativeapp.therapy.TreatmentDraftRoute(treatmentPigs, medicineDirectory, onRefreshMedicines,
            onBack = { treatmentPigs = emptyList(); treatmentVerification = false }, conditionName = selectedCondition?.name,
            fixedCondition = selectedCondition?.let { condition ->
                com.sentri.nativeapp.therapy.TreatmentConditionKey(
                    if (condition.disease) com.sentri.nativeapp.therapy.TreatmentConditionKind.DISEASE
                    else com.sentri.nativeapp.therapy.TreatmentConditionKind.SYMPTOM, condition.catalogId)
            }, onVerificationSave = if (treatmentVerification) ({ draft, medicine, method ->
                saveVerification(VerifyInput(InspectionVerifyAction.TREAT, draft.pigIds,
                    note = draft.note, treatment = draft, treatmentLabel = medicine, methodLabel = method))
                treatmentPigs = emptyList()
                treatmentVerification = false
            }) else null)

    if (verificationAction == InspectionVerifyAction.FEED) {
            val ids = verificationSubjects.map(PigProfile::id)
            val targets = ids.map(verification.feedPigs::getValue)
            val draft = verification.feedDrafts[feedDraftKey(ids)] ?: FeedEditDraft.open(targets)
            FeedAdjustmentPage(targets, draft,
                onDraftChange = { next -> verification = verification.copy(feedDrafts = verification.feedDrafts + (feedDraftKey(ids) to next)) },
                onDismiss = { verificationAction = null },
                onClose = { verificationAction = null; actionsOpen = false; singlePigActionsOpen = false }, onSave = {
                    saveVerification(VerifyInput(InspectionVerifyAction.FEED, ids,
                        feedDraft = draft, note = draft.note, until = draft.until, percent = draft.percent,
                        feedMode = when (draft.mode) { FeedEditMode.KEEP -> "keep"; FeedEditMode.ADJUST -> "adjust"
                            FeedEditMode.HOLD -> "hold"; FeedEditMode.STOP -> "stop"; FeedEditMode.RESET -> "resume" }))
                    verificationAction = null
                })
    }
    }
    if(pigLogOpen) selectedPig?.let { pig ->
        val shown=state.pigDetail.takeIf{state.pigDetailId==pig.id}?.value?:pig
        val lease = state.lease
        InspectionPigLogRoute(stringResource(R.string.ir_log) + " · " + pigLabel(shown), pigRecordActivities(shown),
            readNotes = if (lease != null && pigNotes != null) ({ cached -> pigNotes.history(lease, pig.id, cached).value }) else null,
            onBack = { pigLogOpen = false })
    }
    if (actionsOpen && state.selectedPigs.isNotEmpty()) {
        val reviewActive = state.treatmentValidationLoading || state.treatmentValidation != null ||
            state.treatmentValidationProblem != null
        if (reviewActive) TreatmentSelectionReviewSheet(state, onDismiss = onTreatmentReviewClose,
            onRetry = onTreatmentValidate, onContinue = {
                val verified = state.treatmentValidation?.eligible.orEmpty()
                if (verified.isEmpty()) return@TreatmentSelectionReviewSheet
                treatmentPigs = verified
                onTreatmentReviewClose()
                onTreatmentOpen()
            })
        else {
            val eligible = state.selectedPigs.values.filter {
                it.lifecycle == "ACTIVE" && it.farmId == unit.farmId && it.location?.unitId == unit.id
            }
            InspectionActionsSheet(state.selectedPigs.values.toList(), onDismiss = { actionsOpen = false },
                onTreat = if (eligible.isEmpty()) null else onTreatmentValidate,
                onHealth = healthState?.let { { action -> openVerification(action, state.selectedPigs.values.toList()) } },
                onVerify = if (enableActionVerification) ({ action -> openVerification(action, state.selectedPigs.values.toList()) }) else null,
                onMove = { moveGroups = emptyMap(); moveSubjects = state.selectedPigs.values.toList() },
                onNote = pigNotes?.let { { openVerification(InspectionVerifyAction.NOTE, state.selectedPigs.values.toList()) } },
                productionTasks = productionTasks, onProductionTaskOpen = onProductionTaskOpen, productionTaskContent = productionTaskContent,
                careSession = verification, serverConditions = healthState != null, onPregnancySave=onPregnancySave, onPregnancyLoad=onPregnancyLoad, onPregnancyRecover=onPregnancyRecover, returnHeat=returnHeat, heatCheck=heatCheck, heatRecord=heatRecord, matingQuick=matingQuick, pregnantRecord=pregnantRecord, abortionRecord=abortionRecord, farrowingQuick=farrowingQuick, farrowingEntry=farrowingEntry, pigletQuick=pigletQuick, postpartumQuick=postpartumQuick, weaningQuick=weaningQuick, taskMark=taskMark, growingQuick=growingQuick, batchMembership=batchMembership,pigIdentity=pigIdentity,breederRole=breederRole, onSubjectOpen = { pig -> actionsOpen = false; singlePigActionsOpen = false; selectedPig = pig; onPigOpen(pig.id) })
        }
    }
    if (singlePigActionsOpen) selectedPig?.let { pig ->
        val latest = state.pigDetail.takeIf { state.pigDetailId == pig.id }?.value
        val current = latest?.takeIf { it.lifecycle == "ACTIVE" && it.location?.unitId == unit.id }
        InspectionActionsSheet(listOf(latest ?: pig), onDismiss = { singlePigActionsOpen = false },
            onTreat = current?.let { confirmed -> {
                treatmentPigs = listOf(confirmed)
                onTreatmentOpen()
            } },
            onHealth = healthState?.let { { action -> openVerification(action, listOf(latest ?: pig)) } },
            onVerify = if (enableActionVerification) ({ action -> openVerification(action, listOf(latest ?: pig)) }) else null,
            onMove = { moveGroups = emptyMap(); moveSubjects = listOf(latest ?: pig) },
            onNote = pigNotes?.let { { openVerification(InspectionVerifyAction.NOTE, listOf(latest ?: pig)) } },
                productionTasks = productionTasks, onProductionTaskOpen = onProductionTaskOpen, productionTaskContent = productionTaskContent,
                careSession = verification, serverConditions = healthState != null, onPregnancySave=onPregnancySave, onPregnancyLoad=onPregnancyLoad, onPregnancyRecover=onPregnancyRecover, returnHeat=returnHeat, heatCheck=heatCheck, heatRecord=heatRecord, matingQuick=matingQuick, pregnantRecord=pregnantRecord, abortionRecord=abortionRecord, farrowingQuick=farrowingQuick, farrowingEntry=farrowingEntry, pigletQuick=pigletQuick, postpartumQuick=postpartumQuick, weaningQuick=weaningQuick, taskMark=taskMark, growingQuick=growingQuick, batchMembership=batchMembership,pigIdentity=pigIdentity,breederRole=breederRole, onSubjectOpen = { pig -> actionsOpen = false; singlePigActionsOpen = false; selectedPig = pig; onPigOpen(pig.id) })
    }
    verificationAction?.takeIf { it != InspectionVerifyAction.FEED }?.let { action ->
        InspectionVerificationForm(action, verificationSubjects, verification,
            state.catalog?.value, state.catalogLoading, onCatalogOpen, state.penRoster?.value, onPenMapOpen,
            onDismiss = { if (!savingPigNote) verificationAction = null }, onAction = { verificationAction = it },
            saving = savingPigNote, saveFailed = pigNoteFailed, saveFailureLabel = R.string.fr_note_save_failed,
            showNoteDuration = pigNotes == null, sharedPigNote = pigNotes != null, batchPigNote = verificationSubjects.size > 1,
            onSave = { input ->
                val lease = state.lease
                if (action == InspectionVerifyAction.NOTE && pigNotes != null && lease != null) {
                    if (!savingPigNote) {
                        savingPigNote = true
                        pigNoteFailed = false
                        noteScope.launch {
                            try {
                                pigNotes.save(lease, input.pigIds, input.note, batch = verificationSubjects.size > 1)
                                verificationAction = null
                                actionsOpen = false
                                singlePigActionsOpen = false
                                feedbackMessage = R.string.hu_saved
                                healthSubjects = verificationSubjects
                                healthFeedback = true
                                onPigNotesSaved(input.pigIds)
                            } catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
                            catch (_: Exception) { pigNoteFailed = true }
                            finally { savingPigNote = false }
                        }
                    }
                } else {
                    saveVerification(input)
                    verificationAction = null
                }
            })
    }
    (healthTrail + listOfNotNull(healthDraft)).distinct().forEach { draft -> key(draft) { healthState?.let { live ->
        Box(Modifier.fillMaxSize()) {
            InspectionHealthRoute(healthSubjects, draft, live, medicineDirectory, onTreatmentOpen, unit.farmId,
                onBack = { healthDraft = healthTrail.lastOrNull(); healthTrail = healthTrail.dropLast(1) },
                onSaved = {
                    if (externalActionActive) {
                        val entryId = consumedActionEntry
                        val accepted = live.acceptedRequest
                        if (entryId != null && accepted?.status == com.sentri.nativeapp.health.HealthRequestStatus.ACCEPTED)
                            onActionEntryHealthSaved(entryId, accepted)
                    }
                    healthDrafts.entries.removeAll { it.value === draft }
                    if (healthTrail.isEmpty()) { actionsOpen = false; singlePigActionsOpen = false }
                    healthDraft = healthTrail.lastOrNull(); healthTrail = healthTrail.dropLast(1)
                    feedbackMessage = when {
                        live.locallySavedTreatment -> R.string.treatment_saved_local_only
                        draft.action == InspectionHealthAction.TREAT -> R.string.hu_treatment_recorded
                        else -> R.string.hu_saved
                    }
                    healthFeedback = true
                }, onFindingAction = { action, conditionId ->
                    healthTrail = healthTrail + draft
                    openHealth(action, healthSubjects, conditionId)
                }, savedFeedback = if (healthFeedback) ({
                    HealthSavedFeedback(stringResource(feedbackMessage),
                        if (healthSubjects.size == 1) healthPigLabel(healthSubjects.single()) else stringResource(R.string.hu_pigs_count, healthSubjects.size))
                }) else null)
        }
    } } }
    if (healthFeedback && healthDraft == null) Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        Box(Modifier.padding(18.dp).padding(bottom = 64.dp)) {
            HealthSavedFeedback(stringResource(feedbackMessage),
                if (healthSubjects.size == 1) healthPigLabel(healthSubjects.single()) else stringResource(R.string.hu_pigs_count, healthSubjects.size))
        }
    }
    if (verificationRecordsOpen) InspectionVerificationRecords(verification.records,
        onDismiss = { verificationRecordsOpen = false })
    searchTransferCandidate?.let { candidate ->
        CrossUnitScanTransferSheet(unit, candidate, state.penRoster, state.penRosterLoading,
            state.penRosterFailed, onDismiss = {
                searchTransferCandidate = null
                findOpen = true
            }, onRetryPens = onPenMapOpen, onProfile = { searchTransferCandidate = null; returnToFindAfterPig = true; selectedPig = candidate; onPigOpen(candidate.id) })
    }
    groupCountCode?.let { code ->
        val max = (state.completeRoster?.value?.pigs ?: groups[code].orEmpty())
            .count { it.location?.penLocation == code && !it.hasWalkIdentity() }
        if(max>0) UntaggedCountSheet(code,max,selectedGroups[code],{groupCountCode=null}) {
            selectedGroups = if (it == 0) selectedGroups - code else selectedGroups + (code to it)
            groupCountCode = null
        }
    }
    if (groupActions) SentriSheet(stringResource(R.string.inspection_actions_title),
        stringResource(R.string.home_back), stringResource(R.string.home_close), { groupActions = false },
        centeredTitle = true, headerContent = { Text(stringResource(R.string.inspection_selected_count, selectionCount)) }) {
        SentriActionGrid(listOf(
            SentriActionTile("verify-action-CONDITION", stringResource(R.string.inspection_verify_tile_condition),
                "condition", stringResource(R.string.ir_group_pending), {}, enabled = false),
            SentriActionTile("verify-action-TRANSFER", stringResource(R.string.inspection_verify_tile_transfer),
                "transfer", stringResource(verifyActionLabel(InspectionVerifyAction.TRANSFER)), {
                    moveGroups = selectedGroups
                    moveSubjects = state.selectedPigs.values.toList()
                }, enabled = state.selectedPigs.values.all { it.lifecycle == "ACTIVE" })
        ))
        SentriRow(stringResource(R.string.inspection_selected_title), null, null, {
            groupActions = false
            selectedOpen = true
        })
    }
    movePenSource?.let { (code, pigs) ->
        SentriPageRoute(true, { movePenSource = null }, windowed = true) {
            MovePenSubjects(code, pigs, { movePenSource = null }, unitName = localUnitName(unit), onNext = { identified, count ->
                moveGroups = if (count > 0) mapOf(code to count) else emptyMap()
                moveSubjects = identified
            })
        }
    }
    moveSubjects?.let { pigs ->
        SentriPageRoute(true, { moveSubjects = null }, windowed = true) {
            val unknown = stringResource(R.string.inspection_unknown_pen)
            val identified = pigs.groupBy { it.location?.penLocation ?: unknown }
            val sources = (identified.keys + moveGroups.keys).associateWith { code ->
                (identified[code].orEmpty().map { pigLabel(it) } + listOfNotNull(moveGroups[code]?.let {
                    stringResource(R.string.ir_selected_group, it)
                })).joinToString(" · ")
            }
            com.sentri.nativeapp.home.MoveDestinationPage(moveUnits.ifEmpty { listOf(unit) }, unit.id,
                pigs.mapNotNull { it.location?.penLocation }.toSet() + moveGroups.keys,
                stringResource(R.string.inspection_selected_count, pigs.size + moveGroups.values.sum()),
                { id, cached -> readMoveRoster?.invoke(id, cached) ?: state.penRoster?.value?.takeIf { it.unitId == id } },
                { moveSubjects = null }, reviewSources = sources, anonymousOrigins = moveGroups.keys, incoming = pigs.size.toLong() + moveGroups.values.sum())
        }
    }
    if (penMapOpen) InspectionPenMapSheet(state.penRoster, state.penRosterLoading, state.penRosterFailed,
        groups, state.lens != InspectionLens.ALL || state.stageFilter != null || state.conditionFilter != null ||
            state.batchFilter != null || state.careFilter != null, verification.pigs,
        landedPen ?: state.penCode ?: walkListState.currentKey("pen-")?.removePrefix("pen-"),
        onBack = { penMapOpen = false }, onRetry = onPenMapOpen,
        onChoose = { destination ->
            penMapOpen = false
            if (destination in groups) landedPen = destination else onPenOpen(destination)
        }, peekRow = { pig ->
            Column(Modifier.fillMaxWidth().padding(top = 9.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(pigLabel(pig), Modifier.weight(1f), fontFamily = SentriType.mono, fontSize = 14.sp, color = colors.ink)
                    recordedConditionNames(pig).firstOrNull()?.let { name ->
                        Text(name, fontFamily = SentriType.sans, fontSize = 12.sp,
                            color = if (name in recordedDiseaseNames(pig)) colors.red else colors.muted)
                    }
                }
                Text(inspectionRosterDetail(pig), fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            }
        })
    if (walkLogOpen) SentriSheet(stringResource(R.string.inspection_walk_log_title),
        stringResource(R.string.home_back), stringResource(R.string.home_close), { walkLogOpen = false }) {
        if (enableActionVerification) SentriRow(stringResource(R.string.inspection_verify_history),
            verification.records.size.toString(), "clock", { walkLogOpen = false; verificationRecordsOpen = true })
        state.localCheckIn?.let { receipt -> SentriRow(stringResource(R.string.inspection_local_check_in_open),
            stringResource(checkInStatusText(receipt.status)), "check", {
                walkLogOpen = false; checkInReceiptWaiting = false; checkInReceiptOpen = true
            }) }
        EarlierCheckInNotices(state)
        SentriRow(stringResource(R.string.inspection_check_in_history_open), null, "clock", {
            walkLogOpen = false; checkInHistoryOpen = true; onCheckInHistoryOpen()
        })
        SentriRow(stringResource(R.string.inspection_refresh), null, null, { walkLogOpen = false; onRefresh() })
    }
    if (maintenanceOpen) SentriSheet(stringResource(R.string.connected_unit_maintenance_title),
        stringResource(R.string.home_back), stringResource(R.string.home_close), { maintenanceOpen = false }) {
        HomeUnitMaintenanceDetail(scopedMaintenance, onRetry = onMaintenanceRetry,
            onOpenFault = { issue -> maintenanceOpen = false; onMaintenanceFaultOpen(issue) })
    }
    if (filterOpen) InspectionFilterSheet(
        draft = filterDraft ?: InspectionFilterDraft(state.stageFilter, state.conditionFilter, state.careFilter),
        onDraftChange = { filterDraft = it }, roster = state.completeRoster,
        loading = state.completeRosterLoading, failed = state.completeRosterFailed,
        lens = state.lens, batch = state.batchFilter, onRetry = onFilterOpen,
        onDismiss = { filterOpen = false }, onApply = { draft ->
            onFilterApply(draft.stage, draft.condition, state.batchFilter, draft.care)
            filterDraft = null
            filterOpen = false
        })
    if (catalogOpen) SentriSheet(stringResource(R.string.inspection_catalog_title),
        stringResource(R.string.home_back), stringResource(R.string.home_close), { catalogOpen = false }) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {

            SentriField(catalogQuery, { catalogQuery = it }, stringResource(R.string.inspection_catalog_search), Modifier.fillMaxWidth())
            if (state.catalogLoading) Text(stringResource(R.string.inspection_catalog_loading),
                fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            if (state.catalogFailed) Text(stringResource(R.string.inspection_catalog_failed),
                fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            if (state.catalog?.source == DataSource.CACHE) Text(stringResource(R.string.inspection_catalog_offline),
                fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            state.catalog?.value?.let { catalog ->
                val query = catalogQuery.trim().lowercase(Locale.ROOT)
                val chinese = LocalConfiguration.current.locales[0].language == "zh"
                val symptomKind = stringResource(R.string.inspection_catalog_symptoms)
                val diseaseKind = stringResource(R.string.inspection_catalog_diseases)
                val diseases = catalog.diseases.filter { item -> query.isEmpty() ||
                    listOf(item.nameCn, item.nameEn, item.abbrCn, item.abbrEn, item.categoryCn,
                        item.categoryEn).any { it.lowercase(Locale.ROOT).contains(query) } }
                val symptoms = catalog.symptoms.filter { item -> query.isEmpty() ||
                    listOf(item.nameCn, item.nameEn, item.partCn, item.partEn).any {
                        it.lowercase(Locale.ROOT).contains(query) } }
                if (diseases.isEmpty() && symptoms.isEmpty())
                    Text(stringResource(R.string.inspection_catalog_empty), fontFamily = SentriType.sans,
                        fontSize = 13.sp, color = colors.muted)
                if (symptoms.isNotEmpty()) {
                    SentriSectionHeading(stringResource(R.string.inspection_catalog_symptoms),
                        meta = symptoms.size.toString())
                    if (query.isNotEmpty()) SentriPanel(Modifier.fillMaxWidth()) {
                        Column { symptoms.forEach { item ->
                            SentriRow(catalogName(item.nameCn, item.nameEn, chinese),
                                catalogName(item.partCn, item.partEn, chinese).takeIf(String::isNotBlank), null, {
                                    catalogDetail = CatalogReadDetail(catalogName(item.nameCn, item.nameEn, chinese),
                                        symptomKind,
                                        catalogName(item.partCn, item.partEn, chinese).takeIf(String::isNotBlank),
                                        catalogName(item.descriptionCn, item.descriptionEn, chinese).takeIf(String::isNotBlank))
                                })
                        } }
                    } else symptoms.groupBy { it.partCn.trim() to it.partEn.trim() }
                        .entries.sortedBy { catalogName(it.key.first, it.key.second, chinese) }
                        .forEach { (part, items) ->
                            val groupKey = "symptom:${part.first}:${part.second}"
                            CatalogGroupPanel(catalogName(part.first, part.second, chinese)
                                .ifBlank { stringResource(R.string.inspection_catalog_uncategorized) },
                                items.size, groupKey in expandedCatalogGroups, {
                                    expandedCatalogGroups = if (groupKey in expandedCatalogGroups)
                                        expandedCatalogGroups - groupKey else expandedCatalogGroups + groupKey
                                }) {
                                items.forEach { item ->
                                    SentriRow(catalogName(item.nameCn, item.nameEn, chinese), null, null, {
                                        catalogDetail = CatalogReadDetail(catalogName(item.nameCn, item.nameEn, chinese),
                                            symptomKind,
                                            catalogName(item.partCn, item.partEn, chinese).takeIf(String::isNotBlank),
                                            catalogName(item.descriptionCn, item.descriptionEn, chinese).takeIf(String::isNotBlank))
                                    })
                                }
                            }
                        }
                }
                if (diseases.isNotEmpty()) {
                    SentriSectionHeading(stringResource(R.string.inspection_catalog_diseases),
                        meta = diseases.size.toString())
                    if (query.isNotEmpty()) SentriPanel(Modifier.fillMaxWidth()) {
                        Column { diseases.forEach { item ->
                            SentriRow(catalogName(item.nameCn, item.nameEn, chinese),
                                catalogName(item.categoryCn, item.categoryEn, chinese).takeIf(String::isNotBlank), null, {
                                    catalogDetail = CatalogReadDetail(catalogName(item.nameCn, item.nameEn, chinese),
                                        diseaseKind,
                                        catalogName(item.categoryCn, item.categoryEn, chinese).takeIf(String::isNotBlank),
                                        catalogName(item.descriptionCn, item.descriptionEn, chinese).takeIf(String::isNotBlank))
                                })
                        } }
                    } else diseases.groupBy { it.categoryCn.trim() to it.categoryEn.trim() }
                        .entries.sortedBy { catalogName(it.key.first, it.key.second, chinese) }
                        .forEach { (category, items) ->
                            val groupKey = "disease:${category.first}:${category.second}"
                            CatalogGroupPanel(catalogName(category.first, category.second, chinese)
                                .ifBlank { stringResource(R.string.inspection_catalog_uncategorized) },
                                items.size, groupKey in expandedCatalogGroups, {
                                    expandedCatalogGroups = if (groupKey in expandedCatalogGroups)
                                        expandedCatalogGroups - groupKey else expandedCatalogGroups + groupKey
                                }) {
                                items.forEach { item ->
                                    SentriRow(catalogName(item.nameCn, item.nameEn, chinese), null, null, {
                                        catalogDetail = CatalogReadDetail(catalogName(item.nameCn, item.nameEn, chinese),
                                            diseaseKind,
                                            catalogName(item.categoryCn, item.categoryEn, chinese).takeIf(String::isNotBlank),
                                            catalogName(item.descriptionCn, item.descriptionEn, chinese).takeIf(String::isNotBlank))
                                    })
                                }
                            }
                        }
                }
            }
        }
    }
    catalogDetail?.let { detail ->
        SentriSheet(detail.name, stringResource(R.string.home_back), stringResource(R.string.home_close), {
            catalogDetail = null
        }, onClose = { catalogDetail = null; catalogOpen = false }) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {

                if (state.catalog?.source == DataSource.CACHE)
                    Text(stringResource(R.string.inspection_catalog_offline), fontFamily = SentriType.sans,
                        fontSize = 12.sp, color = colors.muted)
                SentriPanel(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(detail.kind, fontFamily = SentriType.sans, fontSize = 14.sp, color = colors.ink)
                        detail.category?.let { Text(it, fontFamily = SentriType.sans,
                            fontSize = 13.sp, color = colors.muted) }
                        detail.description?.let { Text(it, fontFamily = SentriType.sans,
                            fontSize = 13.sp, color = colors.ink) }
                    }
                }
            }
        }
    }
    if (confirmCheckIn) SentriSheet(stringResource(R.string.inspection_finish),
        stringResource(R.string.home_back), stringResource(R.string.home_close), { confirmCheckIn = false }) {
        Text(stringResource(R.string.inspection_check_in_explanation), fontFamily = SentriType.sans,
            fontSize = 13.sp, color = colors.muted)
        SentriButton(stringResource(R.string.inspection_check_in), {
            confirmCheckIn = false
            previousCheckInOperationId = state.localCheckIn?.operationId
            checkInReceiptWaiting = true
            checkInReceiptOpen = true
            onCheckIn()
        }, Modifier.fillMaxWidth(), enabled = !state.saving)
    }
    if (checkInReceiptOpen) SentriSheet(stringResource(R.string.inspection_local_check_in_title),
        stringResource(R.string.home_back), stringResource(R.string.home_close), {
            checkInReceiptOpen = false
        }) {
        val receipt = state.localCheckIn?.takeIf {
            !checkInReceiptWaiting || it.operationId != previousCheckInOperationId
        }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            when {
                state.saveFailed && checkInReceiptWaiting ->
                    WalkMessage(stringResource(R.string.inspection_save_failed))
                receipt != null -> {
                    Text(stringResource(R.string.inspection_local_check_in_unit, localUnitName(unit)),
                        fontFamily = SentriType.sans, fontSize = 15.sp, color = colors.ink)
                    Text(stringResource(R.string.inspection_local_check_in_saved_at,
                        localCheckInTime(receipt.savedAtMillis)), fontFamily = SentriType.sans,
                        fontSize = 15.sp, color = colors.ink)
                    WalkMessage(stringResource(checkInStatusText(receipt.status)))
                    if (receipt.status == CommandStatus.SYNCED)
                        WalkMessage(stringResource(R.string.inspection_local_check_in_server_note))
                    EarlierCheckInNotices(state)
                }
                else -> WalkMessage(stringResource(R.string.inspection_local_check_in_saving))
            }
        }
    }
}

private fun catalogName(chineseName: String, englishName: String, chinese: Boolean): String =
    (if (chinese) chineseName else englishName).ifBlank { if (chinese) englishName else chineseName }

@Composable
private fun CatalogGroupPanel(title: String, count: Int, expanded: Boolean,
    onToggle: () -> Unit, content: @Composable () -> Unit) {
    val colors = SentriTheme.colors
    SentriPanel(Modifier.fillMaxWidth()) {
        Column {
            Row(Modifier.fillMaxWidth().clickable(onClick = onToggle)
                .padding(horizontal = 14.dp, vertical = 15.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                SentriIcon("grid", null, Modifier.size(18.dp), colors.muted)
                Text(title, Modifier.weight(1f), fontFamily = SentriType.sans,
                    fontSize = 14.sp, fontWeight = FontWeight.Medium, color = colors.ink)
                Text(count.toString(), fontFamily = SentriType.mono, fontSize = 11.sp, color = colors.muted)
                SentriIcon("down", null, Modifier.size(16.dp).rotate(if (expanded) 180f else 0f), colors.muted)
            }
            if (expanded) {
                HorizontalDivider(color = colors.line)
                content()
            }
        }
    }
}

@Composable
private fun TreatmentSelectionReviewSheet(state: InspectionWalkState, onDismiss: () -> Unit,
    onRetry: () -> Unit, onContinue: () -> Unit) {
    val review = state.treatmentValidation
    SentriSheet(stringResource(R.string.inspection_treatment_review_title),
        stringResource(R.string.home_back), stringResource(R.string.home_close), onDismiss) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            when {
                state.treatmentValidationLoading -> WalkMessage(
                    stringResource(R.string.inspection_treatment_review_loading))
                state.treatmentValidationProblem != null -> {
                    WalkMessage(stringResource(if (state.treatmentValidationProblem == TreatmentSelectionProblem.OFFLINE)
                        R.string.inspection_treatment_review_offline else R.string.inspection_treatment_review_failed))
                    SentriButton(stringResource(R.string.inspection_retry), onRetry, Modifier.fillMaxWidth(), primary = false)
                }
                review != null -> {
                    WalkMessage(stringResource(R.string.inspection_treatment_review_count,
                        review.eligible.size, review.excluded.size))
                    review.excluded.forEach { item ->
                        SentriRow(pigLabel(item.pig), stringResource(when (item.reason) {
                            TreatmentExclusionReason.MISSING -> R.string.inspection_treatment_review_missing
                            TreatmentExclusionReason.MOVED -> R.string.inspection_treatment_review_moved
                            TreatmentExclusionReason.INACTIVE -> R.string.inspection_treatment_review_inactive
                        }), null, null)
                    }
                    if (review.eligible.isNotEmpty()) SentriButton(
                        stringResource(R.string.inspection_treatment_review_continue, review.eligible.size),
                        onContinue, Modifier.fillMaxWidth())
                }
            }
        }
    }
}

@Composable
private fun EarlierCheckInNotices(state: InspectionWalkState) {
    if (state.earlierCheckInsWaiting > 0)
        WalkMessage(stringResource(R.string.inspection_earlier_check_ins_waiting,
            state.earlierCheckInsWaiting))
    if (state.earlierCheckInsNeedReview > 0)
        WalkMessage(stringResource(R.string.inspection_earlier_check_ins_review,
            state.earlierCheckInsNeedReview))
}

private fun checkInStatusText(status: CommandStatus): Int = when (status) {
    CommandStatus.QUEUED -> R.string.inspection_saved_local
    CommandStatus.IN_FLIGHT -> R.string.inspection_syncing
    CommandStatus.SYNCED -> R.string.inspection_server_confirmed
    CommandStatus.UNCERTAIN, CommandStatus.FAILED, CommandStatus.CONFLICTED -> R.string.inspection_needs_review
    CommandStatus.CANCELLED -> R.string.inspection_cancelled
}

private fun localCheckInTime(millis: Long): String =
    DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT, Locale.getDefault()).format(Date(millis))

private fun localCheckInTime(value: String): String = runCatching {
    val millis = TimestampInstant.seconds(value).movePointRight(3).toLong()
    DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT, Locale.getDefault()).format(Date(millis))
}.getOrDefault(value)

private fun recordedConditionMeta(createdAt: String?, operator: PigOperator?): String? =
    listOfNotNull(createdAt?.let(::localCheckInTime), operator?.name?.takeIf(String::isNotBlank))
        .joinToString(" · ").takeIf(String::isNotBlank)

@Composable
private fun InspectionScanPage(unit: FarmUnit, state: InspectionWalkState, selectionCount: Int, onBack: () -> Unit,
    onScannedTag: (String) -> Unit, onPigSelect: (String) -> Unit,
    onSelectedOpen: () -> Unit, onActionsOpen: () -> Unit,
    onLoadCurrentUnitPens: () -> Unit, suspended:Boolean = false, onPigOpen: (PigProfile) -> Unit) {
    val context = LocalContext.current
    val readView = LocalView.current
    val colors = SentriTheme.colors
    val focus = remember { FocusRequester() }
    val scanCallback by rememberUpdatedState(onScannedTag)
    var scanner by remember { mutableStateOf<AndroidScannerInput?>(null) }
    var keyboards by remember { mutableStateOf<List<ScannerKeyboard>>(emptyList()) }
    var chosenDevice by remember { mutableStateOf<Int?>(null) }
    var activeDevice by remember { mutableStateOf<Int?>(null) }
    var paused by remember { mutableStateOf(false) }
    var arrivalSequence by remember { mutableStateOf(-1L) }
    var observedSequence by remember { mutableStateOf(state.scannedPigs.firstOrNull()?.sequence) }
    var transferCandidate by remember { mutableStateOf<PigProfile?>(null) }
    DisposableEffect(context, readView, unit.id) {
        val input = AndroidScannerInput(context,
            onDevices = { devices ->
                keyboards = devices
                if (activeDevice != null && devices.none { it.id == activeDevice }) {
                    activeDevice = null
                    chosenDevice = null
                }
            },
            onResult = { tag ->
                readView.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                scanCallback(tag)
            },
            onDisconnect = { activeDevice = null; chosenDevice = null },
            continuous = true)
        scanner = input
        onDispose { input.close(); scanner = null }
    }
    LaunchedEffect(scanner, keyboards, chosenDevice, paused, transferCandidate, suspended) {
        val input = scanner ?: return@LaunchedEffect
        if (paused || transferCandidate != null || suspended) {
            input.cancel()
            activeDevice = null
        } else {
            val device = chosenDevice?.takeIf { id -> keyboards.any { it.id == id } }
                ?: keyboards.singleOrNull()?.id
            if (device != null && activeDevice != device) {
                try { input.start(device); activeDevice = device }
                catch (_: Exception) { activeDevice = null }
            }
        }
    }
    LaunchedEffect(scanner,suspended) { if (scanner != null && !suspended) focus.requestFocus() }
    val groups = remember(state.scannedPigs, unit.id) {
        InspectionScanResults.grouped(state.scannedPigs, unit.id)
    }
    val listState = rememberSentriScrollState(unit.id)
    LaunchedEffect(state.scannedPigs.firstOrNull()?.sequence) {
        val latest = state.scannedPigs.firstOrNull() ?: return@LaunchedEffect
        if (latest.sequence == observedSequence) return@LaunchedEffect
        observedSequence = latest.sequence
        arrivalSequence = latest.sequence
        androidx.compose.runtime.withFrameNanos { }
        groups.firstOrNull { group -> group.pens.any { pen -> pen.entries.any { it.pig.id == latest.pig.id } } }?.let { group ->
            group.pens.firstOrNull { pen -> pen.entries.any { it.pig.id == latest.pig.id } }?.let { pen ->
                listState.animateScrollToKey("scan-pen:${group.unitId}:${pen.penCode}")
            }
        }
        delay(1_600)
        if (arrivalSequence == latest.sequence) arrivalSequence = -1L
    }
    Column(Modifier.fillMaxSize().padding(top = 12.dp)
        .onPreviewKeyEvent { scanner?.dispatch(it.nativeKeyEvent) ?: false }
        .focusRequester(focus).focusable()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Spacer(Modifier.width(12.dp))
            Column {
                Text(stringResource(R.string.inspection_scan_title), fontFamily = SentriType.sans,
                    fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                Text(localUnitName(unit), fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            }
        }
        SentriScrollColumn(Modifier.weight(1f).padding(horizontal = 18.dp), state = listState,
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item(key = "scan-controls") {
                Column(Modifier.padding(top = 2.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    if (keyboards.isEmpty()) {
                        WalkMessage(stringResource(R.string.inspection_scan_no_reader))
                        WalkMessage(stringResource(R.string.inspection_scan_pair_reader))
                    } else {
                        if (keyboards.size > 1 && chosenDevice == null) {
                            WalkMessage(stringResource(R.string.inspection_scan_choose_reader))
                            keyboards.forEach { device ->
                                SentriButton(device.name, {
                                    scanner?.cancel()
                                    activeDevice = null
                                    chosenDevice = device.id
                                }, Modifier.fillMaxWidth(), primary = false)
                            }
                        }
                        if (activeDevice != null && !paused && state.scannedPigs.isEmpty())
                            WalkMessage(stringResource(R.string.inspection_scan_empty))
                    }
                    if (state.scanPending > 0)
                        WalkMessage(stringResource(R.string.inspection_scan_looking_up))
                    state.scanProblem?.let { problem -> WalkMessage(stringResource(when (problem) {
                        ScanProblem.NO_MATCH -> R.string.inspection_scan_no_match
                        ScanProblem.NO_CACHED_MATCH -> R.string.inspection_scan_no_cached_match
                        ScanProblem.AMBIGUOUS -> R.string.inspection_scan_ambiguous
                        ScanProblem.READ_FAILED -> R.string.inspection_scan_read_failed
                    })) }
                }
            }
            groups.forEach { group ->
                item(key = "scan-group:${group.unitId}") {
                    val location = group.pens.first().entries.first().pig.location
                    val isChinese = LocalConfiguration.current.locales[0].language == "zh"
                    val title = if (group.unitId == unit.id) localUnitName(unit)
                        else location?.unit?.let { if (isChinese) it.nameCn else it.nameEn }
                            ?.takeIf(String::isNotBlank)
                            ?: location?.unitLocation?.takeIf(String::isNotBlank)
                            ?: stringResource(R.string.inspection_scan_unknown_unit)
                    SentriSectionHeading(title)
                }
                items(group.pens, key = { "scan-pen:${group.unitId}:${it.penCode}" }) { pen ->
                    SentriPanel(Modifier.fillMaxWidth()) {
                        Column {
                            Row(Modifier.fillMaxWidth().background(colors.well)
                                .padding(horizontal = 12.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically) {
                                Text(pen.penCode ?: stringResource(R.string.inspection_unknown_pen),
                                    Modifier.weight(1f), fontFamily = SentriType.mono,
                                    fontSize = 13.sp, color = colors.muted)
                                Text(stringResource(R.string.inspection_scan_pen_count, pen.entries.size),
                                    fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)
                            }
                            pen.entries.forEachIndexed { index, entry ->
                                key(entry.pig.id) {
                                    if (index > 0) HorizontalDivider(color = colors.line)
                                    val pig = entry.pig
                                    val isCurrentUnit = InspectionScanResults.selectable(pig, unit.farmId, unit.id)
                                    val canTransfer = pig.farmId == unit.farmId && pig.lifecycle == "ACTIVE" &&
                                        pig.location?.unitId?.let { it != unit.id } == true
                                    InspectionAnimalRow(pig, pig.id in state.selectedPigs,
                                        if (isCurrentUnit) ({ onPigSelect(pig.id) }) else null,
                                        { if (canTransfer) { transferCandidate = pig; onLoadCurrentUnitPens() } else onPigOpen(pig) },
                                        contextOverride = inspectionRosterDetail(pig), arriving = entry.sequence == arrivalSequence)
                                }
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
        if (keyboards.isNotEmpty() && (activeDevice != null || paused || chosenDevice != null)) {
            SentriButton(stringResource(if (paused) R.string.inspection_scan_resume else R.string.inspection_scan_stop), {
                paused = !paused
            }, Modifier.fillMaxWidth().padding(horizontal = 18.dp), primary = paused)
        }
        if (selectionCount > 0) SelectionDock(selectionCount,
            onReview = onSelectedOpen, onActions = onActionsOpen)
    }
    transferCandidate?.let { candidate ->
        CrossUnitScanTransferSheet(unit, candidate, state.penRoster, state.penRosterLoading,
            state.penRosterFailed, onDismiss = { transferCandidate = null },
            onRetryPens = onLoadCurrentUnitPens, onProfile = { transferCandidate = null; onPigOpen(candidate) })
    }
}

/** A transfer requires a registered destination pen. Submission waits for a verifiable offline contract. */
@Composable
internal fun CrossUnitScanTransferSheet(unit: FarmUnit, pig: PigProfile,
    penRoster: CachedResult<HomeUnitPenRoster>?, penRosterLoading: Boolean,
    penRosterFailed: Boolean, onDismiss: () -> Unit, onRetryPens: () -> Unit, onProfile: (() -> Unit)? = null) {
    var intent by remember(pig.id) { mutableStateOf<Boolean?>(null) }
    var chosen by remember(pig.id) { mutableStateOf<String?>(null) }
    var reviewing by remember(pig.id) { mutableStateOf(false) }
    var changingDestination by remember(pig.id) { mutableStateOf(false) }
    val back = {
        when {
            reviewing -> { reviewing = false; changingDestination = false }
            changingDestination -> { changingDestination = false; reviewing = true }
            intent != null -> intent = null
            else -> onDismiss()
        }
    }
    val roster = penRoster?.value?.takeIf { it.unitId == unit.id }
    val unitName = localUnitName(unit)
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val from = pig.location
    val sourceUnit = from?.unit?.let { if (chinese) it.nameCn else it.nameEn }?.takeIf(String::isNotBlank)
        ?: from?.unitLocation
    val source = listOfNotNull(sourceUnit, from?.penLocation).filter(String::isNotBlank).joinToString(" · ")
    val tag = pigLabel(pig)
    if (reviewing) {
        com.sentri.nativeapp.home.MoveReviewSheet(back, destination = listOfNotNull(unitName, chosen).joinToString(" · "),
            onChange = { changingDestination = true; reviewing = false }, tag = tag) {
            SentriRow(source, stringResource(R.string.move_source_pen), null, null)
        }
    } else if (intent != null) {
        val room = remember(roster) { roster?.moveDestinationMap(emptySet()) }
        SentriPenMapSheet(stringResource(R.string.move_destination), room, null, back, { pen ->
            chosen = pen.destination
            changingDestination = false
            reviewing = true
        }, loading = penRosterLoading, failed = penRosterFailed, onRetry = onRetryPens,
            selectedId = room?.pens?.firstOrNull { it.destination == chosen }?.id, subtitle = unitName) { Text(it.code) }
    } else SentriSheet(stringResource(R.string.inspection_scan_transfer_title),
        stringResource(R.string.home_back), stringResource(R.string.home_close), back,
        centeredTitle = true, compactHeader = true, headerContent = { SentriSheetSubject(tag, source) }) {
        SentriPanel { Column {
            onProfile?.let {
                SentriRow(stringResource(R.string.move_view_pig), null, "pig", it)
                HorizontalDivider(color = SentriTheme.colors.line)
            }
            SentriRow(stringResource(R.string.inspection_scan_transfer_only), null, "transfer", { intent = false })
            HorizontalDivider(color = SentriTheme.colors.line)
            SentriRow(stringResource(R.string.inspection_scan_transfer_and_select), null, "check", { intent = true })
        } }
    }
}

@Composable
private fun CheckInHistoryPage(unit: FarmUnit, state: InspectionWalkState, onBack: () -> Unit,
    onRefresh: () -> Unit, onPrevious: () -> Unit, onNext: () -> Unit,
    onOpen: (String) -> Unit) {
    val colors = SentriTheme.colors
    val result = state.recentCheckIns
    val page = result?.value
    Column(Modifier.fillMaxSize().padding(top = 12.dp)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(stringResource(R.string.inspection_check_in_history_title), fontFamily = SentriType.sans,
                    fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                Text(localUnitName(unit), fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            }
            SentriButton(stringResource(R.string.inspection_retry), onRefresh, primary = false)
        }
        LazyColumn(Modifier.fillMaxSize().padding(horizontal = 18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item { Spacer(Modifier.height(2.dp)) }
            item { WalkMessage(stringResource(R.string.inspection_check_in_history_scope)) }
            if (state.outstandingCheckIns.isNotEmpty()) {
                item { SentriSectionHeading(stringResource(R.string.inspection_local_check_ins_heading,
                    state.outstandingCheckIns.size)) }
                items(state.outstandingCheckIns, key = { "local:${it.operationId}" }) { receipt ->
                    SentriPanel(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Text(localCheckInTime(receipt.savedAtMillis), fontFamily = SentriType.sans,
                                fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                            Text(stringResource(checkInStatusText(receipt.status)),
                                fontFamily = SentriType.sans, fontSize = 12.sp,
                                color = if (receipt.status in setOf(CommandStatus.UNCERTAIN,
                                        CommandStatus.FAILED, CommandStatus.CONFLICTED)) colors.red
                                    else colors.muted)
                        }
                    }
                }
            }
            item { SentriSectionHeading(stringResource(R.string.inspection_server_check_ins_heading)) }
            if (state.recentCheckInsLoading)
                item { WalkMessage(stringResource(R.string.inspection_check_in_history_loading)) }
            if (state.recentCheckInsFailed)
                item { WalkMessage(stringResource(R.string.inspection_check_in_history_failed)) }
            if (result?.source == DataSource.CACHE)
                item { WalkMessage(stringResource(R.string.inspection_check_in_history_offline)) }
            if (page != null && page.entries.isEmpty() && !state.recentCheckInsLoading)
                item { WalkMessage(stringResource(R.string.inspection_check_in_history_empty)) }
            if (page != null) {
                items(page.entries, key = { it.id }) { entry ->
                    SentriPanel(Modifier.fillMaxWidth().clickable { onOpen(entry.id) }) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(entry.createdAt?.let(::localCheckInTime)
                                ?: stringResource(R.string.inspection_last_check_in_time_missing),
                                fontFamily = SentriType.sans, fontSize = 14.sp,
                                fontWeight = FontWeight.SemiBold, color = colors.ink)
                            Text(entry.operatorName?.takeIf(String::isNotBlank)
                                ?: stringResource(R.string.inspection_check_in_history_operator_unknown),
                                fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
                        }
                    }
                }
                item {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        if (page.offset > 0) SentriButton(stringResource(R.string.inspection_previous),
                            onPrevious, Modifier.weight(1f), primary = false)
                        if (page.hasMore) SentriButton(stringResource(R.string.inspection_next),
                            onNext, Modifier.weight(1f), primary = false)
                    }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
}

@Composable
private fun legacyCheckInValue(value: String): String = when (value.lowercase(Locale.ROOT)) {
    "sufficient" -> stringResource(R.string.biz_inspection_illumination_sufficient)
    "insufficient" -> stringResource(R.string.biz_inspection_illumination_insufficient)
    "excellent" -> stringResource(R.string.biz_inspection_value_excellent)
    "good" -> stringResource(R.string.biz_inspection_value_good)
    "normal" -> stringResource(R.string.biz_inspection_value_normal)
    "poor" -> stringResource(R.string.biz_inspection_value_poor)
    "yes" -> stringResource(R.string.biz_inspection_value_yes)
    "no" -> stringResource(R.string.biz_inspection_value_no)
    else -> value
}

@Composable
private fun CheckInDetailPage(unit: FarmUnit, state: InspectionWalkState, onBack: () -> Unit,
    onRefresh: () -> Unit) {
    val colors = SentriTheme.colors
    val result = state.checkInDetail
    val record = result?.value
    val fields: List<Pair<String, String>> = if (record == null) emptyList() else listOfNotNull(
        record.temperature?.let { stringResource(R.string.inspection_check_in_temperature) to it.toPlainString() },
        record.humidity?.let { stringResource(R.string.inspection_check_in_humidity) to it.toPlainString() },
        record.ammonia?.let { stringResource(R.string.inspection_check_in_ammonia) to it.toPlainString() },
        record.co2?.let { stringResource(R.string.inspection_check_in_co2) to it.toPlainString() },
        record.illumination?.takeIf(String::isNotBlank)?.let { stringResource(R.string.inspection_check_in_illumination) to legacyCheckInValue(it) },
        record.ventilation?.takeIf(String::isNotBlank)?.let { stringResource(R.string.inspection_check_in_ventilation) to legacyCheckInValue(it) },
        record.waterConsumption?.let { stringResource(R.string.inspection_check_in_water) to it.toPlainString() },
        record.feedConsumption?.let { stringResource(R.string.inspection_check_in_feed) to it.toPlainString() },
        record.environmentRemarks?.takeIf(String::isNotBlank)?.let { stringResource(R.string.inspection_check_in_environment_remarks) to it },
        record.cleanliness?.takeIf(String::isNotBlank)?.let { stringResource(R.string.inspection_check_in_cleanliness) to legacyCheckInValue(it) },
        record.compliance?.takeIf(String::isNotBlank)?.let { stringResource(R.string.inspection_check_in_compliance) to legacyCheckInValue(it) },
        record.bioRemarks?.takeIf(String::isNotBlank)?.let { stringResource(R.string.inspection_check_in_bio_remarks) to it },
    )
    Column(Modifier.fillMaxSize().padding(top = 12.dp)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(stringResource(R.string.inspection_check_in_detail_title), fontFamily = SentriType.sans,
                    fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                Text(localUnitName(unit), fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            }
            SentriButton(stringResource(R.string.inspection_retry), onRefresh, primary = false)
        }
        LazyColumn(Modifier.fillMaxSize().padding(horizontal = 18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item { WalkMessage(stringResource(R.string.inspection_check_in_detail_scope)) }
            if (state.checkInDetailLoading)
                item { WalkMessage(stringResource(R.string.inspection_check_in_detail_loading)) }
            if (state.checkInDetailFailed)
                item { WalkMessage(stringResource(R.string.inspection_check_in_detail_failed)) }
            if (result?.source == DataSource.CACHE)
                item { WalkMessage(stringResource(R.string.inspection_check_in_history_offline)) }
            if (result != null && record == null)
                item { WalkMessage(stringResource(R.string.inspection_check_in_detail_missing)) }
            if (record != null) {
                item {
                    SentriPanel(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text(record.createdAt?.let(::localCheckInTime)
                                ?: stringResource(R.string.inspection_last_check_in_time_missing),
                                fontFamily = SentriType.sans, fontSize = 14.sp,
                                fontWeight = FontWeight.SemiBold, color = colors.ink)
                            if (fields.isEmpty())
                                Text(stringResource(R.string.inspection_check_in_detail_no_values),
                                    fontFamily = SentriType.sans, fontSize = 13.sp, color = colors.muted)
                            fields.forEach { (label, value) ->
                                Column {
                                    Text(label, fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
                                    Text(value, fontFamily = SentriType.sans, fontSize = 14.sp, color = colors.ink)
                                }
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
}

@Composable
private fun HealthHistoryPage(pig: PigProfile, detail: CachedResult<PigProfile?>?, onBack: () -> Unit) {
    val colors = SentriTheme.colors
    val records = detail?.value?.health?.history.orEmpty().sortedWith(
        compareByDescending<PigHealthHistory> { record ->
            record.createdAt?.let { runCatching { TimestampInstant.seconds(it) }.getOrNull() }
        }.thenByDescending { it.id })
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    Column(Modifier.fillMaxSize().padding(top = 12.dp)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Spacer(Modifier.width(12.dp))
            Column {
                Text(stringResource(R.string.inspection_health_history_title), fontFamily = SentriType.sans,
                    fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                Text(pigLabel(pig), fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
            }
        }
        LazyColumn(Modifier.fillMaxSize().padding(horizontal = 18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item { WalkMessage(stringResource(R.string.inspection_health_history_legacy)) }
            if (detail?.source == DataSource.CACHE)
                item { WalkMessage(stringResource(R.string.inspection_health_history_offline)) }
            if (detail?.value?.health == null)
                item { WalkMessage(stringResource(R.string.inspection_health_not_returned)) }
            else if (records.isEmpty())
                item { WalkMessage(stringResource(R.string.inspection_health_history_empty)) }
            items(records) { record ->
                SentriPanel(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                        Text(healthEventLabel(record.event), fontFamily = SentriType.sans,
                            fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                        val names = historyNames(record.diseases, chinese) + historyNames(record.symptoms, chinese)
                        if (names.isNotEmpty()) Text(names.joinToString(" · "), fontFamily = SentriType.sans,
                            fontSize = 13.sp, color = colors.ink)
                        if (record.event == "TriageLevelSet") record.triage?.takeIf(String::isNotBlank)?.let { triage ->
                            Text(stringResource(R.string.inspection_legacy_pig_triage,
                                legacyTriageLabel(triage)), fontFamily = SentriType.sans,
                                fontSize = 13.sp, color = colors.ink)
                        }
                        record.remark?.takeIf(String::isNotBlank)?.let { Text(it, fontFamily = SentriType.sans,
                            fontSize = 13.sp, color = colors.muted) }
                        val meta = listOfNotNull(record.createdAt?.let(::localCheckInTime),
                            record.operator?.name?.takeIf(String::isNotBlank)).joinToString(" · ")
                        if (meta.isNotEmpty()) Text(meta, fontFamily = SentriType.sans,
                            fontSize = 11.sp, color = colors.muted)
                        if (record.event !in knownHealthEvents) Text(record.event, fontFamily = SentriType.sans,
                            fontSize = 11.sp, color = colors.muted)
                    }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
}

private val knownHealthEvents = setOf("Recovered", "SymptomAdded", "SymptomRemoved", "DiseaseAdded",
    "DiseaseRemoved", "TriageLevelSet")

@Composable private fun legacyTriageLabel(value: String): String = when (value) {
    "Emergency" -> stringResource(R.string.biz_triage_emergency)
    "Healthy" -> stringResource(R.string.biz_triage_healthy)
    "Normal" -> stringResource(R.string.biz_triage_normal)
    "Priority" -> stringResource(R.string.biz_triage_priority)
    else -> value
}

@Composable private fun healthEventLabel(event: String) = stringResource(when (event) {
    "Recovered" -> R.string.inspection_health_history_recovered
    "SymptomAdded" -> R.string.inspection_health_history_symptom_added
    "SymptomRemoved" -> R.string.inspection_health_history_symptom_removed
    "DiseaseAdded" -> R.string.inspection_health_history_disease_added
    "DiseaseRemoved" -> R.string.inspection_health_history_disease_removed
    "TriageLevelSet" -> R.string.inspection_health_history_triage_changed
    else -> R.string.inspection_health_history_other
})

private fun historyNames(value: JsonValue?, chinese: Boolean): List<String> = runCatching {
    val rows = JSONArray(value?.encoded ?: "[]")
    (0 until rows.length()).mapNotNull { index ->
        val row = rows.optJSONObject(index) ?: return@mapNotNull null
        val preferred = if (chinese) "name_cn" else "name_en"
        val alternate = if (chinese) "name_en" else "name_cn"
        row.optString(preferred).takeIf(String::isNotBlank)
            ?: row.optString(alternate).takeIf(String::isNotBlank)
    }
}.getOrDefault(emptyList())

@Composable private fun LastCheckInSummary(result: CachedResult<UnitCheckInSummary?>?, loading: Boolean,
    failed: Boolean, modifier: Modifier = Modifier) {
    val entry = result?.value
    val label = when {
        entry != null -> listOfNotNull(entry.createdAt?.let(::localCheckInTime)
            ?: stringResource(R.string.inspection_last_check_in_time_missing),
            entry.operatorName?.takeIf(String::isNotBlank)).joinToString(" · ")
        loading -> stringResource(R.string.inspection_last_check_in_loading)
        failed -> stringResource(R.string.inspection_last_check_in_failed)
        else -> stringResource(R.string.inspection_last_check_in_none)
    }
    val text = stringResource(R.string.inspection_last_check_in) + " · " + label +
        if (result?.source == DataSource.CACHE) " · " + stringResource(R.string.inspection_last_check_in_offline) else ""
    Text(text, modifier, fontFamily = SentriType.sans, fontSize = 11.sp, lineHeight = 16.sp,
        color = SentriTheme.colors.muted, maxLines = 2, overflow = TextOverflow.Ellipsis)
}

@Composable
private fun PenRosterPage(unit: FarmUnit, state: InspectionWalkState, onBack: () -> Unit,
    onRetry: (String) -> Unit, onPrevious: () -> Unit, onNext: () -> Unit,
    onSelect: (String) -> Unit, onSelectedOpen: () -> Unit, onActionsOpen: () -> Unit,
    onDevicesRetry: () -> Unit, onInventoryRetry: () -> Unit,
    onFaultDraftChange: (String, DeviceFaultDraft) -> Unit,
    onFaultDraftSave: ((String) -> Unit)?, onFaultDraftRetry: () -> Unit,
    onNoteOpen: ((String) -> Unit)?, onNoteChange: (String, String) -> Unit, onNoteDaysChange: (String, Int) -> Unit,
    onNoteSave: (String) -> Unit, onNoteClear: (String) -> Unit, focusedFaultId: String?,
    farrowingPen: Boolean = false, onMove: (List<PigProfile>) -> Unit = {},
    observations: List<PenObservationPreview>, onObservationSave: (PenObservationPreview) -> Unit,
    onFeedOpen: ((List<PigProfile>) -> Unit)?, onUntaggedTick:(String,Int)->Unit = {_,_->}, onPigSelect: (PigProfile) -> Unit) {
    val code = state.penCode ?: return
    var selectedFaultId by remember(code, focusedFaultId) { mutableStateOf(focusedFaultId) }
    var reportOpen by remember(code) { mutableStateOf(false) }
    var noteOpen by remember(code) { mutableStateOf(false) }
    val noteEditor = state.penNoteDrafts[code] ?: PenNoteEditor()
    val deviceRows = state.penDevices?.value.orEmpty().filter { it.penCode == code && it.farmId == unit.farmId }
    val openFaults = deviceRows.filter { it.status == "Fault" }
    val otherFaults = deviceRows.filter { it.status !in setOf("Fault", "Normal") }
    val selectedFault = deviceRows.firstOrNull { it.id == selectedFaultId }
    val colors = SentriTheme.colors
    val page = state.penPage?.value
    val penNumber = page?.pigs?.firstOrNull { it.location?.penLocation == code }?.location?.penNumber
        ?: state.page?.value?.pigs?.firstOrNull { it.location?.penLocation == code }?.location?.penNumber
        ?: state.penRoster?.value?.registeredPens?.firstOrNull { it.code == code }?.number
        ?: state.penRoster?.value?.pens?.firstOrNull { it.code == code }?.number
    val title = if (penNumber != null && penNumber > 0)
        stringResource(R.string.inspection_pen_number, penNumber)
    else stringResource(R.string.inspection_pen_code, code)
    var observeOpen by remember(code) { mutableStateOf(false) }
    var logOpen by remember(code) { mutableStateOf(false) }
    var feedUnavailable by remember(code) { mutableStateOf(false) }
    LaunchedEffect(code) { onNoteOpen?.invoke(code) }
    val inventory = state.penInventory?.takeIf { it.value.locationCode == code }
    val count = inventory?.value?.totalCount
    val untagged = inventory?.value?.let { it.totalCount - it.identityCount }
    val feedTargets = penFeedTargets(unit, state, code)
    val tickTargets = visibleWalkPigs(state)?.filter { it.farmId == unit.farmId && it.location?.unitId == unit.id && it.location.penLocation == code }.orEmpty()
    val statuses = buildList {
        if (state.penLoading && page == null) add(stringResource(R.string.inspection_pen_loading))
        if (state.penFailed) add(stringResource(R.string.inspection_pen_failed))
        if (state.penPage?.source == DataSource.CACHE) add(stringResource(R.string.inspection_pen_offline))
        if (state.penDevicesFailed) add(stringResource(R.string.inspection_pen_faults_failed))
        if (state.penDevices?.source == DataSource.CACHE) add(stringResource(R.string.inspection_pen_faults_offline))
        if (state.penInventoryFailed) add(stringResource(R.string.inspection_pen_inventory_failed))
        if (inventory?.source == DataSource.CACHE) add(stringResource(R.string.inspection_pen_inventory_offline))
        if (otherFaults.isNotEmpty()) add(stringResource(R.string.inspection_pen_faults_unknown))
    }
    val activities = buildList {
        (state.completeRoster?.value?.pigs ?: page?.pigs).orEmpty().filter { it.location?.unitId==unit.id && it.location.penLocation==code }.forEach { pig ->
            addAll(pigRecordActivities(pig).map { it.copy(id="${pig.id}:${it.id}", detail=listOfNotNull(pig.earTag?:pig.earNotch,it.detail).joinToString(" · ")) })
        }
        deviceRows.forEach { fault ->
            add(PenActivity("reported:${fault.id}","equipment",faultName(fault),fault.remark,penEventTime(fault.reportedAt)))
            fault.resolvedAt?.let { add(PenActivity("resolved:${fault.id}","equipment",
                stringResource(R.string.inspection_pen_faults_history) + " · " + faultName(fault),fault.remark,penEventTime(it))) }
        }
        noteEditor.saved?.let { add(PenActivity("note:${it.savedAt}","notes",stringResource(R.string.pen_page_note_draft),it.text,it.savedAt)) }
        observations.forEachIndexed { index,observation -> add(PenActivity("observe:$index:${observation.recordedAt}","observation",
            observationText(observation),stringResource(R.string.pen_page_preview),observation.recordedAt)) }
    }
    androidx.compose.foundation.layout.Box(Modifier.fillMaxSize()) {
    PenPageContent(title, if(count!=null) stringResource(R.string.pen_page_context,count,localUnitName(unit)) else localUnitName(unit),
        count,untagged,noteEditor.saved,openFaults,observations.firstOrNull(),
        rosterComplete = feedTargets != null,feedAvailable = farrowingPen || !feedTargets.isNullOrEmpty(),tickAvailable = tickTargets.isNotEmpty(),noteAvailable = onNoteOpen != null,
        status = statuses,onBack = onBack,
        onNote = { noteOpen = true; onNoteOpen?.invoke(code) },
        onFeed = { if(!farrowingPen && onFeedOpen!=null && feedTargets!=null) onFeedOpen(feedTargets) else feedUnavailable = true },
        onObserve = { observeOpen = true },onFault = { reportOpen = true },
        onTick = { tickTargets.filter { it.hasWalkIdentity() }.filterNot { it.id in state.selectedPigs }.forEach { onSelect(it.id) }
            onUntaggedTick(code,tickTargets.count{!it.hasWalkIdentity()}); onBack() },
        onFaultOpen = { selectedFaultId = it }, onLog = { logOpen = true },
        farrowing = farrowingPen, onMove = { feedTargets?.let(onMove) },
        contentBlocked = logOpen || noteOpen || reportOpen || observeOpen || selectedFaultId != null || feedUnavailable,
        faultTitle = { faultName(it) })
    if (state.penFailed || state.penInventoryFailed || state.penDevicesFailed) {
        // A compact retry control replaces multiple full-width diagnostic cards.
        Box(Modifier.fillMaxWidth().padding(top=76.dp,end=18.dp),contentAlignment=Alignment.TopEnd) {
            SentriIconButton("return",stringResource(R.string.inspection_retry),{
                onRetry(code);onDevicesRetry();onInventoryRetry()
            })
        }
    }
    if(observeOpen) PenObservationSheet(observations.firstOrNull(),{observeOpen=false}) { choices ->
        onObservationSave(PenObservationPreview(choices,System.currentTimeMillis()));observeOpen=false
    }
    if(feedUnavailable) SentriSheet(stringResource(R.string.pen_page_feed),stringResource(R.string.home_back),
        stringResource(R.string.home_close),{feedUnavailable=false}) {
        Text(stringResource(R.string.pen_page_feed_pending),fontFamily=SentriType.sans,color=colors.muted)
    }
    selectedFault?.let { fault ->
        SentriSheet(faultName(fault), stringResource(R.string.home_back), stringResource(R.string.home_close),
            { selectedFaultId = null }) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (state.penDevices?.source == DataSource.CACHE)
                    WalkMessage(stringResource(R.string.inspection_pen_faults_offline))
                Text(fault.remark?.takeIf(String::isNotBlank)
                    ?: stringResource(R.string.inspection_pen_fault_description_missing),
                    fontFamily = SentriType.sans, color = colors.ink)
                fault.reportedAt?.let {
                    Text("${stringResource(R.string.inspection_pen_fault_reported)} · ${localCheckInTime(it)}",
                        fontFamily = SentriType.sans, color = colors.muted)
                }
                if (fault.status == "Fault")
                    Text(stringResource(R.string.inspection_pen_fault_resolve_pending),
                        fontFamily = SentriType.sans, color = colors.muted)
            }
        }
    }
    SentriPageRoute(logOpen, onBack = { logOpen = false }) {
        PenActivityPage(stringResource(R.string.inspection_pen_log_title) + " · " + title, activities) { logOpen = false }
    }
    }
    if (noteOpen) {
        var editing by remember(code) { mutableStateOf(false) }
        var saveRequested by remember(code) { mutableStateOf(false) }
        val saved = noteEditor.saved
        LaunchedEffect(noteEditor, saveRequested) {
            if (saveRequested && !noteEditor.saving && (noteEditor.unchanged || noteEditor.saveFailed)) {
                if (noteEditor.unchanged && !noteEditor.saveFailed) editing = false
                saveRequested = false
            }
        }
        if (saved != null && !editing) {
            SentriSheet(stringResource(R.string.inspection_pen_note_title), stringResource(R.string.home_back),
                stringResource(R.string.home_close), { noteOpen = false }, centeredTitle = true,
                headerContent = { Text(code) }, headerAction = {
                    SentriIconButton("edit", stringResource(R.string.inspection_verify_tile_edit), { editing = true })
                }) {
                SentriPanel { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(stringResource(R.string.pen_page_note_draft), color = colors.muted)
                    Text(saved.text, fontSize = 17.sp, color = colors.ink)
                    Text(listOf(localCheckInTime(saved.savedAt), stringResource(R.string.inspection_note_days_value, saved.showDays))
                        .joinToString(" · "), fontSize = 13.sp, color = colors.muted)
                } }
            }
        } else PenNoteDraftSheet(code, noteEditor,
            onChange = { onNoteChange(code, it) }, onSave = { saveRequested = true; onNoteSave(code) },
            onClear = { onNoteClear(code) }, onRetry = { onNoteOpen?.invoke(code) },
            onDismiss = { if (editing && saved != null) editing = false else noteOpen = false },
            onDaysChange = { onNoteDaysChange(code, it) })
    }
    if (reportOpen) DeviceFaultDraftSheet(code, openFaults,
        draft = state.faultDrafts[code] ?: DeviceFaultDraft(),
        loading = state.faultDraftsLoading, loadFailed = state.faultDraftsLoadFailed,
        saving = code in state.faultDraftSavingPens, saved = code in state.faultDraftSavedPens,
        saveFailed = code in state.faultDraftSaveFailedPens,
        onSave = onFaultDraftSave?.let { save -> { save(code) } }, onRetry = onFaultDraftRetry,
        onDraftChange = { onFaultDraftChange(code, it) }, onExistingFault = { id ->
        reportOpen = false
        selectedFaultId = id
    }, onDismiss = { reportOpen = false })
}

@Composable private fun faultName(fault: DeviceInspection): String = fault.deviceName?.takeIf(String::isNotBlank)
    ?: stringResource(when (fault.deviceType) {
        "Feed" -> R.string.inspection_pen_fault_feed
        "Water" -> R.string.inspection_pen_fault_water
        else -> R.string.inspection_pen_fault_other
    })

@Composable
private fun FindPigPage(unit: FarmUnit, state: InspectionWalkState, selectionCount: Int, query: String,
    onQueryChange: (String) -> Unit, onFind: (String) -> Unit, onCancel: () -> Unit,
    onScan: () -> Unit, onPrevious: () -> Unit, onNext: () -> Unit,
    onPigSelect: (String) -> Unit, onSelectedOpen: () -> Unit, onActionsOpen: () -> Unit,
    onPenOpen:(String)->Unit, onPigOpen: (PigProfile) -> Unit, onTransfer: (PigProfile) -> Unit) {
    val colors = SentriTheme.colors
    val focus = remember { FocusRequester() }
    val keyboard = LocalSoftwareKeyboardController.current
    val searchedQuery = query.trim()
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    LaunchedEffect(Unit) { focus.requestFocus(); keyboard?.show() }
    LaunchedEffect(searchedQuery, state.searchQuery) {
        if (searchedQuery.isNotEmpty() && searchedQuery != state.searchQuery) {
            delay(250)
            onFind(searchedQuery)
        }
    }
    Surface(Modifier.fillMaxSize(), color = colors.paper) {
        Column {
            Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(query, onQueryChange, Modifier.weight(1f).focusRequester(focus),
                    placeholder = { Text(stringResource(R.string.inspection_find_hint)) },
                    leadingIcon = { SentriIcon("search", null, Modifier.size(18.dp), colors.muted) },
                    trailingIcon = {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            if (query.isNotEmpty()) SentriIconButton("close",
                                stringResource(R.string.inspection_search_clear),
                                { onQueryChange(""); focus.requestFocus() }, bordered = false)
                            SentriIconButton("scan",
                                stringResource(R.string.inspection_scan_title), {
                                    keyboard?.hide(); onScan()
                                }, bordered = false)
                        }
                    }, singleLine = true)
                Text(stringResource(R.string.inspection_search_cancel),
                    Modifier.clickable { keyboard?.hide(); onCancel() }
                        .padding(horizontal = 4.dp, vertical = 14.dp),
                    fontFamily = SentriType.sans, fontSize = 13.sp, color = colors.ink)
            }
            SentriScrollColumn(Modifier.weight(1f).padding(horizontal = 18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)) {
                item { Spacer(Modifier.height(4.dp)) }
                if (searchedQuery.isEmpty()) item { WalkMessage(stringResource(R.string.ir_search_hint)) }
                if (state.searchLoading && searchedQuery == state.searchQuery) item {
                    WalkMessage(stringResource(R.string.inspection_search_loading))
                }
                if (state.searchFailed && searchedQuery == state.searchQuery) item {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        WalkMessage(stringResource(R.string.inspection_search_failed))
                        SentriButton(stringResource(R.string.inspection_retry), { onFind(searchedQuery) },
                            Modifier.fillMaxWidth(), primary = false)
                    }
                }
                state.searchPage?.takeIf { searchedQuery.isNotEmpty() &&
                    searchedQuery == state.searchQuery }?.let { result ->
                    val found = result.value
                    if (result.source == DataSource.CACHE) item {
                        WalkMessage(stringResource(R.string.inspection_search_offline))
                    }
                    item {
                        Text(stringResource(R.string.inspection_search_count, found.total ?: found.pigs.size),
                            fontFamily = SentriType.sans, fontSize = 13.sp, color = colors.ink)
                        Text(stringResource(R.string.inspection_page_range,
                            found.request.offset + if (found.pigs.isEmpty()) 0 else 1,
                            found.request.offset + found.pigs.size, found.total ?: found.pigs.size),
                            fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted)
                    }
                    if (found.pigs.isEmpty()) item {
                        WalkMessage(stringResource(R.string.inspection_search_no_match, searchedQuery))
                    }
                    found.pigs.groupBy { it.location?.unitId }.toList()
                        .sortedWith(compareBy({ if (it.first == unit.id) 0 else 1 }, { it.first.orEmpty() }))
                        .forEach { (sourceUnitId, members) ->
                            item(key = "find-group:$sourceUnitId") {
                                val source = members.first().location
                                val sourceName = if (sourceUnitId == unit.id) localUnitName(unit)
                                    else source?.unit?.let { if (chinese) it.nameCn else it.nameEn }
                                        ?.takeIf(String::isNotBlank)
                                        ?: source?.unitLocation?.takeIf(String::isNotBlank)
                                        ?: stringResource(R.string.inspection_scan_unknown_unit)
                                SentriSectionHeading(sourceName)
                                val ordered = members.sortedWith(compareBy({ findMatchRank(it, searchedQuery) },
                                    { it.earTag ?: it.earNotch ?: it.extendedEarTag ?: it.id }, { it.id }))
                                ordered.groupBy { it.location?.penLocation }.toList().sortedWith(compareBy({it.second.first().location?.penNumber?:Int.MAX_VALUE},{it.first.orEmpty()})).forEach { (penCode, penPigs) ->
                                    val pigs=penPigs.sortedWith(compareBy({findMatchRank(it,searchedQuery)},{it.earTag?:it.earNotch?:it.id}))
                                    SentriPanel(Modifier.fillMaxWidth().padding(top = 8.dp)) {
                                        Column {
                                            Row(Modifier.fillMaxWidth().background(colors.surface).padding(horizontal = 12.dp, vertical = 12.dp),
                                                verticalAlignment = Alignment.CenterVertically) {
                                                Text(markSearchMatch(penCode ?: stringResource(R.string.inspection_unknown_pen),
                                                    searchedQuery, colors.muted, colors.ink), Modifier.weight(1f),
                                                    fontFamily = SentriType.sans, fontSize = 13.sp)
                                                Text(stringResource(R.string.inspection_search_pen_matches, pigs.size),
                                                    fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)
                                            }
                                            val (identified,anonymous)=splitWalkPigs(pigs)
                                            identified.forEach { pig ->
                                                val selectable = InspectionScanResults.selectable(pig, unit.farmId, unit.id)
                                                val identity = pigLabel(pig)
                                                val matchedContext = if (identity.contains(searchedQuery, ignoreCase = true)) null
                                                    else when {
                                                        pig.earNotch?.contains(searchedQuery, ignoreCase = true) == true ->
                                                            stringResource(R.string.inspection_search_matched_notch, pig.earNotch)
                                                        pig.extendedEarTag?.contains(searchedQuery, ignoreCase = true) == true ->
                                                            stringResource(R.string.inspection_search_matched_extended, pig.extendedEarTag)
                                                        else -> null
                                                    }
                                                val outside = pig.farmId == unit.farmId && pig.lifecycle == "ACTIVE" &&
                                                    pig.location?.unitId?.let { it != unit.id } == true
                                                InspectionAnimalRow(pig, selectable && pig.id in state.selectedPigs,
                                                    if (selectable) ({ keyboard?.hide(); onPigSelect(pig.id) }) else null,
                                                    { keyboard?.hide(); if (outside) onTransfer(pig) else onPigOpen(pig) },
                                                    contextOverride = matchedContext, highlightQuery = searchedQuery)
                                            }
                                            if(anonymous.isNotEmpty()) SentriRow(stringResource(R.string.ir_group,anonymous.size),stringResource(R.string.ir_no_tags),"tag",
                                                if(sourceUnitId==unit.id&&penCode!=null)({keyboard?.hide();onPenOpen(penCode)}) else null)
                                        }
                                    }
                                }
                            }
                        }
                    item {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            if (found.request.offset > 0)
                                SentriButton(stringResource(R.string.inspection_previous), onPrevious,
                                    Modifier.weight(1f), primary = false)
                            if (found.total?.let { found.request.offset + found.pigs.size < it } == true)
                                SentriButton(stringResource(R.string.inspection_next), onNext,
                                    Modifier.weight(1f), primary = false)
                        }
                    }
                }
                item { Spacer(Modifier.height(24.dp)) }
            }
            if (selectionCount > 0) SelectionDock(selectionCount,
                { keyboard?.hide(); onSelectedOpen() }, { keyboard?.hide(); onActionsOpen() })
        }
    }
}

private fun findMatchRank(pig: PigProfile, query: String): Int {
    val tags = listOfNotNull(pig.earTag, pig.earNotch, pig.extendedEarTag)
    return when {
        tags.any { it.startsWith(query, ignoreCase = true) } -> 0
        tags.any { it.contains(query, ignoreCase = true) } -> 1
        else -> 2
    }
}

private fun markSearchMatch(value: String, query: String, muted: Color, ink: Color): AnnotatedString =
    buildAnnotatedString {
        val match = value.indexOf(query, ignoreCase = true)
        if (query.isBlank() || match < 0) {
            withStyle(SpanStyle(color = muted)) { append(value) }
        } else {
            withStyle(SpanStyle(color = muted)) { append(value.take(match)) }
            withStyle(SpanStyle(color = ink, fontWeight = FontWeight.SemiBold)) {
                append(value.substring(match, match + query.length))
            }
            withStyle(SpanStyle(color = muted)) { append(value.drop(match + query.length)) }
        }
    }

@Composable
private fun WalkToolDock(onPens: () -> Unit, onScan: () -> Unit, onSearch: () -> Unit, showMap: Boolean = true) {
    val c = SentriTheme.colors
    Surface(color = c.paper, modifier = Modifier.testTag("walk-tools")) {
        Column {
            HorizontalDivider(color = c.line)
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(9.dp), verticalAlignment = Alignment.CenterVertically) {
                if (showMap) SentriButton(stringResource(R.string.inspection_pen_map_button), onPens,
                    primary = false, leadingIcon = "grid")
                val scanLabel = stringResource(R.string.inspection_scan_title)
                SentriButton(stringResource(R.string.inspection_scan_button), onScan,
                    Modifier.weight(1f).semantics { contentDescription = scanLabel }, leadingIcon = "scan")
                SentriIconButton("search", stringResource(R.string.inspection_find_pig), onSearch)
            }
        }
    }
}

@Composable
private fun SelectionDock(count: Int, onReview: () -> Unit, onActions: () -> Unit) {
    val c = SentriTheme.colors
    val label = stringResource(if (count == 1) R.string.inspection_selected_one else R.string.inspection_selected_count, count)
    Surface(color = c.paper, modifier = Modifier.testTag("walk-selection")) {
        Column {
            HorizontalDivider(color = c.line)
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                Row(Modifier.weight(1f).heightIn(min = 48.dp).clickable(role = Role.Button, onClick = onReview),
                    horizontalArrangement = Arrangement.spacedBy(5.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(label, fontFamily = SentriType.sans, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = c.ink)
                    SentriIcon("chevron", null, Modifier.size(14.dp), c.muted)
                }
                SentriButton(stringResource(R.string.inspection_more_actions), onActions)
            }
        }
    }
}

@Composable
private fun SelectedPigsPage(unit: FarmUnit, pigs: List<PigProfile>, onBack: () -> Unit,
    onDeselect: (String) -> Unit, onPigOpen: (PigProfile) -> Unit, onClear: () -> Unit, groupedCounts: Map<String, Int>,
    onGroupEdit: (String) -> Unit, onActions: () -> Unit) {
    val colors = SentriTheme.colors
    val groups = pigs.groupBy { it.location?.penLocation }
    Column(Modifier.fillMaxSize().padding(top = 12.dp)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(stringResource(R.string.inspection_selected_title), fontFamily = SentriType.sans,
                    fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                Text(stringResource(R.string.inspection_selected_count, pigs.size + groupedCounts.values.sum()), fontFamily = SentriType.sans,
                    fontSize = 12.sp, color = colors.muted)
            }
            SentriButton(stringResource(R.string.inspection_clear_selection), onClear, primary = false)
        }
        SentriScrollColumn(Modifier.fillMaxSize().padding(horizontal = 18.dp),
            verticalArrangement = Arrangement.spacedBy(13.dp)) {
            item { WalkMessage(stringResource(R.string.inspection_selection_scope, localUnitName(unit))) }
            item { SentriButton(stringResource(R.string.inspection_actions_title), onActions,
                Modifier.fillMaxWidth()) }
            (groups.keys + groupedCounts.keys).forEach { penCode ->
                item(key = "selected-$penCode") {
                    SentriPanel(Modifier.fillMaxWidth()) {
                        Column {
                            Text(penCode ?: stringResource(R.string.inspection_unknown_pen),
                                Modifier.padding(14.dp), fontFamily = SentriType.sans,
                                fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
                            groups[penCode].orEmpty().forEach { pig ->
                                InspectionAnimalRow(pig, selected = true, onSelectedChange = { onDeselect(pig.id) },
                                    onOpen = { onPigOpen(pig) })
                            }
                            groupedCounts[penCode]?.let { count ->
                                SentriRow(stringResource(R.string.ir_selected_group, count), null, "pig",
                                    { onGroupEdit(requireNotNull(penCode)) })
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
}

@Composable
private fun InspectionActionsSheet(pigs: List<PigProfile>, onDismiss: () -> Unit,
    onTreat: (() -> Unit)?, onVerify: ((InspectionVerifyAction) -> Unit)? = null,
    onHealth: ((InspectionVerifyAction) -> Unit)? = null, onNote: (() -> Unit)? = null, onMove: (() -> Unit)? = null,
    productionTasks: List<TaskMetadata> = emptyList(), onProductionTaskOpen: (TaskMetadata) -> Unit = {},
    productionTaskContent: (@Composable (TaskMetadata) -> Unit)? = null, onSubjectOpen: (PigProfile) -> Unit = {},
    careSession: InspectionVerification? = null,serverConditions: Boolean = false,onPregnancySave:(suspend(TaskMetadata,PigProfile,PregnancyQuickDraft)->PregnancyQuickResult)? = null,onPregnancyLoad:(suspend(TaskMetadata,PigProfile)->PregnancyQuickState)? = null,onPregnancyRecover:(suspend(TaskMetadata,PigProfile,String)->Unit)? = null,returnHeat:ReEstrusQuickCallbacks? = null,heatCheck:EstrusQuickCallbacks? = null,heatRecord:HeatRecordCallbacks? = null,matingQuick:MatingQuickCallbacks?=null,pregnantRecord:PregnantRecordCallbacks?=null,abortionRecord:AbortionRecordCallbacks?=null,farrowingQuick:FarrowingQuickCallbacks?=null,farrowingEntry:FarrowingEntryCallbacks?=null,pigletQuick:PigletQuickCallbacks?=null,postpartumQuick:PostpartumQuickCallbacks?=null,weaningQuick:WeaningQuickCallbacks?=null,taskMark:TaskMarkCallbacks?=null,growingQuick:GrowingQuickCallbacks?=null,batchMembership:BatchMembershipCallbacks?=null,pigIdentity:PigIdentityCallbacks?=null,breederRole:BreederRoleCallbacks?=null) {
    var unavailableAction by remember(pigs.map(PigProfile::id)) { mutableStateOf<InspectionVerifyAction?>(null) }
    SentriSheet(stringResource(R.string.inspection_actions_title), stringResource(R.string.home_back),
        stringResource(R.string.home_close), onDismiss, centeredTitle = true, headerAction = {},
        containerColor = SentriTheme.colors.background,
        footerContent = { back -> SentriButton(stringResource(R.string.home_back), back,
            Modifier.fillMaxWidth(), primary = false, leadingIcon = "back") },
        headerContent = {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically) {
                if (pigs.size == 1) {
                    val pig = pigs.single()
                    Surface(onClick = { onSubjectOpen(pig) }, color = SentriTheme.colors.well,
                        shape = RoundedCornerShape(20.dp), modifier = Modifier.heightIn(min = 40.dp).testTag("actions-subject")) {
                        Row(Modifier.padding(horizontal = 10.dp), verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                            SentriIcon("tag", null, Modifier.size(14.dp), SentriTheme.colors.muted)
                            Text("#${pigLabel(pig)}", fontFamily = SentriType.mono, fontSize = 12.sp)
                            SentriIcon("chevron", null, Modifier.size(13.dp), SentriTheme.colors.muted)
                        }
                    }
                    pig.location?.let { location ->
                        Text(if (location.penNumber > 0) stringResource(R.string.inspection_pen_number, location.penNumber)
                            else location.penLocation.orEmpty(), Modifier.padding(start = 8.dp),
                            fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted,
                            maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                } else Text(stringResource(R.string.inspection_selected_count, pigs.size),
                    fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted)
            }
        }) {
        Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
            VerificationActionMenu({ action ->
                if (action == InspectionVerifyAction.TRANSFER && onMove != null) onMove()
                else if (action == InspectionVerifyAction.NOTE && onNote != null) onNote()
                else if (action in healthActions && onHealth != null) onHealth(action)
                else if (onVerify != null) onVerify(action)
                else if (action == InspectionVerifyAction.TREAT && onTreat != null) onTreat()
                else unavailableAction = action
            }, pigs.map { pig -> careSession?.pigs?.get(pig.id)?.copy(active = pig.lifecycle == "ACTIVE") ?: verificationPig(pig, LocalConfiguration.current.locales[0].language == "zh") }, serverConditions = serverConditions)
            pigs.singleOrNull()?.takeIf { it.lifecycle == "ACTIVE" }?.let { pig ->
                InspectionProductionActions(pig, inspectionTasksForPig(pig, productionTasks), onProductionTaskOpen, productionTaskContent,onPregnancySave,onPregnancyLoad,onPregnancyRecover,returnHeat,heatCheck,heatRecord,matingQuick,pregnantRecord,abortionRecord,farrowingQuick,farrowingEntry,pigletQuick,postpartumQuick,weaningQuick,taskMark,growingQuick,batchMembership,pigIdentity,breederRole)
            }
        }
    }
    unavailableAction?.let { action ->
        SentriSheet(stringResource(verifyActionLabel(action)), stringResource(R.string.home_back),
            stringResource(R.string.home_close), { unavailableAction = null }) {
            Text(stringResource(if (action == InspectionVerifyAction.TREAT) R.string.treatment_draft_no_active_pigs
                else R.string.inspection_action_not_connected), fontFamily = SentriType.sans, fontSize = 13.sp)
        }
    }

}

@Composable private fun WalkMessage(message: String) {
    SentriPanel(Modifier.fillMaxWidth()) {
        Text(message, Modifier.padding(16.dp), fontFamily = SentriType.sans, fontSize = 12.sp,
            color = SentriTheme.colors.muted)
    }
}

@Composable private fun localUnitName(unit: FarmUnit) =
    if (LocalConfiguration.current.locales[0].language == "zh") unit.nameCn else unit.nameEn

@Composable private fun pigLabel(pig: PigProfile): String =
    pig.earTag?.takeIf(String::isNotBlank) ?: pig.earNotch?.takeIf(String::isNotBlank)
        ?: stringResource(R.string.inspection_no_tag)

@Composable private fun recordedConditionNames(pig: PigProfile): List<String> {
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    if (pig.conditions != null) return activeConditions(pig).orEmpty().map { it.label(chinese) }
    val diseases = pig.health?.diseases.orEmpty().mapNotNull { item -> item.detail?.let {
        catalogName(it.nameCn, it.nameEn, chinese).takeIf(String::isNotBlank) }
        }
    val symptoms = pig.health?.symptoms.orEmpty().mapNotNull { item -> item.detail?.let {
        catalogName(it.nameCn, it.nameEn, chinese).takeIf(String::isNotBlank) }
        }
    return diseases + symptoms
}

@Composable private fun recordedDiseaseNames(pig:PigProfile):Set<String> {
    val chinese=LocalConfiguration.current.locales[0].language=="zh"
    return pig.health?.diseases.orEmpty().mapNotNull{it.detail?.let{d->catalogName(d.nameCn,d.nameEn,chinese).takeIf(String::isNotBlank)}}.toSet()
}

@Composable internal fun InspectionAnimalRow(pig: PigProfile, selected: Boolean,
    onSelectedChange: (() -> Unit)?, onOpen: () -> Unit, contextOverride: String? = null,
    highlightQuery: String? = null, arriving: Boolean = false, codeOverride: String? = null) {
    val names = recordedConditionNames(pig)
    val description = when {
        pig.health == null -> stringResource(R.string.inspection_health_not_returned)
        names.isEmpty() -> stringResource(R.string.inspection_no_recorded_conditions)
        else -> stringResource(R.string.inspection_recorded_condition_names, names.joinToString(" · "))
    }
    SentriAnimalRow(codeOverride ?: pigLabel(pig), contextOverride ?: inspectionRosterDetail(pig), names, description,
        onOpen, selected = selected,
        selectionLabel = stringResource(R.string.inspection_select_pig, pigLabel(pig)),
        onSelectedChange = onSelectedChange?.let { action -> { _: Boolean -> action() } },
        highlightQuery = highlightQuery, arriving = arriving, diseaseNames = recordedDiseaseNames(pig),
        conditionContent = if (pig.conditions != null) ({ modifier -> InspectionConditionTags(pig.conditions, modifier) }) else null)
}

internal fun inspectionStageLabelId(code: String?): Int? = when (code) {
        "PREGNANT" -> R.string.inspection_stage_gestation
        "LACTATING" -> R.string.inspection_stage_lactation
        "FATTENING" -> R.string.biz_production_fattening
        "IN_ESTRUS" -> R.string.biz_production_in_estrus
        "MATED" -> R.string.biz_production_mated
        "NOT_IN_ESTRUS" -> R.string.biz_production_not_in_estrus
        "OBSOLETED" -> R.string.biz_production_obsoleted
        else -> null
    }

@Composable internal fun inspectionRosterDetail(pig: PigProfile): String {
    if (pig.role !in setOf("PRODUCTION_SOW","BREEDER_GILT")) {
        val type = animalTypeLabel(pig.role)?.let { stringResource(it) } ?: stringResource(R.string.ir_type)
        return profileAgeDays(pig.birthday)?.let { stringResource(R.string.ir_type_days,type,it.toInt()) }
            ?: stringResource(R.string.ir_age_unknown,type)
    }
    val status = inspectionStageLabelId(pig.breederProductionStatus)
    val start = pig.breederStatusUpdatedAt ?: when(pig.breederProductionStatus) {
        "PREGNANT","MATED" -> pig.lastMatingAt
        "LACTATING" -> pig.lastFarrowingAt
        else -> null
    }
    val stage = status?.let { label -> profileAgeDays(start)?.let { stringResource(R.string.ir_type_days,stringResource(label),it.toInt()) }
        ?: stringResource(R.string.inspection_stage_days_unknown, stringResource(label)) }
        ?: stringResource(R.string.inspection_stage_unavailable)
    return stage
}

@Composable private fun SentriScrollScope.walkStatusItem(content: @Composable () -> Unit) {
    item(contentType = "walk-status") {
        Column(Modifier.fillMaxWidth().padding(bottom = 13.dp)) { content() }
    }
}
