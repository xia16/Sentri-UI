package com.sentri.nativeapp.home

import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.layout.heightIn
import android.provider.Settings
import androidx.compose.runtime.SideEffect
import com.sentri.nativeapp.design.SentriPageNavigation
import com.sentri.nativeapp.design.SentriPageRoute
import com.sentri.nativeapp.design.SentriDetailPage
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.draw.rotate
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.SentriIcon
import com.sentri.nativeapp.design.SentriIconButton
import com.sentri.nativeapp.design.SentriButton
import com.sentri.nativeapp.design.SentriPanel
import com.sentri.nativeapp.design.SentriRow
import com.sentri.nativeapp.design.SentriSectionHeading
import com.sentri.nativeapp.design.SentriSheet
import com.sentri.nativeapp.design.SentriTheme
import com.sentri.nativeapp.design.SentriType
import com.sentri.nativeapp.pigs.DataSource
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.inspection.InspectionWalkScreen
import com.sentri.nativeapp.inspection.InspectionWalkViewModel
import com.sentri.nativeapp.therapy.MedicineDirectoryViewModel
import com.sentri.nativeapp.therapy.MedicineDirectoryScreen
import com.sentri.nativeapp.therapy.MedicineDirectoryState
import com.sentri.nativeapp.production.ProductionTaskKind
import com.sentri.nativeapp.production.TaskMetadata
import com.sentri.nativeapp.inspection.InspectionProductionTaskSummary
import com.sentri.nativeapp.production.ProductionTaskStatus
import com.sentri.nativeapp.vaccination.VaccinationTask
import java.text.DateFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import com.sentri.nativeapp.network.FarmTimezone
import kotlinx.coroutines.delay
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.ensureActive
import androidx.compose.ui.semantics.clearAndSetSemantics

