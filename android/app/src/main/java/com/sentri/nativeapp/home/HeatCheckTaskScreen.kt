package com.sentri.nativeapp.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.Dispatchers

/** Android working design: Farrowing room skeleton, legacy heat-check command semantics. */
@Composable internal fun HeatCheckTaskScreen(task: HomeScopedTask, places: HomePlaces,
    initialUnits: Set<String>, state: HomeEstrusDetailState?, model: HomeEstrusDetailViewModel?,
    timezone: String?, onBack: () -> Unit, savedWork: HomeSavedWork? = null) {
    val c = SentriTheme.colors
    val zh = LocalConfiguration.current.locales[0].language == "zh"
    val local = model?.local?.collectAsStateWithLifecycle()?.value.orEmpty()
    val endingState = model?.ending?.collectAsStateWithLifecycle()?.value
    val endingBlocksWrites = endingState?.busy == true ||
        endingState?.result?.status in setOf(CommandStatus.SYNCED, CommandStatus.UNCERTAIN) ||
        endingState?.review?.previous?.status in setOf(CommandStatus.SYNCED, CommandStatus.UNCERTAIN)
    val detail = state?.takeIf { it.taskId == task.task.id }?.result?.value
    val identityValid = detail != null && detail.id == task.task.id && detail.farmId == task.task.farmId && detail.batchId == task.task.batch.id
    val pigs = remember(detail, local, identityValid) {
        if (!identityValid) emptyList() else detail!!.pigs.filterNot { it.disabled }.map { pig ->
            val observation = local[pig.id]?.status
            if (pig.isInEstrus != true && observation != null) pig.copy(checkStatus = observation) else pig
        }
    }
    val pigsByUnit = remember(pigs) { pigs.groupBy { it.location?.unitId } }
    val units = remember(places, pigsByUnit) { places.sections.flatMap { it.units }.filter { it.id in pigsByUnit } }
    var unitId by rememberSaveable(task.task.id) { mutableStateOf(initialUnits.singleOrNull()) }
    val unit = units.firstOrNull { it.id == unitId } ?: units.firstOrNull { it.id in initialUnits } ?: units.firstOrNull()
    val unitPigs = unit?.let { pigsByUnit[it.id] }.orEmpty()
    val penCounts = remember(unitPigs) { unitPigs.groupingBy { it.location?.penLocation.orEmpty() }.eachCount() }
    val eligiblePigs = remember(unitPigs, local) { unitPigs.filter { it.isInEstrus != true && local[it.id]?.confirmed != true } }
    var lens by rememberSaveable(task.task.id) { mutableStateOf("waiting") }
    var filter by remember(task.task.id) { mutableStateOf(HeatFilter()) }
    var action by remember { mutableStateOf<EstrusStatus?>(null) }
    var roster by remember(unit?.id) { mutableStateOf<HomeUnitPenRoster?>(null) }
    var rosterFailed by remember(unit?.id) { mutableStateOf(false) }
    var rosterAttempt by remember { mutableIntStateOf(0) }
    var selected by rememberSaveable(task.task.id) { mutableStateOf(listOf<String>()) }
    var sheet by remember { mutableStateOf<String?>(null) }
    var pigId by remember { mutableStateOf<String?>(null) }
    var page by remember { mutableStateOf<String?>(null) }
    val now = remember(detail, local) { System.currentTimeMillis() }
    val scroll = rememberSentriScrollState(task.task.id, unit?.id)
    val scope = rememberCoroutineScope()
    val writable = !endingBlocksWrites && identityValid && detail!!.status in setOf("RUNNING", "SCHEDULED") && model?.canWrite == true
    val settled = LocalSentriPageSettled.current
    var showRows by remember(task.task.id) { mutableStateOf(false) }
    LaunchedEffect(settled) { if (settled) { withFrameNanos { }; showRows = true } }
    LaunchedEffect(eligiblePigs, identityValid) {
        if (identityValid) {
            val eligibleIds = eligiblePigs.mapTo(hashSetOf()) { it.id }
            selected = selected.filter { it in eligibleIds }
        }
    }
    val locale = LocalConfiguration.current.locales[0]
    val facts by produceState<Map<String, HeatRowFacts>?>(null, detail, now, timezone, locale, showRows) {
        if (showRows) value = withContext(Dispatchers.Default) { prepareHeatFacts(detail?.pigs.orEmpty(), now, timezone, locale) }
    }
    LaunchedEffect(unit?.id, model, settled, rosterAttempt) {
        val id = unit?.id
        if (id != null && model != null && settled) {
            rosterFailed = false
            try { model.readPenRoster(id, true)?.let { roster = it.value } }
            catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
            catch (_: Exception) { /* Refresh below when no local roster exists. */ }
            try { model.readPenRoster(id, false)?.let { roster = it.value } }
            catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
            catch (_: Exception) { rosterFailed = roster == null }
        }
    }
    val rows = remember(unitPigs, lens, filter, facts) { unitPigs.filter {
        heatMatchesWithForecast(it, lens, "all", "", facts?.get(it.id)?.expected) && filter.matches(it, facts?.get(it.id)?.expected)
    } }
    val groups = remember(rows) { rows.groupBy { it.location?.penLocation.orEmpty() }.toSortedMap() }
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().testTag("heat-task-room")) {
        Row(Modifier.fillMaxWidth().heightIn(min = 56.dp).padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Text(stringResource(R.string.ht_title), Modifier.weight(1f).padding(start = 12.dp), fontFamily = SentriType.sans, fontSize = 20.sp, fontWeight = FontWeight.SemiBold)
            if (identityValid && model?.canWrite == true &&
                (detail.status in setOf("RUNNING", "SCHEDULED") || endingState?.result?.status == CommandStatus.SYNCED)) TextButton({ sheet = "end" }) {
                Text(stringResource(R.string.ht_header_end), color = c.red, fontSize = 13.sp)
            }
            HomeOfflineStatusButton(savedWork) { sheet = "saved" }
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 6.dp), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(stringResource(R.string.connected_batch, task.task.batch.serial), fontFamily = SentriType.sans, fontSize = 12.sp, color = c.muted)
            if (detail?.status == "COMPLETED") Text(stringResource(R.string.ht_ended), fontSize = 12.sp, color = c.muted)
        }
        SentriScrollColumn(Modifier.weight(1f).testTag("heat-task-list"), state = scroll,
            contentPadding = PaddingValues(horizontal = 18.dp, vertical = 10.dp)) {
            item("summary") {
                SentriPanel() { Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f).clickable { sheet = "units" }.padding(end = 12.dp)) {
                        Text(unit?.let { if (zh) it.nameCn else it.nameEn } ?: stringResource(R.string.ht_choose_unit), fontFamily = SentriType.sans, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                        Text(stringResource(R.string.ht_signs_count, unitPigs.count { it.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS && !heatInHeat(it) }), fontSize = 12.sp, color = c.muted)
                    }
                    Box(Modifier.width(1.dp).height(52.dp).background(c.rule))
                    Column(Modifier.weight(1f).clickable { sheet = "overview" }.padding(start = 12.dp)) {
                        Text(stringResource(R.string.ht_overview), fontFamily = SentriType.sans, fontSize = 12.sp, color = c.muted)
                        Text("${pigs.count { it.isInEstrus == true }} / ${pigs.size}", fontFamily = SentriType.mono, fontSize = 23.sp)
                        Text(stringResource(R.string.ht_confirmed), fontSize = 11.sp, color = c.muted)
                        HeatProgress(pigs, Modifier.padding(top = 10.dp))
                    }
                    SentriIcon("chevron", null, Modifier.size(16.dp), c.muted)
                } }
                Spacer(Modifier.height(12.dp))
            }
            item("lenses") {
                Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SentriSegment(listOf(
                        SentriSegmentOption("waiting", stringResource(R.string.ht_waiting), unitPigs.count { !heatInHeat(it) }),
                        SentriSegmentOption("heat", stringResource(R.string.ht_in_heat), unitPigs.count(::heatInHeat)),
                        SentriSegmentOption("all", stringResource(R.string.ht_all), unitPigs.size)), lens, stringResource(R.string.ht_status), { lens = it }, Modifier.weight(1f))
                    Box(Modifier.fillMaxHeight().aspectRatio(1f)) {
                        SentriIconButton("filter", stringResource(R.string.ht_filter), { sheet = "filter" }, Modifier.fillMaxSize())
                        if (filter.count > 0) Text(filter.count.toString(), Modifier.align(Alignment.TopEnd).background(c.ink).padding(horizontal = 4.dp), color = c.paper, fontSize = 10.sp)
                    }
                }
                Spacer(Modifier.height(10.dp))
                if (filter.count > 0) Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text(stringResource(R.string.ht_filter_count, filter.count), Modifier.weight(1f), fontSize = 12.sp, color = c.muted)
                    TextButton({ filter = HeatFilter() }) { Text(stringResource(R.string.ht_clear), color = c.muted) }
                }
            }
            when {
                !showRows || facts == null || state == null || state.loading && detail == null -> item { SentriInlineLoading(stringResource(R.string.ht_loading)) }
                state.failed && detail == null -> item { SentriRow(stringResource(R.string.ht_load_failed), null, "alert", { model?.refresh() }) }
                !identityValid -> item { Text(stringResource(R.string.ht_missing), color = c.muted) }
                rows.isEmpty() -> item { Text(stringResource(R.string.ht_empty), Modifier.padding(vertical = 28.dp), color = c.muted) }
                else -> groups.forEach { (pen, members) ->
                    item("pen:$pen") { SentriPanel(Modifier.padding(top = 12.dp)) { Column {
                        Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(pen.ifBlank { stringResource(R.string.ht_no_pen) }, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
                            val total = penCounts.getValue(pen)
                            Text(" · " + stringResource(R.string.ht_heads, total), Modifier.weight(1f), fontSize = 12.sp, color = c.muted)
                            if (members.size != total) Text(stringResource(R.string.ht_shown, members.size), fontSize = 12.sp, color = c.muted)
                        }
                        members.forEachIndexed { index, pig ->
                            HeatPigRow(pig, selected = pig.id in selected, writable = writable && local[pig.id]?.confirmed != true,
                                localStatus = local[pig.id]?.queueStatus, facts = facts?.get(pig.id),
                                onSelect = { selected = if (pig.id in selected) selected - pig.id else selected + pig.id },
                                onOpen = { pigId = pig.id })
                            if (index < members.lastIndex) HorizontalDivider(Modifier.padding(start = 56.dp, end = 14.dp), color = c.rule)
                        }
                    } } }
                }
            }
        }
        HeatTaskDock(selected.size, { action = null; page = "pick" }, { selected = emptyList() },
            { sheet = "pens" }, { page = "search" }, { page = "scan" }, { sheet = "actions" },
            showMap = roster?.let { (it.registeredPens?.size ?: it.pens.size) > 1 } != false)
    }
    val pig = pigs.firstOrNull { it.id == pigId }
    if (pig != null) key(pig.id) {
        val nextIds = remember {
            groups.values.asSequence().flatten().dropWhile { it.id != pig.id }.drop(1).map { it.id }.toList()
        }
        val nextId = nextIds.firstOrNull { id -> eligiblePigs.any { it.id == id } }
        HeatPigSheet(pig, facts?.get(pig.id), writable, model, task.task, { pigId = null },
            if (page == null && nextId != null) ({ pigId = nextId }) else null)
    }
    if (sheet == "saved") SentriSheet(stringResource(R.string.home_saved_work), stringResource(R.string.home_back), stringResource(R.string.home_close), { sheet = null }) {
        if (savedWork == null) Text(stringResource(R.string.connected_saved_unavailable))
        else SentriPanel { Column {
            SentriRow(stringResource(R.string.connected_saved_waiting, savedWork.waiting), null, "upload", null)
            SentriRow(stringResource(R.string.connected_saved_uploading, savedWork.uploading), null, "refresh", null)
            SentriRow(stringResource(R.string.connected_saved_attention, savedWork.attention), null, "alert", null)
            if (savedWork.farrowingWaiting > 0) SentriRow(stringResource(R.string.fr_pending_summary, savedWork.farrowingWaiting), null, "clock", null)
        } }
    }
    if (sheet == "units") SentriSheet(stringResource(R.string.ht_choose_unit), stringResource(R.string.home_back), stringResource(R.string.home_close), { sheet = null }) {
        units.forEach { candidate -> SentriRow(if (zh) candidate.nameCn else candidate.nameEn,
            stringResource(R.string.ht_heads, pigsByUnit[candidate.id].orEmpty().size), null,
            { if (candidate.id != unit?.id) selected = emptyList(); unitId = candidate.id; sheet = null }, selected = candidate.id == unit?.id) }
    }
    if (sheet == "filter") HeatFilterSheet(filter, unitPigs, lens, facts, { sheet = null }, { filter = it; sheet = null })
    if (sheet == "pens") HeatTaskPenMap(roster, unitPigs, rows,
        scroll.currentKey("pen:")?.removePrefix("pen:"), rosterFailed, { rosterAttempt++ }, { sheet = null }) { pen ->
        scope.launch { scroll.jumpToKey("pen:$pen"); sheet = null }
    }
    if (sheet == "actions") SentriSheet(stringResource(R.string.ht_actions), stringResource(R.string.home_back), stringResource(R.string.home_close), { sheet = null }, containerColor = c.background) {
        Text(if (selected.isNotEmpty()) stringResource(R.string.ht_selected, selected.size) else unit?.let { if (zh) it.nameCn else it.nameEn }.orEmpty(), fontSize = 13.sp, color = c.muted)
        if (writable) HeatOutcomeChoices(null, true) { value ->
            action = value
            if (selected.isEmpty()) { sheet = null; page = "pick" } else sheet = "bulk"
        } else Text(stringResource(R.string.ht_read_only), color = c.muted)
    }
    if (sheet == "overview") SentriSheet(stringResource(R.string.ht_overview),
        stringResource(R.string.home_back), stringResource(R.string.home_close), { sheet = null }) {
        HeatTaskOverview(task.task, pigs, local, units.map { it.id to if (zh) it.nameCn else it.nameEn })
    }
    if (sheet == "end") HeatTaskEndSheet(task.task.id, model, { sheet = null }, { sheet = null })
    if (sheet == "bulk") HeatBulkSheet(selected.mapNotNull { id -> pigs.find { it.id == id } }, initialChoice = action, onClose = { sheet = null; if (selected.isEmpty()) page = null },
        onSave = { targets, draft ->
            val failed = mutableListOf<String>()
            var changed = false
            targets.forEach { target ->
                try {
                    val result = model!!.savePig(task.task, target.id, draft, refreshParent = false)
                    if (result.status == CommandStatus.SYNCED) changed = true
                    if (result.status in setOf(CommandStatus.FAILED, CommandStatus.CONFLICTED, CommandStatus.UNCERTAIN, CommandStatus.IN_FLIGHT)) failed += target.id
                }
                catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
                catch (_: Exception) { failed += target.id }
            }
            if (changed) model?.refreshProductionParent()
            selected = failed
            failed
        })
    var lastPage by remember { mutableStateOf("search") }
    SideEffect { if (page != null) lastPage = page!! }
    SentriPageRoute(page != null, { page = null }) {
        if (lastPage == "pick") HeatTaskSelection(eligiblePigs, selected, facts,
            { selected = it }, { page = null }, { if (action == null) sheet = "actions" else sheet = "bulk" })
        else HeatTaskFindPage(pigs, scanning = lastPage == "scan", suspended = pigId != null, onBack = { page = null }, onChoose = { target ->
            pigId = target.id
        })
    }
}

@Composable internal fun heatPigCode(pig: EstrusPig) = pig.earTag?.takeIf(String::isNotBlank) ?: pig.earNotch?.takeIf(String::isNotBlank) ?: stringResource(R.string.inspection_no_tag)
internal fun heatFilterLabel(value: String) = when (value) {
    "signs" -> R.string.ht_signs; "due" -> R.string.ht_due; "future" -> R.string.ht_future; "unknown" -> R.string.ht_unknown; else -> R.string.ht_all
}
