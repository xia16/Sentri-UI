package com.sentri.nativeapp.farrowing

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.production.FarrowingTask
import com.sentri.nativeapp.production.ProductionTaskStatus
import kotlinx.coroutines.launch
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext

private data class PreparedFarrowingRoom(val projection: FarrowingTaskProjection?, val stamps: Map<String, String>,
    val latestByUnit: Map<String?, String>, val failed: Boolean = false)

@Composable internal fun FarrowingTaskScreen(task: HomeScopedTask, places: HomePlaces, initialUnits: Set<String>,
    state: HomeOtherProductionDetailState?, model: FarrowingTaskViewModel?, timezone: String?,
    savedWork: HomeSavedWork?, onRefresh: () -> Unit, onBack: () -> Unit, onSharedAction: ((FarrowingSharedAction) -> Boolean)? = null,
    onOpenPen: ((com.sentri.nativeapp.pigs.FarmUnit, String, HomeUnitPenRoster) -> Unit)? = null,
    onOpenSowProfile: ((com.sentri.nativeapp.pigs.FarmUnit, com.sentri.nativeapp.pigs.PigProfile) -> Boolean)? = null,
    resume: FarrowingRoomResume? = null, visible: Boolean = true,
    availableSharedActions: Set<com.sentri.nativeapp.inspection.InspectionVerifyAction> = farrowingBatchActions.toSet(),
    serverHealthActions: Boolean = false,
    batchReturn: FarrowingBatchReturn? = null, onBatchReturnConsumed: () -> Unit = {},
    initialSowId: String? = null,
    simulateScanner: Boolean = com.sentri.nativeapp.BuildConfig.DEBUG) {
    val c = SentriTheme.colors
    val zh = LocalConfiguration.current.locales[0].language == "zh"
    val locale = LocalConfiguration.current.locales[0]
    val detail = (state?.takeIf { it.taskId == task.task.id }?.result?.value as? FarrowingTask)?.takeIf {
        it.farmId == task.task.farmId && it.batchId == task.task.batch.id && it.id == task.task.id
    }
    LaunchedEffect(state?.lease, task.task.id) { state?.lease?.let { model?.bind(it, task.task.id) } }
    val drafts = model?.drafts?.collectAsStateWithLifecycle()?.value.orEmpty()
    val localOutcomeRevision = model?.localOutcomeRevision?.collectAsStateWithLifecycle()?.value
    val serverRevision = model?.serverRevision?.collectAsStateWithLifecycle()?.value
    LaunchedEffect(task.task.id, serverRevision) { if ((serverRevision ?: 0) > 0) onRefresh() }
    var dashboardTarget by remember(state?.lease) { mutableStateOf<java.math.BigDecimal?>(null) }
    LaunchedEffect(state?.lease, task.task.id) {
        if (state?.lease == null) return@LaunchedEffect
        try { dashboardTarget = model?.dashboardTarget() }
        catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
        catch (_: Exception) { /* Unknown target remains absent. */ }
    }
    var endReceipt by remember(task.task.id) { mutableStateOf<FarrowingEndReceipt?>(null) }
    var ending by remember(task.task.id) { mutableStateOf(false) }
    var endFailed by remember(task.task.id) { mutableStateOf(false) }
    val endScope = rememberCoroutineScope()
    LaunchedEffect(state?.lease, task.task.id, task.task.status) {
        if (state?.lease == null || task.task.status != com.sentri.nativeapp.production.ProductionTaskStatus.COMPLETED) return@LaunchedEffect
        try { endReceipt = model?.readEndReceipt() }
        catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
        catch (_: Exception) { /* A historic task may not have a fixed receipt. */ }
    }
    var sheet by remember(task.task.id) { mutableStateOf<String?>(null) }
    var reviewStatus by remember { mutableStateOf<FarrowingRoomStatus?>(null) }
    var reviewFromOverview by remember { mutableStateOf(false) }
    var reviewedOutcome by remember { mutableStateOf<FarrowingRoomRow?>(null) }
    var retainedOutcome by remember { mutableStateOf<FarrowingRoomRow?>(null) }
    var returnToReview by remember { mutableStateOf<String?>(null) }
    var find by remember { mutableStateOf<String?>(null) }
    var scanOpen by remember { mutableStateOf(false) }
    var scannedRecord by remember { mutableStateOf<FarrowingScanResult?>(null) }
    var retainedScannedRecord by remember { mutableStateOf<FarrowingScanResult?>(null) }
    var batchAction by remember { mutableStateOf<com.sentri.nativeapp.inspection.InspectionVerifyAction?>(null) }
    var retainedBatchAction by remember { mutableStateOf(com.sentri.nativeapp.inspection.InspectionVerifyAction.NOTE) }
    var batchPickerSession by remember { mutableIntStateOf(0) }
    var batchToast by remember { mutableStateOf<FarrowingBatchReturn?>(null) }
    var localForm by remember(task.task.id) { mutableStateOf<FarrowingSharedAction?>(null) }
    var retainedLocalForm by remember(task.task.id) { mutableStateOf<FarrowingSharedAction?>(null) }
    var detailsId by remember { mutableStateOf<String?>(null) }
    var retainedDetailsId by remember { mutableStateOf<String?>(null) }
    var logOpen by remember { mutableStateOf(false) }
    var deathsOpen by remember { mutableStateOf(false) }
    var pigletsOpen by remember(task.task.id) { mutableStateOf(false) }
    var pigletSow by remember(task.task.id) { mutableStateOf<String?>(null) }
    var openFoster by remember(task.task.id) { mutableStateOf(false) }
    var pigId by remember(task.task.id) { mutableStateOf<String?>(null) }
    var startSowInActions by remember(task.task.id) { mutableStateOf(false) }
    var abortionOpen by remember(task.task.id) { mutableStateOf(false) }
    var abortionSow by remember(task.task.id) { mutableStateOf<FarrowingRoomRow?>(null) }
    val initialResume = remember(task.task.id) { resume }
    var unitId by rememberSaveable(task.task.id) { mutableStateOf(initialResume?.unitId ?: initialUnits.singleOrNull()) }
    var lens by rememberSaveable(task.task.id) { mutableStateOf(initialResume?.lens ?: "all") }
    var filterValues by rememberSaveable(task.task.id) {
        mutableStateOf(initialResume?.filter?.values ?: FarrowingSowFilter().values)
    }
    var lastPen by rememberSaveable(task.task.id) { mutableStateOf(initialResume?.lastPen) }
    var lastPenUnit by rememberSaveable(task.task.id) { mutableStateOf(initialResume?.unitId) }
    val sowFilter = FarrowingSowFilter(filterValues[0], filterValues[1], filterValues.getOrElse(2) { 0 }, filterValues.getOrElse(3) { 6 })
    val units = remember(places, detail) { places.sections.flatMap { it.units }.filter { u -> detail?.pigs?.any { it.location.unitId == u.id } == true } }
    val unit = units.firstOrNull { it.id == unitId } ?: units.firstOrNull { it.id in initialUnits } ?: units.firstOrNull()
    LaunchedEffect(unit?.id) { if (unitId == null && unit != null) unitId = unit.id }
    val settled = LocalSentriPageSettled.current
    LaunchedEffect(visible, settled, batchReturn) {
        if (visible && settled && batchReturn != null) {
            if (batchReturn.action != null) {
                batchAction = null
                sheet = null
                batchToast = batchReturn
            }
            onBatchReturnConsumed()
        }
    }
    LaunchedEffect(visible, sheet, pigId, find, batchAction) {
        if (!visible || sheet != null || pigId != null || find != null || batchAction != null) batchToast = null
    }
    LaunchedEffect(batchToast) {
        if (batchToast != null) {
            kotlinx.coroutines.delay(3200)
            batchToast = null
        }
    }
    var prepare by remember(task.task.id) { mutableStateOf(false) }
    LaunchedEffect(settled) { if (settled) { withFrameNanos { }; prepare = true } }
    val facts by produceState<PreparedFarrowingRoom?>(null, detail, timezone, locale, prepare) {
        if (detail != null && prepare) value = try { withContext(Dispatchers.Default) {
            val date = java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT, java.text.DateFormat.SHORT, locale)
            date.timeZone = com.sentri.nativeapp.network.FarmTimezone.zone(timezone) ?: java.util.TimeZone.getDefault()
            val stamps = detail.pigs.mapNotNull { pig -> homeMillis(pig.result?.lastAt)?.let { pig.id to date.format(java.util.Date(it)) } }.toMap()
            val latest = detail.pigs.groupBy { it.location.unitId }.mapNotNull { (unit, pigs) ->
                pigs.maxByOrNull { homeMillis(it.result?.lastAt) ?: Long.MIN_VALUE }?.id?.let(stamps::get)?.let { unit to it }
            }.toMap()
            PreparedFarrowingRoom(FarrowingTaskProjection.from(detail, System.currentTimeMillis(), timezone), stamps, latest)
        } } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: IllegalArgumentException) { PreparedFarrowingRoom(null, emptyMap(), emptyMap(), failed = true) }
    }
    val latestRefresh by rememberUpdatedState(onRefresh)
    var queueReview by remember(state?.lease, task.task.id) { mutableStateOf<FarrowingQueueReview?>(null) }
    var queueReadable by remember(state?.lease, task.task.id) { mutableStateOf(false) }
    val abortionOutcomes = queueReview?.abortions.orEmpty()
    val handledAbortionRefresh = remember(state?.lease, task.task.id) { mutableSetOf<Pair<String, String>>() }
    val reviewDrafts = sheet == "end" || sheet == "draft-review" || sheet == "review" && !reviewFromOverview
    LaunchedEffect(state?.lease, task.task.id, task.task.batch.id, prepare, visible, abortionOpen, reviewDrafts, savedWork, localOutcomeRevision) {
        val lease = state?.lease
        if (lease == null || !prepare || !visible || model == null) return@LaunchedEffect
        while (true) {
            try {
                val current = model.readQueueReview(lease, task.task.id, task.task.batch.id, checkDrafts = reviewDrafts)
                queueReview = current
                queueReadable = true
                if (current.abortions.values.filter { it.confirmed }
                        .any { handledAbortionRefresh.add(it.input.pigId to it.input.abortionAt) }) latestRefresh()
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { queueReadable = false }
            if (queueReview?.canAdvance != true) break
            kotlinx.coroutines.delay(5000)
        }
    }
    val confirmedProjection = remember(facts?.projection, abortionOutcomes, queueReview?.confirmedRemovals) {
        facts?.projection?.withAbortionOutcomes(abortionOutcomes)?.let { base ->
            val removed = queueReview?.confirmedRemovals.orEmpty()
            base.copy(rows = base.rows.map { row ->
                if (row.status == FarrowingRoomStatus.LEFT && !row.confirmedAbortion && row.pig.id in removed)
                    row.copy(removedFromBatch = true) else row
            })
        }
    }
    if (task.task.status == ProductionTaskStatus.COMPLETED || detail?.status == ProductionTaskStatus.COMPLETED.name) {
        FarrowingTaskReceipt(task.task, confirmedProjection, timezone, state?.failed == true || facts?.failed == true, onRefresh, onBack,
            receipt = endReceipt?.facts?.let { it.copy(performance = it.performance.copy(target = dashboardTarget)) }, receiptAt = endReceipt?.at)
        return
    }
    val projection = remember(confirmedProjection, queueReview?.visits, queueReview?.pigletReductions, queueReview?.sowDeaths, queueReview?.finishes, drafts, queueReadable) {
        val visits = queueReview?.visits.orEmpty().toMutableMap()
        // A loaded editor is newer than the room's last queue read, including immediately after Undo.
        drafts.filterValues { it.loaded }.forEach { (pig, editor) -> visits[pig] = editor.pending }
        confirmedProjection?.withLocalVisits(task.task.id, visits)?.let { base ->
            val changes = queueReview?.pigletReductions.orEmpty()
            base.copy(rows = base.rows.map { row ->
                val localDeath = row.pig.id in queueReview?.sowDeaths.orEmpty()
                val localFinish = queueReview?.finishes?.get(row.pig.id)?.input
                val recordedStock = if (row.localRecording != null)
                    localFarrowingLitter(row, visits[row.pig.id].orEmpty().filterNot { it.input.afterFinish })?.alive?.toLong()
                    else null
                val stock = localFinish?.alive?.toLong() ?: recordedStock ?: row.livePiglets
                val used = changes[row.pig.id]
                val locked = row.status !in setOf(FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.AWAITING) ||
                    localFinish != null || localDeath
                row.copy(localSowDied = localDeath,
                    remainingPiglets = if (locked && used != null && stock != null && used in 0L..stock) stock - used else null)
            })
        }
    }
    val unitProjection = remember(projection, unit?.id) { projection?.let { if (unit == null) FarrowingTaskProjection(emptyList()) else it.unit(unit.id) } }
    val filtered = remember(unitProjection, sowFilter) { unitProjection?.let { FarrowingTaskProjection(it.rows.filter(sowFilter::matches)) } }
    val visibleRoom = remember(filtered) { filtered?.rows?.filter { it.roomListed } }
    val rows = remember(visibleRoom, lens) { visibleRoom.orEmpty().filter { lens == "all" || it.roomStatus.name.lowercase() == lens } }
    val groups = remember(rows) {
        rows.groupBy { it.pig.location.penLocation.orEmpty() }.entries.sortedWith(compareBy(farrowingPenOrder) { it.key })
    }
    val penTotals = remember(unitProjection) { unitProjection?.rows.orEmpty().filter { it.roomListed }
        .groupingBy { it.pig.location.penLocation.orEmpty() }.eachCount() }
    var landing by remember(unit?.id) { mutableStateOf<Pair<String, androidx.compose.ui.graphics.Color>?>(null) }
    LaunchedEffect(landing) { if (landing != null) { kotlinx.coroutines.delay(1600); landing = null } }
    val scope = rememberCoroutineScope()
    var roster by remember(unit?.id) { mutableStateOf<HomeUnitPenRoster?>(null) }
    var rosterFailed by remember(unit?.id) { mutableStateOf(false) }
    var mapAttempt by remember { mutableIntStateOf(0) }
    LaunchedEffect(unit?.id, prepare, model, mapAttempt) {
        val id = unit?.id
        if (id != null && prepare && model != null) {
            rosterFailed = false
            try { model.readRoster(id, true)?.let { roster = it.value } }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { /* Read network below without clearing the cached map. */ }
            try { model.readRoster(id, false)?.let { roster = it.value } }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { rosterFailed = roster == null }
        }
    }
    val scroll = rememberSentriScrollState(task.task.id, unit?.id)
    val roomPadding = 18.dp
    val topPaddingPx = with(LocalDensity.current) { roomPadding.roundToPx() }
    var overviewHeight by remember { mutableIntStateOf(0) }
    var controlsHeight by remember { mutableIntStateOf(0) }
    var restoreScroll by remember(task.task.id) { mutableStateOf(initialResume?.scrollOffset?.takeIf { it > 0 }) }
    LaunchedEffect(restoreScroll, projection, unit?.id, scroll) {
        val offset = restoreScroll ?: return@LaunchedEffect
        if (projection == null) return@LaunchedEffect
        if (unit?.id == initialResume?.unitId) {
            withFrameNanos { }
            withFrameNanos { }
            snapshotFlow { scroll.scroll.maxValue }.first { it != Int.MAX_VALUE }
            scroll.scroll.scrollTo(offset.coerceAtMost(scroll.scroll.maxValue))
        }
        restoreScroll = null
    }
    fun rememberPen(code: String?, unitCode: String?) {
        if (!code.isNullOrBlank() && unitCode != null && unitCode == unit?.id) {
            lastPen = code
            lastPenUnit = unitCode
        }
    }
    fun openSow(id: String) {
        val row = projection?.rows?.firstOrNull { it.pig.id == id }
        if (row?.status == FarrowingRoomStatus.LEFT && !(row.confirmedAbortion && row.roomListed)) {
            reviewedOutcome = row
            return
        }
        row?.pig?.location?.let { rememberPen(it.penLocation, it.unitId) }
        startSowInActions = false
        pigId = id
    }
    var openedLinkedSow by rememberSaveable(task.task.id, initialSowId) { mutableStateOf(false) }
    LaunchedEffect(initialSowId, projection, unit?.id) {
        if (!openedLinkedSow && initialSowId != null) {
            val linked = projection?.rows?.singleOrNull { it.pig.id == initialSowId }
            if (linked != null) {
                if (linked.pig.location.unitId != unit?.id) unitId = linked.pig.location.unitId
                else { openedLinkedSow = true; openSow(initialSowId) }
            }
        }
    }
    val closeRoom = {
        val lease = state?.lease
        if (lease != null && unit != null && unitProjection != null) {
            model?.rememberRoom(lease, task.task.id, FarrowingRoomResume(unit.id, lens, sowFilter, scroll.scroll.value,
                lastPen?.takeIf { lastPenUnit == unit.id }, unitProjection.active, unitProjection.awaiting, unitProjection.done))
        }
        onBack()
    }
    BackHandler(visible && settled, onBack = closeRoom)
    if (initialSowId != null && projection != null && projection.rows.none { it.pig.id == initialSowId }) {
        SentriDetailPage(stringResource(R.string.move_view_pig), stringResource(R.string.home_back), onBack) {
            Text(stringResource(R.string.fr_sow_action_unavailable))
        }
        return
    }
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().testTag("farrowing-task-room")) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.fr_back), closeRoom)
            Column(Modifier.weight(1f).padding(start = 12.dp, end = 8.dp)) {
                Text(stringResource(R.string.fr_title), fontSize = 20.sp, fontFamily = SentriType.sans, fontWeight = FontWeight.SemiBold)
                val lastRecord = facts?.latestByUnit?.get(unit?.id)
                Text(lastRecord?.let { stringResource(R.string.fr_record_date, it) } ?: stringResource(R.string.fr_no_record),
                    color = c.muted, fontSize = 12.sp, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
            }
            HomeOfflineStatusButton(savedWork) { sheet = "saved" }
        }
        Box(Modifier.weight(1f).fillMaxWidth()) {
            SentriScrollColumn(Modifier.fillMaxSize(), state = scroll, contentPadding = PaddingValues(roomPadding)) {
                item("overview", modifier = Modifier.onSizeChanged { overviewHeight = it.height }) {
                    SentriPanel { Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f).clickable { sheet = "units" }) {
                            Text(unit?.let { if (zh) it.nameCn else it.nameEn } ?: stringResource(R.string.fr_unit), fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                            Text("—", fontFamily = SentriType.mono, fontSize = 25.sp, color = c.ink)
                            Text(stringResource(R.string.fr_live_per_litter), color = c.muted, fontSize = 12.sp)
                        }
                        Box(Modifier.width(1.dp).height(64.dp).background(c.line))
                        Column(Modifier.weight(1f).clickable { sheet = "overview" }.padding(start = 14.dp)) {
                            Text(stringResource(R.string.fr_overview), color = c.muted, fontSize = 12.sp)
                            Text(if (projection == null) "—" else "${projection.done} / ${projection.currentTotal}", fontFamily = SentriType.mono, fontSize = 25.sp)
                            Text(stringResource(R.string.fr_done_all_units), color = c.muted, fontSize = 12.sp)
                            if (projection != null) FarrowingProgress(projection)
                        }
                        SentriIcon("chevron", null, Modifier.size(14.dp), c.muted)
                    } }
                    Spacer(Modifier.height(14.dp))
                }
                // Keep the controls above the sow cards once the overview has scrolled out.
                item(modifier = Modifier.zIndex(1f)
                    .offset { IntOffset(0, (scroll.scroll.value - topPaddingPx - overviewHeight).coerceAtLeast(0)) }
                    .background(c.background).onSizeChanged { controlsHeight = it.height }) {
                    Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        SentriSegment(listOf(
                            SentriSegmentOption("awaiting", stringResource(R.string.fr_awaiting), visibleRoom?.count { it.roomStatus == FarrowingRoomStatus.AWAITING }),
                            SentriSegmentOption("active", stringResource(R.string.fr_active), visibleRoom?.count { it.roomStatus == FarrowingRoomStatus.ACTIVE }),
                            SentriSegmentOption("done", stringResource(R.string.fr_done), visibleRoom?.count { it.roomStatus == FarrowingRoomStatus.DONE }),
                            SentriSegmentOption("all", stringResource(R.string.fr_all), visibleRoom?.size)),
                            lens, stringResource(R.string.fr_title), { next ->
                                if (next != lens) {
                                    lens = next
                                    scope.launch { scroll.scroll.scrollTo(0) }
                                }
                            }, Modifier.weight(1f))
                        Box(Modifier.fillMaxHeight().aspectRatio(1f)) {
                            SentriIconButton("filter", stringResource(R.string.fr_filter), { sheet = "filter" }, Modifier.fillMaxSize())
                            val filterCount = sowFilter.activeCount
                            if (filterCount > 0) Surface(Modifier.align(Alignment.TopEnd).padding(2.dp),
                                shape = androidx.compose.foundation.shape.CircleShape, color = c.ink) {
                                Text(filterCount.toString(), Modifier.padding(horizontal = 5.dp, vertical = 1.dp),
                                    color = c.paper, fontSize = 10.sp)
                            }
                        }
                    }
                    if (!sowFilter.isDefault) Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text(farrowingFilterSummary(sowFilter), Modifier.weight(1f), fontSize = 12.sp, color = c.muted)
                        TextButton({ filterValues = FarrowingSowFilter().values }) { Text(stringResource(R.string.fr_clear), color = c.ink) }
                    }
                }
                when {
                    (state?.failed == true && detail == null) || facts?.failed == true -> item { SentriButton(stringResource(R.string.fr_retry), onRefresh, primary = false) }
                    detail == null && state?.result != null -> item {
                        Text(stringResource(R.string.fr_unknown), color = c.muted)
                        SentriButton(stringResource(R.string.fr_retry), onRefresh, primary = false)
                    }
                    projection == null -> item { SentriInlineLoading(stringResource(R.string.fr_loading)) }
                    rows.isEmpty() -> item { Text(stringResource(R.string.fr_empty), Modifier.padding(vertical = 28.dp), color = c.muted) }
                    else -> groups.forEach { (pen, members) -> item("pen:$pen") {
                        val registered = roster?.let { registered ->
                            registered.registeredPens?.singleOrNull { it.code == pen }?.code ?: registered.registeredPens
                                ?.filter { it.code?.substringAfterLast('-') == pen }?.singleOrNull()?.code
                        }
                        val currentRoster = roster
                        FarrowingRoomGroup(pen, members, penTotals[pen] ?: members.size, facts?.stamps.orEmpty(),
                            landing?.takeIf { it.first == pen }?.second,
                            onPen = if (onOpenPen != null && registered != null && currentRoster != null && unit != null) ({
                                rememberPen(pen, unit.id)
                                onOpenPen(unit, registered, currentRoster)
                            }) else null, pendingSowDeaths = queueReview?.sowDeaths?.keys.orEmpty(), onOpen = ::openSow)
                    } }
                }
            }
            batchToast?.let { receipt ->
                FarrowingBatchToast(receipt, Modifier.align(Alignment.BottomCenter).padding(horizontal = 18.dp, vertical = 8.dp)) {
                    batchToast = null
                }
            }
        }
        HorizontalDivider(color = c.line)
        Row(Modifier.fillMaxWidth().background(c.paper).padding(horizontal = 18.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
            if (roster?.let { (it.registeredPens?.size ?: it.pens.size) > 1 } != false)
                SentriButton(stringResource(R.string.fr_map), { sheet = "pens" }, Modifier.weight(1f), primary = false, leadingIcon = "grid")
            SentriButton(stringResource(R.string.fr_scan), { scanOpen = true }, leadingIcon = "scan")
            SentriIconButton("search", stringResource(R.string.fr_search), { find = "search" })
            SentriIconButton("more", stringResource(R.string.fr_actions), { sheet = "actions" }, enabled = unit != null)
        }
    }
    val sow = projection?.rows?.firstOrNull { it.pig.id == pigId }
    LaunchedEffect(pigId, state?.lease, model) { if (pigId != null && state?.lease != null) model?.openPig(pigId!!) }
    val recordRow = projection?.rows?.firstOrNull { it.pig.id == (detailsId ?: retainedDetailsId) }
    if (sheet == "units") SentriSheet(stringResource(R.string.fr_unit), stringResource(R.string.fr_back), stringResource(R.string.home_close), { sheet = null }) {
        SentriPanel { Column { units.forEach { u -> SentriRow(if (zh) u.nameCn else u.nameEn,
            farrowingHeadCount(projection?.unit(u.id)?.currentTotal ?: 0), "barn", { unitId = u.id; sheet = null }, selected = u.id == unit?.id) } } }
    }
    if (sheet == "filter") FarrowingRoomFilter(sowFilter, unitProjection?.rows.orEmpty(), lens, { sheet = null }) {
        filterValues = it.values; sheet = null
    }
    SentriPageRoute(sheet == "server-receipt", onBack) {
        FarrowingTaskReceipt(task.task, projection, timezone, false, onRefresh, onBack, endReceipt?.facts, endReceipt?.at)
    }
    val taskPerformance = remember(projection, dashboardTarget) { projection?.let { farrowingTaskPerformance(it.rows).copy(target = dashboardTarget) } }
    val unitNames = units.map { it.id to if (zh) it.nameCn else it.nameEn }
    SentriPageRoute(sheet == "overview" || reviewDrafts || sheet == "review", { sheet = null },
        modifier = if (sheet == "overview") Modifier else Modifier.clearAndSetSemantics {}) {
        FarrowingTaskReview(projection, unitNames, unit?.id,
            performance = taskPerformance,
            onBack = { sheet = null }, onUnit = { unitId = it; sheet = null }, onEnd = { sheet = "end" },
            onLeft = { reviewStatus = FarrowingRoomStatus.LEFT; reviewFromOverview = true; sheet = "review" },
            onDeaths = { reviewStatus = FarrowingRoomStatus.DONE; reviewFromOverview = true; sheet = "review" })
    }
    SentriPageRoute(reviewDrafts, { sheet = "overview" }) {
        FarrowingEndPage(projection, queueReview.takeIf { queueReadable }, { sheet = "overview" },
            onReviewDrafts = { sheet = "draft-review" }, onReview = {
                reviewStatus = it; reviewFromOverview = false; sheet = "review"
            }, performance = taskPerformance, submitting = ending, submitFailed = endFailed,
            onConfirm = if (model?.hasLedgerApi == true && projection != null) ({
                if (!ending) endScope.launch {
                    ending = true; endFailed = false
                    try {
                        endReceipt = model.completeTask(task.task.batch.id,
                            projection.rows.filter { it.status == FarrowingRoomStatus.AWAITING }.map { it.pig.id }.toSet())
                        sheet = "server-receipt"
                        onRefresh()
                    } catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
                    catch (_: Exception) { endFailed = true }
                    finally { ending = false }
                }
            }) else null)
    }
    if (sheet == "draft-review") {
        val draftIds = queueReview?.draftSows.takeIf { queueReadable }
        val rowsWithDrafts = projection?.rows.orEmpty().filter {
            it.pig.id in draftIds.orEmpty() && it.roomListed && !it.confirmedAbortion
        }
        FarrowingReviewSows(null, rowsWithDrafts, unitNames.toMap(), facts?.stamps.orEmpty(),
            onBack = { sheet = "end" }, draftCount = draftIds?.size) { id ->
            sheet = null
            returnToReview = "draft-review"
            openSow(id)
        }
    }
    if (sheet == "review" && reviewedOutcome == null && retainedOutcome == null) reviewStatus?.let { status ->
        FarrowingReviewSows(status, projection?.rows.orEmpty().filter { if (status == FarrowingRoomStatus.DONE) it.sowDied else it.status == status || status == FarrowingRoomStatus.ACTIVE && it.sowDied && it.canFinishFarrowing() },
            unitNames.toMap(), facts?.stamps.orEmpty(), { sheet = if (reviewFromOverview) "overview" else "end" }) { id ->
            val row = projection?.rows?.firstOrNull { it.pig.id == id }
            if (row?.status == FarrowingRoomStatus.LEFT && !(row.confirmedAbortion && row.roomListed)) {
                reviewedOutcome = row
            } else {
                sheet = null
                returnToReview = "review"
                openSow(id)
            }
        }
    }
    SideEffect { if (reviewedOutcome != null) retainedOutcome = reviewedOutcome }
    SentriPageRoute(reviewedOutcome != null, { reviewedOutcome = null }, onExited = { retainedOutcome = null }) {
        (reviewedOutcome ?: retainedOutcome)?.let { row ->
            FarrowingRecordPage(row, projection?.rows.orEmpty(), FarrowingRecordMode.LOG, timezone,
                onBack = { reviewedOutcome = null },
                localActions = queueReview?.localLog?.get(row.pig.id).orEmpty(), model = model)
        }
    }
    if (sheet == "saved") FarrowingSavedWorkSheet(savedWork, model, projection?.rows.orEmpty(), localOutcomeRevision) { sheet = null }
    if (sheet == "actions") FarrowingActionsMenu(unit?.let { if (zh) it.nameCn else it.nameEn }.orEmpty(),
        { sheet = null }, (availableSharedActions.takeIf { onSharedAction != null }.orEmpty()) + farrowingLocalFormActions) {
        batchToast = null
        batchPickerSession++
        batchAction = it
        retainedBatchAction = it
    }
    SentriPageRoute(batchAction != null, { batchAction = null }, retainContent = true, windowed = true,
        contentKey = Triple(state?.lease, unit?.id, batchPickerSession)) {
        if (unit != null) FarrowingActionSelection(unit, batchAction ?: retainedBatchAction,
            unitProjection?.rows.orEmpty().filter { it.roomListed && !it.sowDied && !it.localSowDied }.map { it.pig.id }.toSet(), model,
            { batchAction = null }, serverHealth = serverHealthActions,
            taskRows = unitProjection?.rows.orEmpty().associateBy { it.pig.id }, taskStamps = facts?.stamps.orEmpty(),
            pendingSowDeaths = queueReview?.sowDeaths?.keys.orEmpty(), active = visible && batchAction != null && localForm == null,
            simulateScanner = simulateScanner) {
            if (it.action in farrowingLocalFormActions) { retainedLocalForm = it; localForm = it }
            else onSharedAction?.invoke(it)
        }
    }
    SentriPageRoute(localForm != null, { localForm = null }, windowed = true) {
        retainedLocalForm?.let { request ->
            if (!request.fromBatchPicker && request.action == com.sentri.nativeapp.inspection.InspectionVerifyAction.TRANSFER) {
                com.sentri.nativeapp.home.MoveDestinationPage(units,
                    request.unit.id, request.pigs.mapNotNull { it.location?.penLocation }.toSet(),
                    request.pigs.joinToString(" · ") { it.earTag ?: it.earNotch ?: it.id },
                    { id, cached -> model?.readRoster(id, cached)?.value }, { localForm = null }, incoming = request.pigs.size.toLong())
            } else FarrowingLocalForm(request) { localForm = null }
        }
    }
    if (sheet == "pens") FarrowingPenMapSheet(roster, rosterFailed, unitProjection?.rows.orEmpty(), rows,
        scroll.currentKey("pen:", controlsHeight)?.removePrefix("pen:"), { sheet = null }, { mapAttempt++ }) { pen, color ->
            scope.launch {
                scroll.jumpToKey("pen:$pen", controlsHeight)
                rememberPen(pen, unit?.id)
                landing = pen to color
                sheet = null
            }
        }
    val farmUnitProfiles = remember(places) { (places.sections.flatMap { it.units } + places.unitsMissingSection).distinctBy { it.id } }
    val farmUnits = remember(farmUnitProfiles, zh) { farmUnitProfiles.map { it.id to if (zh) it.nameCn else it.nameEn } }
    fun openFoundRecord(result: FarrowingScanResult) {
        val profile = result.pig
        val target = farmUnitProfiles.firstOrNull { it.id == profile?.location?.unitId }
        if (profile != null && target != null && profile.lifecycle == "ACTIVE" && !result.simulated &&
            onOpenSowProfile?.invoke(target, profile) == true) return
        retainedScannedRecord = result
        scannedRecord = result
    }
    SentriPageRoute(find == "search", { find = null }, retainContent = true) {
        FarrowingFindPage(projection?.rows.orEmpty(), farmUnits, unit?.id,
            scanning = false, suspended = !visible || find == null || scanOpen || pigId != null || scannedRecord != null,
            onBack = { find = null }, onScan = { scanOpen = true }, onChoose = ::openSow,
            lookupScan = { model?.lookupScan(it) }, searchFarm = model?.takeIf { it.canSearchFarm }?.let { it::searchFarm },
            onFoundRecord = ::openFoundRecord)
    }
    SentriPageRoute(scanOpen, { scanOpen = false }) {
        FarrowingFindPage(projection?.rows.orEmpty(), farmUnits, unit?.id, scanning = true,
            suspended = !visible || !scanOpen || pigId != null || reviewedOutcome != null || scannedRecord != null,
            onBack = { scanOpen = false }, onScan = {}, onChoose = ::openSow, lookupScan = { model?.lookupScan(it) },
            onFoundRecord = ::openFoundRecord, simulateScanner = simulateScanner)
    }
    SentriPageRoute(scannedRecord != null, { scannedRecord = null }, windowed = true) {
        retainedScannedRecord?.let { FarrowingScannedRecord(it) { scannedRecord = null } }
    }

    val refreshAfterAbortion by rememberUpdatedState(onRefresh)
    SentriPageRoute(abortionOpen, { abortionOpen = false }, windowed = true, onExited = {
        abortionSow = null
        refreshAfterAbortion()
    }) {
        val lease = state?.lease
        val row = abortionSow
        val batch = task.task.batch.id
        if (row != null && lease != null && model != null) {
            val callbacks = remember(row, lease, model, task.task.id, batch) {
                model.abortion(lease, task.task.id, batch, row) { refreshAfterAbortion() }
            }
            if (row.pig.result?.ledgerRead != null && model.hasLedgerApi)
                FarrowingLedgerAbortion(row, model) { abortionOpen = false }
            else if (callbacks != null) FarrowingAbortionPage(row, task.task.id, batch, callbacks) { abortionOpen = false }
        }
    }

    SentriPageRoute(pigletsOpen, { pigletsOpen = false }, windowed = true, onExited = {
        pigletSow = null
    }) {
        projection?.rows?.firstOrNull { it.pig.id == pigletSow }?.let { row ->
            val farmUnits = remember(places) { (places.sections.flatMap { it.units } + places.unitsMissingSection).distinctBy { it.id } }
            FarrowingPigletPage(row, projection.rows, farmUnits, model, { pigletsOpen = false }, openFoster, timezone, moveUnits = units)
        }
    }

    SentriPageRoute(detailsId != null, { detailsId = null }, windowed = true) {
        if (recordRow != null) FarrowingRecordPage(recordRow, projection.rows, FarrowingRecordMode.DETAILS, timezone,
            onBack = { detailsId = null }, onLog = { logOpen = true }, onDeaths = { deathsOpen = true }, pending = drafts[recordRow.pig.id]?.pending.orEmpty(),
            readHistory = if (model?.canReadHistory == true && recordRow.pig.result?.firstAt != null) ({
                model.readHistory(recordRow, it)
            }) else null, localActions = queueReview?.localLog?.get(recordRow.pig.id).orEmpty(), historicalTarget = dashboardTarget)
    }
    var retainedRecordMode by remember { mutableStateOf(FarrowingRecordMode.LOG) }
    SideEffect { if (logOpen || deathsOpen) retainedRecordMode = if (deathsOpen) FarrowingRecordMode.DEATHS else FarrowingRecordMode.LOG }
    SentriPageRoute(logOpen || deathsOpen, { logOpen = false; deathsOpen = false }, windowed = true) {
        if (recordRow != null) {
            val editor = drafts[recordRow.pig.id]
            val localActions = queueReview?.localLog?.get(recordRow.pig.id).orEmpty()
            val undoable = editor?.undoable?.takeIf {
                it.beforeOtherActions(localActions) &&
                recordRow.pig.id !in queueReview?.sowDeaths.orEmpty() &&
                (if (it.input.afterFinish) recordRow.finishedLitter || recordRow.sowDied ||
                    recordRow.pig.id in queueReview?.finishes.orEmpty()
                else recordRow.pig.id !in queueReview?.finishes.orEmpty() &&
                    recordRow.status in setOf(FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.AWAITING)) &&
                    detail?.status in setOf("RUNNING", "SCHEDULED", "PLANNED")
            }
            FarrowingRecordPage(recordRow, projection.rows, retainedRecordMode, timezone,
                onBack = { logOpen = false; deathsOpen = false }, pending = editor?.pending.orEmpty(),
                visits = editor?.visits.orEmpty(), undoable = undoable, undoFailed = editor?.failed == true,
                onUndo = { model?.undoVisit(recordRow.pig.id, it) },
                photosForVisit = { model?.visitPhotos(it.pigId, it.photos).orEmpty() },
                localActions = localActions, photosForAction = { model?.actionPhotos(it).orEmpty() }, model = model,
                onLedgerUndo = if (model?.hasLedgerApi == true && detail?.status in setOf("RUNNING", "SCHEDULED")) ({
                    model.enqueueLedgerAction(recordRow, "UNDO", it)
                }) else null)
        }
    }

    if (sow != null) {
        key(sow.pig.id) {
            FarrowingSowSheet(sow, drafts[sow.pig.id], model, {
                pigId = null
                if (initialSowId == sow.pig.id) onBack()
                startSowInActions = false
                returnToReview?.let { sheet = it; returnToReview = null }
            },
                outstandingWork = queueReview?.takeIf { queueReadable }?.pending?.count {
                    sow.pig.id in it.pigIds && !(it.operation == FarrowingVisitInput.OPERATION && it.status == com.sentri.nativeapp.offline.CommandStatus.QUEUED)
                },
                pendingSowDeath = queueReview?.sowDeaths?.get(sow.pig.id),
                pendingFinish = queueReview?.finishes?.get(sow.pig.id),
                pendingDisposition = queueReview?.dispositions?.get(sow.pig.id), batchId = task.task.batch.id,
                taskEditable = detail?.status in setOf("RUNNING", "SCHEDULED", "PLANNED"), onDetails = {
                    detailsId = sow.pig.id; retainedDetailsId = sow.pig.id
                }, timezone = timezone, onPiglets = { foster, _ ->
                    pigletSow = sow.pig.id; pigletsOpen = true; openFoster = foster
                }, startInActions = startSowInActions,
                onAbortion = if (detail?.status == ProductionTaskStatus.RUNNING.name && model?.hasAbortionAction == true) ({
                    abortionSow = sow
                    abortionOpen = true
                }) else null,
                batchSerial = task.task.batch.serial,
                onRemovalSaved = { detailsId = sow.pig.id; retainedDetailsId = sow.pig.id; logOpen = true },
                availableSharedActions = availableSharedActions + com.sentri.nativeapp.inspection.InspectionVerifyAction.TRANSFER,
                onProfile = if (onOpenSowProfile != null && model != null) ({ _ ->
                    val profile = model.readSowProfile(sow.pig.id, activeOnly = false)
                    val targetUnit = (places.sections.flatMap { it.units } + places.unitsMissingSection)
                        .firstOrNull { it.id == (profile?.location?.unitId ?: sow.pig.location.unitId) }
                    if (profile == null || targetUnit == null || !onOpenSowProfile(targetUnit, profile)) false
                    else {
                        true
                    }
                }) else null,
                onGeneric = if (model != null) ({ action ->
                    val profile = model.readSowProfile(sow.pig.id)
                    val targetUnit = units.firstOrNull { it.id == sow.pig.location.unitId && it.id == profile?.location?.unitId }
                    if (profile == null || targetUnit == null) false else {
                        val request = FarrowingSharedAction(targetUnit, listOf(profile), action)
                        if (action == com.sentri.nativeapp.inspection.InspectionVerifyAction.TRANSFER) {
                            retainedLocalForm = request
                            localForm = request
                            true
                        } else onSharedAction?.invoke(request) == true
                    }
                }) else null)
        }
    }
}