/** Connected Workbench, with legacy task membership and explicit display fallbacks. */
@Composable
fun ConnectedHomeScreen(state: HomeLiveState, inspection: InspectionWalkViewModel? = null,
    medicines: MedicineDirectoryViewModel? = null,
    pregnancyDetail: HomePregnancyDetailViewModel? = null,
    unitOverview: HomeUnitOverviewViewModel? = null,
    vaccinationDetail: HomeVaccinationDetailViewModel? = null,
    estrusDetail: HomeEstrusDetailViewModel? = null,
    reEstrusDetail: HomeReEstrusDetailViewModel? = null,
    matingDetail: HomeMatingDetailViewModel? = null,
    transferDetail: HomeTransferDetailViewModel? = null,
    otherProductionDetail: HomeOtherProductionDetailViewModel? = null,
    onRefresh: () -> Unit, onExit: () -> Unit, sectionStore: HomeSectionStore? = null,
    pickerSummaries: HomePickerSummaryViewModel? = null,
    cardFacts: HomeTaskCardFactsViewModel? = null, farrowingSession: com.sentri.nativeapp.farrowing.FarrowingTaskViewModel? = null, health: com.sentri.nativeapp.health.HealthService? = null, onSwitchFarm:(()->Unit)?=null,onSignOut:(()->Unit)?=null, pigNotes: com.sentri.nativeapp.pigs.PigNotes? = null) {
    val context = LocalContext.current
    val reducedMotion = remember(context) {
        runCatching { Settings.Global.getFloat(context.contentResolver,
            Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f }.getOrDefault(false)
    }
    val storedSections = remember(context, sectionStore) { sectionStore ?: AndroidHomeSectionStore(context) }
    val sectionScope = state.lease?.scope
    var sectionId by rememberSaveable(sectionScope) {
        mutableStateOf(sectionScope?.let(storedSections::read))
    }
    var unitId by rememberSaveable { mutableStateOf<String?>(null) }
    var sheet by rememberSaveable { mutableStateOf<String?>(null) }
    var toolbox by rememberSaveable { mutableStateOf(false) }
    var returnToSchedule by rememberSaveable { mutableStateOf(false) }
    var returnToClosed by rememberSaveable { mutableStateOf(false) }
    var selectedTaskId by rememberSaveable { mutableStateOf<String?>(null) }
    var selectedVaccinationId by rememberSaveable { mutableStateOf<String?>(null) }
    var scheduleFilter by rememberSaveable { mutableStateOf("production") }
    var selectedTherapyId by rememberSaveable { mutableStateOf<String?>(null) }
    var selectedTransferId by rememberSaveable { mutableStateOf<String?>(null) }
    var farrowingLocalActionRequest by remember(state.lease, selectedTaskId) { mutableStateOf<com.sentri.nativeapp.farrowing.FarrowingSharedAction?>(null) }
    var farrowingActionEntry by remember { mutableStateOf<com.sentri.nativeapp.inspection.InspectionActionEntry?>(null) }
    var farrowingActionUnit by remember { mutableStateOf<FarmUnit?>(null) }
    var farrowingProfileEntry by remember { mutableStateOf<com.sentri.nativeapp.pigs.PigProfile?>(null) }
    var directorySubject by remember(state.lease) { mutableStateOf<Pair<FarmUnit, com.sentri.nativeapp.pigs.PigProfile>?>(null) }
    var directoryFinding by remember(state.lease) { mutableStateOf<String?>(null) }
    var farrowingReturning by remember { mutableStateOf(false) }
    var farrowingBatchTask by remember { mutableStateOf<String?>(null) }
    var farrowingBatchReturn by remember { mutableStateOf<com.sentri.nativeapp.farrowing.FarrowingBatchReturn?>(null) }
    var pendingMaintenanceFault by remember { mutableStateOf<Pair<com.sentri.nativeapp.inspection.DeviceInspection, HomeUnitMaintenance>?>(null) }
    var pendingStockPen by remember { mutableStateOf<Triple<ScopeLease, String, HomeUnitPenRoster>?>(null) }
    var focusedMaintenanceFaultId by remember { mutableStateOf<String?>(null) }
    val closeInspection: () -> Unit = {
        if (directorySubject != null) {
            directorySubject = null
            directoryFinding = null
        } else if (farrowingActionUnit != null) {
            val entry = farrowingActionEntry
            if (farrowingBatchTask != null && entry != null && farrowingBatchReturn == null) {
                farrowingBatchReturn = com.sentri.nativeapp.farrowing.FarrowingBatchReturn(entry.id, null, 0)
            }
            farrowingReturning = true
            sheet = "task"
        } else sheet = null
        focusedMaintenanceFaultId = null
    }
    var visibilityNowMillis by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(state.lease) {
        visibilityNowMillis = System.currentTimeMillis()
        while (true) {
            delay(30_000)
            visibilityNowMillis = System.currentTimeMillis()
        }
    }
    LaunchedEffect(state.lease) {
        sheet = null; unitId = null; toolbox = false; returnToSchedule = false; returnToClosed = false
        farrowingActionEntry = null; farrowingActionUnit = null; farrowingProfileEntry = null; farrowingReturning = false
        farrowingBatchTask = null; farrowingBatchReturn = null
        pendingMaintenanceFault = null
        pendingStockPen = null
        focusedMaintenanceFaultId = null
        medicines?.clear()
        pregnancyDetail?.clear()
        vaccinationDetail?.clear()
        estrusDetail?.clear()
        reEstrusDetail?.clear()
        matingDetail?.clear()
        transferDetail?.clear()
        otherProductionDetail?.clear()
        pickerSummaries?.clear()
        cardFacts?.clear()
    }
    val places = state.places?.value
    val sections = places?.sections.orEmpty()
    val section = sections.firstOrNull { it.id == sectionId } ?: sections.firstOrNull()
    val unit = section?.units?.firstOrNull { it.id == unitId }
    var sectionMarks by remember(state.lease, section?.id) { mutableStateOf<List<com.sentri.nativeapp.pigs.SectionCareMark>?>(null) }
    var marksRevision by remember { mutableIntStateOf(0) }
    var marksFailed by remember(state.lease, section?.id) { mutableStateOf(false) }
    LaunchedEffect(state.lease, section?.units, unit?.id, marksRevision) {
        if (state.lease != null && section != null && unit == null && inspection != null) {
            marksFailed = false
            for (cached in listOf(true, false)) try {
                sectionMarks = inspection.careMarks(state.lease, section.units.map { it.id }, cached).value
            } catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
            catch (_: Exception) { if (!cached) marksFailed = true }
        }
    }
    LaunchedEffect(state.lease, unit?.id) {
        inspection?.let { walk ->
            if (walk.state.value.lease != state.lease || walk.state.value.unit?.id != unit?.id)
                walk.clear()
            if (state.lease != null && unit != null) walk.prefetchLocalRoster(state.lease, unit)
        }
    }
    LaunchedEffect(state.lease, unit?.id, unit?.locationCode) {
        if (state.lease != null && unit != null) unitOverview?.open(state.lease, unit)
        else unitOverview?.clear()
    }
    val unitOverviewState = unitOverview?.state?.collectAsStateWithLifecycle()?.value
        ?.takeIf { it.lease == state.lease && it.unitId == unit?.id }
    val prepared = rememberHomeWorkbench(state, section, unit, visibilityNowMillis)
    val preparing = (prepared == null || state.cacheRestoring ||
        (prepared.scope == null && state.production != null)) && places != null
    val tasks = prepared?.tasks.orEmpty()
    val heatTasks = if (unit == null) emptyList() else tasks.filter {
        it.task.kind == ProductionTaskKind.ESTRUS
    }
    LaunchedEffect(state.lease, unit?.id, state.production?.fetchedAt,
        state.places?.fetchedAt, heatTasks) {
        if (state.lease != null && unit != null && places != null && state.production != null)
            cardFacts?.open(state.lease, unit.id, heatTasks, places,
                state.production.fetchedAt, state.places.fetchedAt)
        else cardFacts?.clear()
    }
    val cardFactState = cardFacts?.state?.collectAsStateWithLifecycle()?.value
        ?.takeIf { it.lease == state.lease && it.unitId == unit?.id }
    val pickerSectionCounts = prepared?.sectionCounts
    val pickerUnitCounts = prepared?.unitCounts
    val pickerUsesCache = state.places?.source == DataSource.CACHE ||
        state.production?.source == DataSource.CACHE ||
        state.vaccination?.source == DataSource.CACHE || state.transfer?.source == DataSource.CACHE
    val pickerSummaryState = pickerSummaries?.state?.collectAsStateWithLifecycle()?.value
        ?.takeIf { it.lease == state.lease }
    val pickerSummaryUsesCache = pickerSummaryState?.units?.values?.any {
        it.stock?.source == DataSource.CACHE || it.lastCheckIn?.source == DataSource.CACHE
    } == true
    // Prefetch before the picker opens; showing/closing it must not reset or restart its facts.
    LaunchedEffect(state.lease, section?.id, state.places?.fetchedAt, sheet == "sections") {
        state.lease?.let { lease ->
            pickerSummaries?.open(lease, if (sheet == "sections") sections.flatMap(HomePlaceSection::units)
                else section?.units.orEmpty(), state.places?.fetchedAt ?: 0L)
        }
    }
    val therapyTasks = prepared?.therapies.orEmpty()
    val routeUnits = remember(places) { places?.sections?.flatMap(HomePlaceSection::units).orEmpty() }
    val baseCards = prepared?.cards.orEmpty()
    val allProduction = prepared?.allProduction.orEmpty()
    val allVaccinations = prepared?.allVaccinations.orEmpty()
    val closedTasks = prepared?.closedTasks.orEmpty()
    val closedCards = prepared?.closedCards.orEmpty()
    var boardCards by remember(state.lease?.scope, section?.id, unit?.id) { mutableStateOf(emptyList<HomeCardDisplay>()) }
    val resources = LocalContext.current.resources
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val boardLoader: suspend () -> List<HomeCardDisplay> = remember(allProduction, allVaccinations,
        therapyTasks, prepared?.transfers, section, unit, state.account?.farm?.timezone, visibilityNowMillis, chinese, routeUnits) {
        {
            val cards = withContext(Dispatchers.Default) {
                val job = coroutineContext
                if (section == null) emptyList() else buildHomeCardModels(allProduction, allVaccinations,
                    therapyTasks, prepared?.transfers.orEmpty(), section, unit, state.account?.farm?.timezone, visibilityNowMillis,
                    chinese, includeDaily = true, checkCancelled = { job.ensureActive() }, routeUnits = routeUnits,
                    text = { id, values -> resources.getString(id, *values) })
            }
            boardCards = cards
            cards
        }
    }
    val homeUnitIds = if (unit != null) setOf(unit.id) else section?.units?.map { it.id }?.toSet().orEmpty()
    val roomHistory = farrowingSession?.roomHistory?.collectAsStateWithLifecycle()?.value
    val farrowingTasks = remember(tasks) { tasks.filter { it.task.kind == ProductionTaskKind.FARROWING }.associateBy { "production:${it.task.id}" } }
    val displayCards = baseCards.map { card ->
        val farrowing = farrowingTasks[card.key]
        val resume = farrowing?.let { roomHistory?.room(state.lease, it.task.id, homeUnitIds.intersect(it.unitIds)) }
        if (resume == null) card else card.copy(
            resumeLabel = resume.lastPen?.let { stringResource(R.string.fr_continue_pen, com.sentri.nativeapp.farrowing.farrowingPenLabel(it)) },
            resumeSummary = stringResource(R.string.fr_resume_summary, resume.active, resume.awaiting, resume.done))
    }
    val task = (tasks + allProduction + closedTasks).firstOrNull { it.task.id == selectedTaskId }
    val vaccinationTask = prepared?.vaccinationScope?.visible?.firstOrNull { it.task.id == selectedVaccinationId }
    val transferTask = prepared?.transfers?.firstOrNull { it.task.id == selectedTransferId }
    val pregnancyState = pregnancyDetail?.state?.collectAsStateWithLifecycle()?.value
    val estrusState = estrusDetail?.state?.collectAsStateWithLifecycle()?.value
    val reEstrusState = reEstrusDetail?.state?.collectAsStateWithLifecycle()?.value
    val matingState = matingDetail?.state?.collectAsStateWithLifecycle()?.value
    val otherProductionState = otherProductionDetail?.state?.collectAsStateWithLifecycle()?.value
    val vaccinationDetailState = vaccinationDetail?.state?.collectAsStateWithLifecycle()?.value
    val transferDetailState = transferDetail?.state?.collectAsStateWithLifecycle()?.value
    val renderProductionTask: @Composable (HomeScopedTask) -> Unit = { task ->
        Text(taskKind(task.task.kind), fontFamily = SentriType.sans, fontWeight = FontWeight.SemiBold,
            fontSize = 18.sp, color = SentriTheme.colors.ink)
        if (task.task.kind == ProductionTaskKind.PREGNANCY && pregnancyDetail != null) {
            val allowedUnitIds = if (unit != null) setOf(unit.id) else section?.units?.map { it.id }?.toSet().orEmpty()
            HomePregnancyDetailContent(task, allowedUnitIds,
                pregnancyState?.takeIf { it.lease == state.lease }, pregnancyDetail::refresh)
        } else if (task.task.kind == ProductionTaskKind.ESTRUS && estrusDetail != null && places != null) {
            val allowedUnitIds = if (unit != null) setOf(unit.id) else section?.units?.map { it.id }?.toSet().orEmpty()
            HomeEstrusDetailContent(task, places, allowedUnitIds,
                estrusState?.takeIf { it.lease == state.lease }, estrusDetail::refresh)
        } else if (task.task.kind == ProductionTaskKind.RE_ESTRUS && reEstrusDetail != null && places != null) {
            val allowedUnitIds = if (unit != null) setOf(unit.id) else section?.units?.map { it.id }?.toSet().orEmpty()
            HomeReEstrusDetailContent(task, places, allowedUnitIds,
                reEstrusState?.takeIf { it.lease == state.lease }, reEstrusDetail::refresh)
        } else if (task.task.kind == ProductionTaskKind.MATING && matingDetail != null && places != null) {
            val allowedUnitIds = if (unit != null) setOf(unit.id) else section?.units?.map { it.id }?.toSet().orEmpty()
            HomeMatingDetailContent(task, places, allowedUnitIds,
                matingState?.takeIf { it.lease == state.lease }, matingDetail::refresh)
        } else if (otherProductionDetail != null && places != null &&
            task.task.kind in setOf(ProductionTaskKind.FARROWING, ProductionTaskKind.PIGLET_PROCESSING,
                ProductionTaskKind.POSTPARTUM, ProductionTaskKind.LACTATION,
                ProductionTaskKind.NURSERY, ProductionTaskKind.FATTENING)) {
            val allowedUnitIds = if (unit != null) setOf(unit.id) else section?.units?.map { it.id }?.toSet().orEmpty()
            HomeOtherProductionDetailContent(task, places, allowedUnitIds,
                otherProductionState?.takeIf { it.lease == state.lease }, otherProductionDetail::refresh)
        } else {
            Text(stringResource(R.string.connected_batch, task.task.batch.serial),
                fontFamily = SentriType.sans, fontSize = 13.sp, color = SentriTheme.colors.muted)
            Text(stringResource(R.string.connected_task_detail_pending),
                fontFamily = SentriType.sans, fontSize = 13.sp, color = SentriTheme.colors.muted)
        }
    }
    val requestProductionRead: (TaskMetadata) -> Unit = { selected ->
        state.lease?.let { lease ->
            when (selected.kind) {
                ProductionTaskKind.PREGNANCY -> pregnancyDetail?.open(lease, selected.id)
                ProductionTaskKind.ESTRUS -> estrusDetail?.open(lease, selected.id)
                ProductionTaskKind.RE_ESTRUS -> reEstrusDetail?.open(lease, selected.id)
                ProductionTaskKind.MATING -> matingDetail?.open(lease, selected.id)
                else -> otherProductionDetail?.open(lease, selected.kind, selected.id)
            }
        }
    }
    val openTask: (String) -> Unit = { id ->
        returnToClosed = sheet == "closed"
        selectedTaskId = id
        sheet = "task"
        (tasks + allProduction + closedTasks).firstOrNull { it.task.id == id }?.let { requestProductionRead(it.task) }
    }
    val openVaccination: (String) -> Unit = { id ->
        selectedVaccinationId = id
        sheet = "vaccinationTask"
    }
    val openTransfer: (String) -> Unit = { id ->
        selectedTransferId = id
        sheet = "transferTask"
        if (state.lease != null) transferDetail?.open(state.lease, id)
    }
    val openCard: (String) -> Unit = { key ->
        if (sheet == "schedule") returnToSchedule = true
        when (key.substringBefore(':')) {
            "production" -> openTask(key.substringAfter(':'))
            "vaccination" -> openVaccination(key.substringAfter(':'))
            "therapy" -> { selectedTherapyId = key.substringAfter(':'); sheet = "therapyTask" }
            "transfer" -> openTransfer(key.substringAfter(':'))
        }
    }
    val back = {
        when {
            sheet == "medicines" -> sheet = null
            sheet != null -> sheet = null
            toolbox -> toolbox = false
            unitId != null -> unitId = null
            else -> onExit()
        }
    }
    BackHandler { back() }
    Box(Modifier.fillMaxSize()) {
    Scaffold(modifier = if (sheet in setOf("schedule", "inspection", "medicines", "task", "therapyTask", "vaccinationTask", "transferTask")) Modifier.clearAndSetSemantics {} else Modifier,
        containerColor = SentriTheme.colors.background,
        bottomBar = { WorkbenchBottomBar(toolbox, onHome = { sheet = null; toolbox = false },
            onToolbox = { toolbox = true; sheet = null }, onScan = { sheet = "scan" }) }
    ) { insets ->
      Box(Modifier.fillMaxSize().padding(insets)) {
        SentriPageNavigation(sheet == "sections", key = { if (it) "sections" else "workbench" },
            level = { if (it) 1 else 0 }, modifier = Modifier.fillMaxSize()
                .then(if (toolbox) Modifier.clearAndSetSemantics {} else Modifier)) { choosingSection ->
            if (choosingSection) ConnectedSectionsPage(sections, section?.id,
                pickerSectionCounts, pickerSummaryState, pickerSummaries != null,
                pickerUsesCache || pickerSummaryUsesCache,
                onBack = { sheet = null }, onRetry = { pickerSummaries?.retry() },
                onSelect = { selected ->
                    state.lease?.scope?.let { storedSections.write(it, selected.id) }
                    sectionId = selected.id; unitId = null; sheet = null
                })
            else Column(Modifier.fillMaxSize()) {
            ConnectedHeader(state, section, onSection = { sheet = "sections" }, onRefresh = {
                onRefresh(); pickerSummaries?.retry(); if (unit != null) unitOverview?.refresh()
            },
                onSaved = { sheet = "saved" }, onAssistant = { sheet = "assistant" })
            ScopeSelection(unit, onOverview = { unitId = null }, onUnits = { sheet = "units" })
            androidx.compose.material3.pulltorefresh.PullToRefreshBox(
                isRefreshing = state.productionLoading && state.placesLoading,
                onRefresh = onRefresh, modifier = Modifier.fillMaxSize()) {
                if (section == null) StatusMessage(stringResource(if (state.placesLoading)
                    R.string.connected_loading_places else R.string.connected_no_sections), Modifier.padding(18.dp))
                else ConnectedWorkbenchContent(if (preparing) state.copy(productionLoading = true, vaccinationLoading = true,
                    therapyLoading = true, transferLoading = true) else state, displayCards, unit, state.account?.farm?.timezone,
                    visibilityNowMillis, openCard, onMarked = { sheet = it }, sectionMarks = sectionMarks, scopeKey = section.id, includeVaccination = HomeFeatureFlags.vaccinationEnabled, closedCount = closedCards.size, onClosed = { sheet = "closed" }, onSchedule = { scheduleFilter = it; sheet = "schedule" },
                    unitHub = {
                        HomeUnitHub(unitOverviewState, onInspect = {
                            if (state.lease != null && unit != null) inspection?.open(state.lease, unit)
                            sheet = "inspection"
                        },
                            onStock = { sheet = "stock"; unitOverview?.openStock() },
                            onMaintenance = { sheet = "maintenance" }, onRetry = { unitOverview?.refresh() })
                    })
            }
            }
        }
    if (toolbox) Column(Modifier.fillMaxSize().background(SentriTheme.colors.background)
        .padding(18.dp)) {
        Text(stringResource(R.string.home_tab_toolbox), fontFamily = SentriType.sans, fontSize = 22.sp,
            color = SentriTheme.colors.ink, modifier = Modifier.padding(vertical = 12.dp))
        SentriPanel { SentriRow(stringResource(R.string.medicine_directory_title), null, "health", { sheet = "medicines" }) }
        Spacer(Modifier.height(16.dp))
        if (onSwitchFarm != null || onSignOut != null) SentriPanel { Column {
            onSwitchFarm?.let { callback -> SentriRow(stringResource(R.string.switch_farm), state.account?.farm?.name,
                "barn", { sheet = null; callback() }) }
            if (onSwitchFarm != null && onSignOut != null) HorizontalDivider(color = SentriTheme.colors.rule)
            onSignOut?.let { SentriRow(stringResource(R.string.logout), null, "profile", { sheet = "sign-out" }) }
        } }
    }
      }
    }
    HomeScheduleRoute(visible = sheet == "schedule" || returnToSchedule, scopeIdentity = listOf(state.lease?.scope, section?.id, unit?.id),
        timezone = state.account?.farm?.timezone, now = visibilityNowMillis, filter = scheduleFilter,
        scopeTitle = listOfNotNull(section?.let { sectionName(it) }, unit?.let { unitName(it) }).joinToString(" · "),
        reducedMotion = reducedMotion, loadCards = boardLoader, includeVaccination = HomeFeatureFlags.vaccinationEnabled,
        onFilter = { scheduleFilter = it }, onClose = { sheet = null; returnToSchedule = false }, onOpen = openCard)
    if (sheet in setOf("treat", "monitor", "scan") && state.lease != null && inspection != null) {
        val kind = requireNotNull(sheet)
        val scopeUnits = if (kind == "scan") sections.flatMap { it.units } + places?.unitsMissingSection.orEmpty()
            else section?.units.orEmpty()
        SentriPageRoute(true, { sheet = null }, windowed = true) {
            HomePigDirectory(kind, state.lease, scopeUnits, inspection, sectionMarks, marksFailed, { marksRevision++ }, { sheet = null }) { owner, pig, finding ->
                if (inspection.beginProfile(state.lease, owner, pig)) {
                    directoryFinding = finding
                    directorySubject = owner to pig
                }
            }
        }
    }
    val displayedInspectionUnit = directorySubject?.first ?: farrowingActionUnit ?: unit
    SentriPageRoute((sheet == "inspection" || directorySubject != null) && displayedInspectionUnit != null && state.lease != null && inspection != null,
        onBack = closeInspection,
        retainContent = true, windowed = farrowingActionUnit != null || directorySubject != null, contentKey = state.lease to displayedInspectionUnit?.id,
        onExited = {
            if (farrowingReturning) {
                farrowingReturning = false; farrowingActionEntry = null; farrowingActionUnit = null; farrowingProfileEntry = null
                inspection?.closePen(); inspection?.clearSelection(); otherProductionDetail?.refresh()
            }
            unitOverview?.refresh(); pickerSummaries?.retry()
        }) {
      if (displayedInspectionUnit != null && state.lease != null && inspection != null) {
        val unit = displayedInspectionUnit
        val inspectionState by inspection.state.collectAsStateWithLifecycle()
        val medicineState = medicines?.state?.collectAsStateWithLifecycle()?.value
        LaunchedEffect(state.lease, unit.id, pendingMaintenanceFault, pendingStockPen) {
            inspection.open(state.lease, unit)
            pendingStockPen?.let { (lease, code, roster) ->
                inspection.openPenFromStock(lease, code, roster)
                pendingStockPen = null
            }
            pendingMaintenanceFault?.let { (issue, maintenance) ->
                focusedMaintenanceFaultId = issue.id.takeIf {
                    inspection.openFaultFromMaintenance(issue, maintenance)
                }
                pendingMaintenanceFault = null
            }
        }
        Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            val healthCallbacks = remember(health, inspectionState.lease) {
                val lease = inspectionState.lease
                if (health == null || lease == null) null else com.sentri.nativeapp.inspection.InspectionHealthCallbacks(
                    load = { ids -> health.load(lease, ids) }, saved = { health.saved(lease) },
                    submit = { request -> health.submit(lease, request) }, changed = {
                        marksRevision++
                        inspection.refresh()
                        inspection.state.value.pigDetailId?.let(inspection::openPigDetail)
                        medicines?.refresh()
                        onRefresh()
                    })
            }
            var linkedSow by remember(state.lease, unit.id) { mutableStateOf<Pair<TaskMetadata, String>?>(null) }
            androidx.compose.runtime.CompositionLocalProvider(com.sentri.nativeapp.inspection.LocalOpenFarrowing provides { task, pig ->
                linkedSow = task to pig.id
                requestProductionRead(task)
            }) {
            InspectionWalkScreen(unit, inspectionState, inspection::refresh, inspection::previous,
            inspection::next, inspection::saveCheckIn,
            onBack = closeInspection, healthCallbacks = healthCallbacks, actionEntry = farrowingActionEntry, onActionEntryClosed = closeInspection,
            farrowingPen = farrowingActionUnit != null, moveUnits = places?.let { it.sections.flatMap { section -> section.units } + it.unitsMissingSection }.orEmpty(),
            readPigFeed = { pig, cached -> inspection.readPigFeed(state.lease, pig, cached) },
            readMoveRoster = { id, cached -> state.lease?.let { unitOverview?.moveRoster(it, id, cached) } },
            profileEntry = directorySubject?.second ?: farrowingProfileEntry, initialFindingId = directoryFinding, onExternalProfileClosed = closeInspection, pigNotes = pigNotes,
            onPigNotesSaved = { ids ->
                inspection.state.value.pigDetailId?.takeIf { it in ids }?.let(inspection::openPigDetail)
                inspection.refresh()
            },
            onActionEntryFinished = { entryId, record ->
                val entry = farrowingActionEntry
                if (farrowingBatchTask != null && entry?.id == entryId && (record != null || farrowingBatchReturn == null)) {
                    farrowingBatchReturn = com.sentri.nativeapp.farrowing.FarrowingBatchReturn(
                        entryId, record?.input?.action, record?.changedPigIds?.count { it in entry.pigIds } ?: 0)
                }
            }, onActionEntryHealthSaved = { entryId, accepted ->
                val entry = farrowingActionEntry
                val action = when (accepted.request.operation) {
                    com.sentri.nativeapp.health.HealthOperation.RECORD -> com.sentri.nativeapp.inspection.InspectionVerifyAction.CONDITION
                    com.sentri.nativeapp.health.HealthOperation.EDIT -> com.sentri.nativeapp.inspection.InspectionVerifyAction.CARE
                    com.sentri.nativeapp.health.HealthOperation.RESOLVE -> com.sentri.nativeapp.inspection.InspectionVerifyAction.RESOLVE
                    com.sentri.nativeapp.health.HealthOperation.CREATE_THERAPY,
                    com.sentri.nativeapp.health.HealthOperation.COMPLETE_TASK -> com.sentri.nativeapp.inspection.InspectionVerifyAction.TREAT
                    else -> null
                }
                if (farrowingBatchTask != null && entry?.id == entryId && action != null &&
                    accepted.status == com.sentri.nativeapp.health.HealthRequestStatus.ACCEPTED) {
                    val affected = accepted.request.pigIds.toSet().intersect(entry.pigIds).size
                    if (affected > 0) farrowingBatchReturn = com.sentri.nativeapp.farrowing.FarrowingBatchReturn(
                        entryId, action, affected, preview = false)
                }
            }, onFind = { inspection.findPig(it) },
            onPreviousSearch = inspection::previousSearchPage, onNextSearch = inspection::nextSearchPage,
            onPigOpen = inspection::openPigDetail, onPregnancySave=inspection::savePregnancyQuick,onPregnancyLoad=inspection::loadPregnancyQuick,onPregnancyRecover=inspection::cancelPregnancyQuick,returnHeat=com.sentri.nativeapp.inspection.ReEstrusQuickCallbacks(inspection::saveReEstrusQuick,inspection::loadReEstrusQuick,inspection::cancelReEstrusQuick),heatCheck=com.sentri.nativeapp.inspection.EstrusQuickCallbacks(inspection::saveEstrusQuick,inspection::loadEstrusQuick,inspection::cancelEstrusQuick),heatRecord=com.sentri.nativeapp.inspection.HeatRecordCallbacks(inspection::loadHeatRecordContext,inspection::loadHeatRecordBatches,inspection::saveHeatRecord,inspection::loadHeatRecord,inspection::cancelHeatRecord), matingQuick=com.sentri.nativeapp.inspection.MatingQuickCallbacks(inspection::loadMatingContext,inspection::loadMatingBoars,inspection::findMatingBoar,inspection::saveMatingQuick,inspection::loadMatingRecords,inspection::cancelMatingQuick), pregnantRecord=com.sentri.nativeapp.inspection.PregnantRecordCallbacks(inspection::loadPregnantRecordContext,inspection::loadPregnantRecordBatches,inspection::savePregnantRecord,inspection::loadPregnantRecord,inspection::cancelPregnantRecord), abortionRecord=com.sentri.nativeapp.inspection.AbortionRecordCallbacks(inspection::loadAbortionRecordContext,inspection::saveAbortionRecord,inspection::loadAbortionRecord,inspection::cancelAbortionRecord), farrowingQuick=com.sentri.nativeapp.inspection.FarrowingQuickCallbacks(inspection::loadFarrowingContext,inspection::saveFarrowingQuick,inspection::loadFarrowingRecords,inspection::cancelFarrowingQuick), farrowingEntry=com.sentri.nativeapp.inspection.FarrowingEntryCallbacks(inspection::loadFarrowingEntryContext,inspection::loadFarrowingEntryBatches,inspection::loadMatingBoars,inspection::findMatingBoar,inspection::saveFarrowingEntry,inspection::loadFarrowingEntry,inspection::cancelFarrowingEntry,inspection::loadFarrowingEntrySelection), pigletQuick=com.sentri.nativeapp.inspection.PigletQuickCallbacks(inspection::loadPigletContext,inspection::savePigletQuick,inspection::loadPigletRecords,inspection::cancelPigletQuick), postpartumQuick=com.sentri.nativeapp.inspection.PostpartumQuickCallbacks(inspection::loadPostpartumContext,inspection::savePostpartumQuick,inspection::loadPostpartumRecord,inspection::cancelPostpartumQuick), weaningQuick=com.sentri.nativeapp.inspection.WeaningQuickCallbacks(inspection::loadWeaningContext,inspection::saveWeaningQuick,inspection::loadWeaningRecord,inspection::cancelWeaningQuick,inspection::executeWean,inspection::loadWeanExecution,inspection::lookupPigletTag), taskMark=com.sentri.nativeapp.inspection.TaskMarkCallbacks(inspection::loadTaskMark,inspection::saveTaskMark,inspection::taskMarkRecord,inspection::cancelTaskMark), growingQuick=com.sentri.nativeapp.inspection.GrowingQuickCallbacks(inspection::loadGrowingContext,inspection::saveGrowingQuick,inspection::growingRecord,inspection::cancelGrowingRecord,completion=com.sentri.nativeapp.inspection.GrowingCompletionCallbacks(inspection::loadGrowingCompletion,inspection::submitGrowingCompletion,inspection::growingCompletionRecord,inspection::cancelGrowingCompletion)), batchMembership=com.sentri.nativeapp.inspection.BatchMembershipCallbacks(inspection::loadBatchMembership,inspection::batchMembershipCandidates,inspection::saveBatchMembership,inspection::batchMembershipRecord,inspection::cancelBatchMembership),pigIdentity=com.sentri.nativeapp.inspection.PigIdentityCallbacks(inspection::loadPigIdentity,inspection::savePigIdentity,inspection::pigIdentityRecord,inspection::cancelPigIdentity),breederRole=com.sentri.nativeapp.inspection.BreederRoleCallbacks(inspection::loadBreederRole,inspection::saveBreederRole,inspection::breederRoleRecord,inspection::cancelBreederRole), onCatalogOpen = inspection::openCatalog,
            onLensSelected = inspection::selectLens, onHealthLensRetry = inspection::retryHealthLens,
            onFilterOpen = inspection::prepareFilters, onFilterApply = inspection::applyFilters,
            onPenMapOpen = inspection::openPenMap,
            unitMaintenance = unitOverviewState?.takeIf { it.unitId == unit.id }, onMaintenanceRetry = { unitOverview?.refresh() },
            onMaintenanceFaultOpen = { issue ->
                unitOverviewState?.maintenance?.value?.let { maintenance ->
                    focusedMaintenanceFaultId = issue.id.takeIf {
                        inspection.openFaultFromMaintenance(issue, maintenance)
                    }
                }
            },
            onPenOpen = { focusedMaintenanceFaultId = null; inspection.openPen(it) },
            onPenBack = { if (farrowingActionUnit != null && farrowingActionEntry == null) closeInspection()
                else { focusedMaintenanceFaultId = null; inspection.closePen() } },
            onPenPrevious = inspection::previousPenPage, onPenNext = inspection::nextPenPage,
            onPigSelection = inspection::togglePigSelection,
            onPenSelection = inspection::toggleVisiblePenSelection,
            onClearSelection = inspection::clearSelection,
            onPenDevicesRetry = inspection::refreshPenDevices,
            onFaultDraftChange = { code, draft -> inspection.updateFaultDraft(state.lease, code, draft) },
            onFaultDraftSave = { code -> inspection.saveFaultDraft(state.lease, code) },
            onFaultDraftRetry = inspection::loadFaultDrafts,
            onPenNoteOpen = { code -> inspection.openPenNoteDraft(state.lease, code) },
            onPenNoteChange = { code, text -> inspection.updatePenNoteDraft(state.lease, code, text) },
            onPenNoteDaysChange = { code, days -> inspection.updatePenNoteDays(state.lease, code, days) },
            onPenNoteSave = { code -> inspection.savePenNoteDraft(state.lease, code) },
            onPenNoteClear = { code -> inspection.clearPenNoteDraft(state.lease, code) },
            onPenInventoryRetry = inspection::refreshPenInventory,
            onCheckInHistoryOpen = inspection::openCheckInHistory,
            onCheckInHistoryRefresh = inspection::refreshCheckInHistory,
            onCheckInHistoryPrevious = inspection::previousCheckInHistory,
            onCheckInHistoryNext = inspection::nextCheckInHistory,
            onCheckInDetailOpen = inspection::openCheckInDetail,
            onCheckInDetailRefresh = inspection::refreshCheckInDetail,
            onCheckInDetailClose = inspection::closeCheckInDetail,
            onScannedTag = inspection::recordScan,
            focusedFaultId = focusedMaintenanceFaultId,
            medicineDirectory = medicineState?.takeIf { it.lease == state.lease },
            onTreatmentOpen = { medicines?.open(state.lease) },
            onRefreshMedicines = { medicines?.refresh() },
            onTreatmentValidate = inspection::validateTreatmentSelection,
            onTreatmentReviewClose = inspection::closeTreatmentValidation,
            productionTasks = state.production?.value.orEmpty(),
            onProductionTaskOpen = { item ->
                if (tasks.any { it.task.id == item.id }) requestProductionRead(item)
            }, productionTaskContent = { item ->
                val scoped = tasks.firstOrNull { it.task.id == item.id }
                if (scoped != null) renderProductionTask(scoped) else InspectionProductionTaskSummary(item)
            })
            }
            linkedSow?.let { (metadata, pigId) ->
                SentriPageRoute(true, { linkedSow = null }, windowed = true) {
                    if (places != null) com.sentri.nativeapp.farrowing.FarrowingTaskScreen(
                        HomeScopedTask(metadata, setOf(unit.id), emptySet()), places, setOf(unit.id),
                        otherProductionState, farrowingSession, state.account?.farm?.timezone, state.savedWork,
                        { otherProductionDetail?.refresh() }, { linkedSow = null }, initialSowId = pigId)
                }
            }
        }
      }
    }
    SentriPageRoute(sheet == "medicines" && state.lease != null && medicines != null, onBack = { sheet = null }) {
      if (state.lease != null && medicines != null) {
        val medicineState by medicines.state.collectAsStateWithLifecycle()
        LaunchedEffect(state.lease) { medicines.open(state.lease) }
        if (medicineState.lease == state.lease)
            MedicineDirectoryScreen(medicineState, medicines::refresh, onBack = { sheet = null })
        else MedicineDirectoryScreen(MedicineDirectoryState(lease = state.lease, loading = true),
            onRefresh = {}, onBack = { sheet = null })
      }
    }
    val detailRoute = sheet?.takeIf { it in setOf("task", "vaccinationTask", "therapyTask", "transferTask") }
    var retainedDetail by remember { mutableStateOf<String?>(null) }
    SideEffect { if (detailRoute != null) retainedDetail = detailRoute }
    val shownDetail = detailRoute ?: retainedDetail
    var retainedHeatTask by remember(state.lease, selectedTaskId) { mutableStateOf<HomeScopedTask?>(null) }
    SideEffect { if (task?.task?.kind == ProductionTaskKind.ESTRUS) retainedHeatTask = task }
    val shownHeatTask = task?.takeIf { it.task.kind == ProductionTaskKind.ESTRUS } ?: retainedHeatTask
    var retainedFarrowingTask by remember(state.lease, selectedTaskId) { mutableStateOf<HomeScopedTask?>(null) }
    SideEffect { if (task?.task?.kind == ProductionTaskKind.FARROWING) retainedFarrowingTask = task }
    val shownFarrowingTask = task?.takeIf { it.task.kind == ProductionTaskKind.FARROWING } ?: retainedFarrowingTask
    val farrowingSharedActions = com.sentri.nativeapp.farrowing.farrowingSharedActions(
        healthAvailable = inspection != null && health != null,
        previewEnabled = inspection != null && com.sentri.nativeapp.inspection.inspectionVerificationEnabled(),
        measurementsAvailable = farrowingSession?.canSaveMeasurements == true,
        notesAvailable = farrowingSession?.canSaveBatchNotes == true)
    farrowingLocalActionRequest?.let { request ->
        if (farrowingSession != null && shownFarrowingTask != null) {
            val dismissLocalAction = {
                    if (request.fromBatchPicker) {
                        farrowingBatchTask = shownFarrowingTask.task.id
                        farrowingBatchReturn = com.sentri.nativeapp.farrowing.FarrowingBatchReturn("local-action", null, 0)
                    }
                    farrowingLocalActionRequest = null
                }
            val savedLocalAction: (com.sentri.nativeapp.inspection.InspectionVerifyAction, Int) -> Unit = { action, count ->
                    farrowingBatchTask = shownFarrowingTask.task.id
                    farrowingBatchReturn = com.sentri.nativeapp.farrowing.FarrowingBatchReturn("local-action", action, count,
                        preview = false, local = action != com.sentri.nativeapp.inspection.InspectionVerifyAction.NOTE)
                    farrowingLocalActionRequest = null
                }
            if (request.action == com.sentri.nativeapp.inspection.InspectionVerifyAction.NOTE)
                com.sentri.nativeapp.farrowing.FarrowingNoteFlow(request, farrowingSession, dismissLocalAction, savedLocalAction)
            else com.sentri.nativeapp.farrowing.FarrowingMeasurementFlow(request, farrowingSession, dismissLocalAction, savedLocalAction)
        }
    }
    val closeDetail = {
        sheet = when {
            returnToSchedule -> "schedule"
            returnToClosed -> "closed"
            else -> null
        }
        returnToSchedule = false
        returnToClosed = false
    }
    SentriPageRoute(detailRoute != null || farrowingActionUnit != null, closeDetail, retainContent = shownFarrowingTask != null, contentKey = Triple(state.lease, selectedTaskId, homeUnitIds.takeIf { shownFarrowingTask != null })) {
        when (shownDetail) {
            "task" -> if (shownHeatTask != null && places != null) {
                HeatCheckTaskScreen(shownHeatTask, places, if (unit != null) setOf(unit.id) else section?.units?.map { it.id }?.toSet().orEmpty(),
                    estrusState, estrusDetail, state.account?.farm?.timezone, closeDetail, state.savedWork)
            } else if (shownFarrowingTask != null && places != null) {
                com.sentri.nativeapp.farrowing.FarrowingTaskScreen(shownFarrowingTask, places,
                    homeUnitIds, otherProductionState?.takeIf { it.lease == state.lease }, farrowingSession,
                    state.account?.farm?.timezone, state.savedWork, { otherProductionDetail?.refresh() }, closeDetail,
                    availableSharedActions = farrowingSharedActions, serverHealthActions = health != null,
                    onSharedAction = if (farrowingSharedActions.isNotEmpty()) ({ request ->
                        val lease = state.lease
                        if ((request.action == com.sentri.nativeapp.inspection.InspectionVerifyAction.MEASURE &&
                            farrowingSession?.canSaveMeasurements == true ||
                            request.action == com.sentri.nativeapp.inspection.InspectionVerifyAction.NOTE &&
                            farrowingSession?.canSaveBatchNotes == true) && lease != null &&
                            request.unit.farmId == lease.scope.farmId && request.pigs.all { it.farmId == lease.scope.farmId }) {
                            farrowingLocalActionRequest = request
                            true
                        } else if (request.action in farrowingSharedActions && lease != null &&
                            inspection?.beginSharedAction(lease, request.unit, request.pigs) == true) {
                            pendingStockPen = null; pendingMaintenanceFault = null; focusedMaintenanceFaultId = null
                            farrowingActionUnit = request.unit
                            farrowingProfileEntry = null
                            farrowingBatchTask = shownFarrowingTask.task.id.takeIf { request.fromBatchPicker }
                            farrowingBatchReturn = null
                            farrowingActionEntry = com.sentri.nativeapp.inspection.InspectionActionEntry(java.util.UUID.randomUUID().toString(),
                                request.unit.id, request.pigs.map { it.id }.toSet(), request.action)
                            sheet = "inspection"
                            true
                        } else false
                    }) else null,
                    onOpenSowProfile = { profileUnit, profile ->
                        val lease = state.lease
                        if (lease != null && inspection != null && profile.farmId == lease.scope.farmId &&
                            profileUnit.farmId == lease.scope.farmId && inspection.beginProfile(lease, profileUnit, profile)) {
                            inspection.clearSelection()
                            pendingStockPen = null; pendingMaintenanceFault = null; focusedMaintenanceFaultId = null
                            farrowingActionUnit = profileUnit
                            farrowingProfileEntry = profile
                            farrowingActionEntry = null
                            farrowingBatchTask = null; farrowingBatchReturn = null
                            sheet = "inspection"
                            true
                        } else false
                    },
                    onOpenPen = { penUnit, penCode, roster ->
                        val lease = state.lease
                        if (lease != null && inspection != null) {
                            inspection.open(lease, penUnit)
                            if (inspection.openPenFromStock(lease, penCode, roster)) {
                                pendingStockPen = null; pendingMaintenanceFault = null; focusedMaintenanceFaultId = null
                                farrowingActionUnit = penUnit
                                farrowingProfileEntry = null
                                sheet = "inspection"
                            }
                        }
                    },
                    resume = roomHistory?.room(state.lease, shownFarrowingTask.task.id, homeUnitIds.intersect(shownFarrowingTask.unitIds)),
                    visible = detailRoute == "task" && !farrowingReturning && farrowingLocalActionRequest == null,
                    batchReturn = farrowingBatchReturn.takeIf { farrowingBatchTask == shownFarrowingTask.task.id },
                    onBatchReturnConsumed = { farrowingBatchReturn = null; farrowingBatchTask = null })
            } else SentriDetailPage(stringResource(R.string.home_view_task),
                stringResource(R.string.home_back), closeDetail) {
                task?.let { renderProductionTask(it) }
            }
            "vaccinationTask" -> SentriDetailPage(stringResource(R.string.home_view_task),
                stringResource(R.string.home_back), closeDetail) {
            val card = (displayCards + boardCards).firstOrNull { it.key == "vaccination:$selectedVaccinationId" }
            card?.let { ConnectedFullTaskCard(it, state.account?.farm?.timezone, visibilityNowMillis, showFooter = false) {} }
            vaccinationTask?.task?.let { value ->
                if (value.targets.any { it.vaccineId != value.vaccineId || it.brandId != value.brandId })
                    Text(stringResource(R.string.home_revision_vaccination_conflict), color = SentriTheme.colors.muted,
                        fontFamily = SentriType.sans, fontSize = 12.sp)
            }
        }
            "therapyTask" -> SentriDetailPage(stringResource(R.string.wb_treatment),
                stringResource(R.string.home_back), closeDetail) {
            state.therapy?.value?.firstOrNull { it.id == selectedTherapyId }?.let { row ->
                HomeTherapyCourseContent(row, unit?.locationCode ?: section?.locationCode.orEmpty())
            }
        }
            "transferTask" -> SentriDetailPage(stringResource(R.string.connected_transfer_title),
                stringResource(R.string.home_back), closeDetail) {
            transferTask?.let { item ->
                HomeTransferDetailContent(item, places,
                    transferDetailState?.takeIf { it.lease == state.lease },
                    onRefresh = { transferDetail?.refresh() })
            }
        }

        }
    }
    }
    when (sheet) {
        "closed" -> SentriSheet(stringResource(R.string.home_closed_tasks), stringResource(R.string.home_back),
            stringResource(R.string.home_close), { sheet = null }) {
            val receipts = closedTasks.filter { it.task.kind == ProductionTaskKind.FARROWING }.map { "production:${it.task.id}" }.toSet()
            closedCards.forEach { card -> SentriRow(card.title, card.context, "check", { openCard(card.key) },
                trailing = if (card.key in receipts) stringResource(R.string.fr_view_receipt) else null) }
        }
        "units" -> SentriSheet(stringResource(R.string.home_choose_unit_sheet), stringResource(R.string.home_back),
            stringResource(R.string.home_close), { sheet = null }, centeredTitle = true, scrollBody = section?.units.orEmpty().size <= 8) {
            if (pickerUsesCache || pickerSummaryUsesCache) Text(stringResource(R.string.connected_offline_snapshot),
                fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted)
            val choices = section?.units.orEmpty()
            val retry = pickerSummaryState?.units?.values?.any { it.stockFailed || it.checkInFailed } == true
            @Composable fun choice(item: FarmUnit) {
                val count = pickerUnitCounts?.get(item.id)
                val taskDetail = if (count == null) stringResource(R.string.connected_picker_tasks_unknown)
                    else stringResource(R.string.connected_picker_tasks_count, count)
                SentriRow(unitName(item), if (pickerSummaries == null) taskDetail else
                    pickerUnitDetail(taskDetail, pickerSummaryState?.units?.get(item.id)), "grid",
                    onClick = { unitId = item.id; sheet = null }, selected = item.id == unit?.id)
            }
            @Composable fun retryButton() {
                SentriButton(stringResource(R.string.connected_unit_retry), { pickerSummaries?.retry() },
                    Modifier.fillMaxWidth(), primary = false)
            }
            SentriPanel(Modifier.fillMaxWidth().testTag("home-unit-picker-card")) {
                if (choices.size <= 8) {
                    Column { choices.forEach { choice(it) } }
                } else {
                    val maxBodyHeight = (LocalConfiguration.current.screenHeightDp * .55f).dp
                    LazyColumn(Modifier.fillMaxWidth().height(maxBodyHeight).testTag("home-unit-picker-list")) {
                        items(choices, key = { it.id }, contentType = { "unit" }) { choice(it) }
                    }
                }
            }
            if (retry) retryButton()
        }
        "assistant" -> SentriSheet(stringResource(R.string.home_assistant),
            stringResource(R.string.home_back), stringResource(R.string.home_close), { sheet = null }) {
            Text(stringResource(R.string.connected_entry_pending), color = SentriTheme.colors.muted)
        }

        "stock" -> SentriSheet(stringResource(R.string.connected_unit_stock_entry),
            stringResource(R.string.home_back), stringResource(R.string.home_close), { sheet = null }) {
            HomeUnitStockDetail(unitOverviewState, onRetry = { unitOverview?.openStock() },
                onOpenPen = if (inspection != null && unit != null) ({ code ->
                    unitOverviewState?.penRoster?.value?.let { roster ->
                        if (roster.unitId == unit.id && state.lease != null) {
                            pendingStockPen = Triple(state.lease, code, roster)
                            focusedMaintenanceFaultId = null
                            inspection?.open(state.lease, unit)
                            sheet = "inspection"
                        }
                    }
                }) else null)
        }
        "maintenance" -> SentriSheet(stringResource(R.string.connected_unit_maintenance_title),
            stringResource(R.string.home_back), stringResource(R.string.home_close), { sheet = null }) {
            HomeUnitMaintenanceDetail(unitOverviewState, onRetry = { unitOverview?.refresh() },
                onOpenFault = { issue ->
                    unitOverviewState?.maintenance?.value?.let { maintenance ->
                        pendingMaintenanceFault = issue to maintenance
                        if (state.lease != null && unit != null) inspection?.open(state.lease, unit)
                        sheet = "inspection"
                    }
                })
        }
        "saved" -> SentriSheet(stringResource(R.string.home_saved_work), stringResource(R.string.home_back),
            stringResource(R.string.home_close), { sheet = null }) {
            val saved = state.savedWork
            if (saved == null) Text(stringResource(R.string.connected_saved_unavailable))
            else {
                Text(stringResource(R.string.connected_saved_waiting, saved.waiting))
                Text(stringResource(R.string.connected_saved_uploading, saved.uploading))
                Text(stringResource(R.string.connected_saved_attention, saved.attention))
                if (saved.farrowingWaiting > 0) Text(stringResource(R.string.fr_pending_summary, saved.farrowingWaiting))
            }
        }
        "sign-out" -> SentriSheet(stringResource(R.string.logout),stringResource(R.string.home_back),stringResource(R.string.home_close),{sheet=null},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false)
            SentriButton(stringResource(R.string.logout),{sheet=null;onSignOut?.invoke()},Modifier.weight(1f))
        }}){Text(stringResource(R.string.auth_logout_confirm))}
        "inspection" -> if ((farrowingActionUnit ?: unit) == null || state.lease == null || inspection == null) SentriSheet(
            if (sheet == "inspection") stringResource(R.string.home_inspect_unit) else stringResource(R.string.home_tab_scan),
            stringResource(R.string.home_back), stringResource(R.string.home_close), { sheet = null }) {
            Text(stringResource(R.string.connected_entry_pending), color = SentriTheme.colors.muted)
        }
    }
}

@Composable private fun ConnectedSectionsPage(sections: List<HomePlaceSection>, selectedId: String?,
    taskCounts: Map<String, Int>?, summaries: HomePickerSummaryState?, showStock: Boolean,
    usesCache: Boolean, onBack: () -> Unit, onRetry: () -> Unit,
    onSelect: (HomePlaceSection) -> Unit) {
    val colors = SentriTheme.colors
    LazyColumn(Modifier.fillMaxSize().padding(horizontal = 18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item {
            Row(Modifier.fillMaxWidth().height(72.dp), verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                SentriIconButton("back", stringResource(R.string.home_back), onBack)
                Text(stringResource(R.string.home_your_sections), fontFamily = SentriType.sans,
                    fontSize = 21.sp, fontWeight = FontWeight.SemiBold, color = colors.ink)
            }
            Text(stringResource(R.string.home_select_section), fontFamily = SentriType.sans,
                fontSize = 12.sp, color = colors.muted)
        }
        if (usesCache) item { Text(stringResource(R.string.connected_offline_snapshot),
            fontFamily = SentriType.sans, fontSize = 12.sp, color = colors.muted) }
        if (sections.isEmpty()) item { StatusMessage(stringResource(R.string.connected_no_sections)) }
        else item {
            SentriPanel(Modifier.fillMaxWidth()) {
                Column {
                    sections.forEachIndexed { index, section ->
                        if (index > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(colors.rule))
                        val count = taskCounts?.get(section.id)
                        val taskDetail = if (count == null)
                            stringResource(R.string.connected_picker_section_unknown, section.units.size)
                        else stringResource(R.string.connected_picker_section_count, section.units.size, count)
                        SentriRow(sectionName(section), if (showStock)
                            stringResource(R.string.connected_picker_section_detail, taskDetail,
                                pickerSectionStock(section, summaries)) else taskDetail,
                            null, onClick = { onSelect(section) }, selected = section.id == selectedId)
                    }
                }
            }
        }
        if (summaries?.units?.values?.any { it.stockFailed || it.checkInFailed } == true)
            item { SentriButton(stringResource(R.string.connected_unit_retry), onRetry,
                Modifier.fillMaxWidth(), primary = false) }
        item { Spacer(Modifier.height(16.dp)) }
    }
}

@Composable private fun ConnectedHeader(state: HomeLiveState, section: HomePlaceSection?, onSection: () -> Unit,
    onRefresh: () -> Unit, onSaved: () -> Unit, onAssistant: () -> Unit) {
    val colors = SentriTheme.colors
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 18.dp, top = 12.dp, bottom = 9.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Column(Modifier.weight(1f).clickable(onClick = onSection)) {
            Text(state.account?.farm?.name.orEmpty(), fontFamily = SentriType.sans, fontSize = 10.sp,
                color = colors.muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(if (section == null) stringResource(R.string.connected_choose_section) else sectionName(section),
                    fontFamily = SentriType.sans, fontSize = 23.sp, fontWeight = FontWeight.Bold,
                    color = colors.ink, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f, fill = false))
                Spacer(Modifier.width(5.dp)); SentriIcon("down", null, Modifier.size(16.dp), colors.muted)
            }
        }
        SentriButton(stringResource(R.string.home_assistant), onAssistant, primary = false, leadingIcon = "spark")
        HomeOfflineStatusButton(state.savedWork, onSaved)
    }
}

@Composable private fun ScopeSelection(unit: FarmUnit?, onOverview: () -> Unit, onUnits: () -> Unit) {
    val colors = SentriTheme.colors
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, bottom = 14.dp)
        .background(colors.line, RoundedCornerShape(15.dp)).padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        ScopeChoice(stringResource(R.string.home_overview), unit == null, onOverview, Modifier.weight(0.4f))
        ScopeChoice(if (unit == null) stringResource(R.string.home_choose_unit) else unitName(unit), unit != null,
            onUnits, Modifier.weight(0.6f), trailing = true)
    }
}

@Composable private fun ScopeChoice(label: String, selected: Boolean, onClick: () -> Unit,
    modifier: Modifier, trailing: Boolean = false) {
    val colors = SentriTheme.colors
    Row(modifier.height(48.dp).background(if (selected) colors.paper else Color.Transparent,
        RoundedCornerShape(11.dp)).clickable(onClick = onClick).padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = if (trailing) Arrangement.SpaceBetween else Arrangement.Center) {
        Text(label, Modifier.weight(1f, fill = trailing), fontFamily = SentriType.sans, fontSize = 13.sp,
            color = if (selected) colors.ink else colors.muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        if (trailing) { Spacer(Modifier.width(6.dp)); SentriIcon("down", null, Modifier.size(15.dp), colors.muted) }
    }
}

@Composable private fun pickerSectionStock(section: HomePlaceSection,
    state: HomePickerSummaryState?): String {
    val entries = section.units.map { state?.units?.get(it.id) }
    return when {
        entries.any { it == null || it.stockLoading } ->
            stringResource(R.string.connected_unit_stock_loading)
        entries.any { it?.stock == null } ->
            stringResource(R.string.connected_unit_stock_unavailable)
        else -> stringResource(R.string.connected_picker_stock_count,
            entries.sumOf { requireNotNull(it?.stock).value.pigCount })
    }
}

@Composable private fun pickerUnitDetail(taskDetail: String, summary: HomePickerUnitSummary?): String {
    val stock = when {
        summary == null || summary.stockLoading -> stringResource(R.string.connected_unit_stock_loading)
        summary.stock != null -> stringResource(R.string.connected_picker_stock_count,
            summary.stock.value.pigCount)
        else -> stringResource(R.string.connected_unit_stock_unavailable)
    }
    val checkIn = when {
        summary == null || summary.checkInLoading -> stringResource(R.string.connected_unit_check_loading)
        summary.lastCheckIn == null -> stringResource(R.string.connected_unit_check_unavailable)
        summary.lastCheckIn.value == null -> stringResource(R.string.connected_unit_check_none)
        summary.lastCheckIn.value.createdAt == null -> stringResource(R.string.connected_unit_check_time_unknown)
        else -> stringResource(R.string.connected_unit_check_time,
            homeLocalTime(summary.lastCheckIn.value.createdAt))
    }
    val line = stringResource(R.string.connected_picker_unit_detail, taskDetail, stock, checkIn)
    return if (summary?.stock?.source == DataSource.CACHE || summary?.lastCheckIn?.source == DataSource.CACHE)
        stringResource(R.string.connected_picker_unit_cached, line) else line
}

@Composable private fun ConnectedTransferRow(task: HomeScopedTransfer, unit: FarmUnit?,
    places: HomePlaces?, onClick: () -> Unit, modifier: Modifier) {
    SentriPanel(modifier.fillMaxWidth()) {
        ConnectedTransferContent(task, unit, places, onClick)
    }
}

@Composable private fun ConnectedTransferContent(task: HomeScopedTransfer, unit: FarmUnit?,
    places: HomePlaces?, onClick: () -> Unit) {
    val direction = when (unit?.let { task.direction(it.id) }) {
        HomeTransferDirection.OUT -> stringResource(R.string.connected_transfer_out)
        HomeTransferDirection.IN -> stringResource(R.string.connected_transfer_in)
        HomeTransferDirection.BOTH -> stringResource(R.string.connected_transfer_both)
        null -> null
    }
    val route = transferRoute(task, places)
    val detail = if (direction == null) route else stringResource(R.string.connected_transfer_direction_route,
        direction, route)
    SentriRow(stringResource(R.string.connected_transfer_title), detail, "transfer", onClick,
        trailing = stringResource(if (task.task.status == "IN_PROGRESS")
            R.string.connected_running else R.string.connected_scheduled))
}

@Composable internal fun transferRoute(task: HomeScopedTransfer, places: HomePlaces?): String {
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val units = places?.sections?.flatMap(HomePlaceSection::units).orEmpty().associateBy(FarmUnit::id)
    fun names(ids: Set<String>): String = ids.mapNotNull(units::get)
        .joinToString("、") { if (chinese) it.nameCn else it.nameEn }
    val fromNames = names(task.fromUnitIds)
    val toNames = names(task.toUnitIds)
    val from = if (fromNames.isBlank()) stringResource(R.string.connected_transfer_origin_pending) else fromNames
    val to = if (toNames.isBlank()) stringResource(R.string.connected_transfer_destination_pending) else toNames
    return stringResource(R.string.connected_transfer_route, from, to)
}

internal fun overviewProductionRank(kind: ProductionTaskKind): Int = when (kind) {
    ProductionTaskKind.ESTRUS -> 0
    ProductionTaskKind.MATING -> 1
    ProductionTaskKind.RE_ESTRUS -> 2
    ProductionTaskKind.PREGNANCY -> 3
    ProductionTaskKind.FARROWING -> 4
    ProductionTaskKind.PIGLET_PROCESSING -> 5
    ProductionTaskKind.LACTATION -> 6
    ProductionTaskKind.POSTPARTUM -> 7
    ProductionTaskKind.NURSERY -> 8
    ProductionTaskKind.FATTENING -> 9
}

@Composable private fun StatusMessage(message: String, modifier: Modifier = Modifier) {
    SentriPanel(modifier.fillMaxWidth()) {
        Text(message, Modifier.padding(16.dp), fontFamily = SentriType.sans, fontSize = 12.sp,
            color = SentriTheme.colors.muted)
    }
}

@Composable private fun sectionName(section: HomePlaceSection): String =
    if (LocalConfiguration.current.locales[0].language == "zh") section.nameCn else section.nameEn

@Composable internal fun unitName(unit: FarmUnit): String =
    if (LocalConfiguration.current.locales[0].language == "zh") unit.nameCn else unit.nameEn

@Composable internal fun taskKind(kind: ProductionTaskKind): String = stringResource(taskKindResource(kind))

internal fun taskKindResource(kind: ProductionTaskKind): Int = when (kind) {
    ProductionTaskKind.ESTRUS -> R.string.home_task_heat
    ProductionTaskKind.MATING -> R.string.home_breeding
    ProductionTaskKind.RE_ESTRUS -> R.string.wb_return_heat
    ProductionTaskKind.PREGNANCY -> R.string.home_task_pregnancy
    ProductionTaskKind.FARROWING -> R.string.home_task_farrowing
    ProductionTaskKind.PIGLET_PROCESSING -> R.string.home_task_piglet
    ProductionTaskKind.POSTPARTUM -> R.string.connected_postpartum
    ProductionTaskKind.LACTATION -> R.string.connected_lactation
    ProductionTaskKind.NURSERY -> R.string.connected_nursery
    ProductionTaskKind.FATTENING -> R.string.connected_fattening
}
