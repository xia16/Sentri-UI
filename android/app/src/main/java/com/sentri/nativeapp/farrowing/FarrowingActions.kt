package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

internal val farrowingBatchActions = listOf(InspectionVerifyAction.CONDITION, InspectionVerifyAction.TREAT,
    InspectionVerifyAction.CARE, InspectionVerifyAction.NOTE, InspectionVerifyAction.MEASURE,
    InspectionVerifyAction.FEED, InspectionVerifyAction.TRANSFER)

internal fun farrowingSharedActions(healthAvailable: Boolean, previewEnabled: Boolean,
    measurementsAvailable: Boolean = false, notesAvailable: Boolean = false): Set<InspectionVerifyAction> =
    (farrowingBatchActions + InspectionVerifyAction.RESOLVE).filterTo(linkedSetOf()) { previewEnabled || healthAvailable && it in healthActions ||
        measurementsAvailable && it == InspectionVerifyAction.MEASURE || notesAvailable && it == InspectionVerifyAction.NOTE }

data class FarrowingSharedAction(val unit: FarmUnit, val pigs: List<PigProfile>, val action: InspectionVerifyAction,
    val fromBatchPicker: Boolean = false)

internal val farrowingLocalFormActions = setOf(InspectionVerifyAction.FEED, InspectionVerifyAction.TRANSFER)

@Composable internal fun FarrowingLocalForm(request: FarrowingSharedAction, onBack: () -> Unit) {
    if (request.action == InspectionVerifyAction.FEED) {
        val pigs = remember(request) { request.pigs.map { pig ->
            FeedPig(pig.id, pig.earTag ?: pig.earNotch ?: pig.extendedEarTag ?: pig.id, base = null,
                active = pig.lifecycle == "ACTIVE")
        } }
        var draft by remember(request) { mutableStateOf(FeedEditDraft.open(pigs)) }
        FeedAdjustmentPage(pigs, draft, { draft = it }, onBack, onSave = {}, showSampleBadge = false)
    } else {
        SentriDetailPage(stringResource(R.string.inspection_verify_tile_transfer), stringResource(R.string.fr_back), onBack) {
            SentriPanel { SentriRow(stringResource(R.string.fr_batch_transfer_pending),
                stringResource(R.string.inspection_selected_count, request.pigs.size), "transfer", null) }
        }
    }
}

internal data class FarrowingBatchReturn(val entryId: String, val action: InspectionVerifyAction?, val affected: Int,
    val preview: Boolean = true, val local: Boolean = false)

@Composable internal fun FarrowingBatchToast(receipt: FarrowingBatchReturn, modifier: Modifier = Modifier, onDismiss: () -> Unit) {
    val action = receipt.action ?: return
    val name = stringResource(verifyActionLabel(action))
    val title = if (receipt.affected == 1) stringResource(R.string.fr_batch_result_one, name)
        else stringResource(R.string.fr_batch_result, name, receipt.affected)
    SentriToast(title,
        if (receipt.preview) stringResource(R.string.fr_batch_result_preview) else null,
        modifier.clickable(onClick = onDismiss).testTag("farrowing-batch-receipt"), icon = "check")
}

@Composable internal fun FarrowingActionsMenu(unitName: String, onBack: () -> Unit,
    actions: Set<InspectionVerifyAction> = farrowingBatchActions.toSet(), onChoose: (InspectionVerifyAction) -> Unit) {
    SentriSheet(stringResource(R.string.fr_actions), stringResource(R.string.fr_back), stringResource(R.string.home_close), onBack,
        centeredTitle = true, headerContent = {
            Text(stringResource(R.string.fr_batch_in_unit, unitName), Modifier.fillMaxWidth(), textAlign = androidx.compose.ui.text.style.TextAlign.Center, fontSize = 13.sp, color = SentriTheme.colors.muted)
        }) {
        FarrowingActionTiles(farrowingBatchActions, actions, onChoose)
    }
}

@Composable internal fun FarrowingActionTiles(actions: List<InspectionVerifyAction>, enabled: Set<InspectionVerifyAction>,
    onChoose: (InspectionVerifyAction) -> Unit) {
    SentriActionGrid(actions.map { action ->
        SentriActionTile("farrowing-action-${action.name}", stringResource(when (action) {
            InspectionVerifyAction.CONDITION -> R.string.inspection_verify_tile_condition
            InspectionVerifyAction.TREAT -> R.string.inspection_verify_tile_treat
            InspectionVerifyAction.CARE -> R.string.inspection_verify_tile_care
            InspectionVerifyAction.RESOLVE -> R.string.inspection_verify_tile_resolve
            InspectionVerifyAction.NOTE -> R.string.inspection_verify_tile_note
            InspectionVerifyAction.MEASURE -> R.string.inspection_verify_tile_measure
            InspectionVerifyAction.FEED -> R.string.inspection_verify_tile_feed
            else -> R.string.inspection_verify_tile_transfer
        }),
            when (action) { InspectionVerifyAction.CONDITION -> "condition"; InspectionVerifyAction.TREAT -> "treat"
                InspectionVerifyAction.CARE -> "care"; InspectionVerifyAction.RESOLVE -> "check"; InspectionVerifyAction.NOTE -> "note"
                InspectionVerifyAction.MEASURE -> "measure"; InspectionVerifyAction.FEED -> "feed"; else -> "transfer" },
            description = stringResource(verifyActionLabel(action)), onClick = { onChoose(action) }, enabled = action in enabled)
    })
}

private enum class BatchPigScope { ANY, TASK, OTHER }

private data class BatchPigFilter(val scope: BatchPigScope = BatchPigScope.ANY, val hasCondition: Boolean = false) {
    fun matches(pig: PigProfile, taskIds: Set<String>): Boolean {
        val recordedConditions = pig.conditions?.any { it.status == com.sentri.nativeapp.health.ConditionStatus.ACTIVE }
            ?: pig.health?.let { it.diseases.isNotEmpty() || it.symptoms.isNotEmpty() }
        if (hasCondition && recordedConditions != true) return false
        return when (scope) {
            BatchPigScope.ANY -> true
            BatchPigScope.TASK -> pig.id in taskIds
            BatchPigScope.OTHER -> pig.id !in taskIds
        }
    }
}

@Composable internal fun FarrowingActionSelection(unit: FarmUnit, action: InspectionVerifyAction, taskIds: Set<String>,
    model: FarrowingTaskViewModel?, onBack: () -> Unit, serverHealth: Boolean = false,
    taskRows: Map<String, FarrowingRoomRow> = emptyMap(), taskStamps: Map<String, String> = emptyMap(),
    pendingSowDeaths: Set<String> = emptySet(), active: Boolean = true,
    simulateScanner: Boolean = com.sentri.nativeapp.BuildConfig.DEBUG, onUse: (FarrowingSharedAction) -> Unit) {
    val c = SentriTheme.colors
    val zh = LocalConfiguration.current.locales[0].language == "zh"
    var roster by remember(unit.id) { mutableStateOf<CachedResult<UnitPigProfileRoster>?>(null) }
    var failed by remember { mutableStateOf(false) }
    var attempt by remember { mutableIntStateOf(0) }
    val query = remember { mutableStateOf("") }
    var appliedQuery by remember { mutableStateOf("") }
    var picked by remember { mutableStateOf(emptySet<String>()) }
    var filter by remember { mutableStateOf(BatchPigFilter()) }
    var filterDraft by remember { mutableStateOf<BatchPigFilter?>(null) }
    var scanning by remember { mutableStateOf(false) }
    var scanPreview by remember { mutableStateOf(FarrowingScannerPreview()) }
    var highlight by remember { mutableStateOf<Pair<Long, String>?>(null) }
    var sequence by remember { mutableLongStateOf(0) }
    var misses by remember { mutableStateOf(emptyList<FarrowingScanResult>()) }
    var shownRecord by remember { mutableStateOf<FarrowingScanResult?>(null) }
    var retainedRecord by remember { mutableStateOf<FarrowingScanResult?>(null) }
    val lookingUp = remember { mutableSetOf<String>() }
    val keyboard = LocalSoftwareKeyboardController.current
    val focus = LocalFocusManager.current
    val scope = rememberCoroutineScope()
    val scroll = rememberSentriScrollState(unit.id)
    val unitName = if (zh) unit.nameCn else unit.nameEn
    val previewOtherUnit = stringResource(R.string.fr_scan_preview_other_unit)
    LaunchedEffect(unit.id, attempt, model) {
        failed = false
        try { model?.readUnitPigs(unit.id, true)?.let { roster = it } }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { /* Keep the cached complete roster while refreshing. */ }
        try { model?.readUnitPigs(unit.id, false)?.let { roster = it } }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { failed = roster == null }
    }
    val all = remember(roster, unit) {
        roster?.value?.pigs.orEmpty().filter { it.farmId == unit.farmId && it.location?.unitId == unit.id && it.lifecycle == "ACTIVE" }
    }
    val selected = remember(all, picked) { all.filter { it.id in picked } }
    val previewMembers = remember(all) {
        val codeCounts = all.flatMap { listOfNotNull(it.earTag, it.earNotch, it.extendedEarTag).distinct() }
            .groupingBy { it }.eachCount()
        all.filter { pig ->
            val code = pig.earTag?.takeIf(String::isNotBlank) ?: pig.earNotch?.takeIf(String::isNotBlank)
            code != null && codeCounts[code] == 1
        }
    }
    val careAllowed = remember(action, selected, zh, serverHealth) {
        serverHealth || action !in setOf(InspectionVerifyAction.CARE, InspectionVerifyAction.RESOLVE) || findingActionAvailability(selected.map { verificationPig(it, zh) }) == FindingActionAvailability.AVAILABLE
    }
    val selectionChanged = picked.size != selected.size
    fun matchesQuery(pig: PigProfile): Boolean = appliedQuery.isBlank() ||
        listOfNotNull(pig.earTag, pig.earNotch, pig.extendedEarTag, pig.location?.penLocation).any { it.contains(appliedQuery, true) }
    val visible = remember(all, filter, taskIds, appliedQuery, highlight) {
        all.filter { it.id == highlight?.second || filter.matches(it, taskIds) && matchesQuery(it) }
            .groupBy { it.location?.penLocation.orEmpty() }.toSortedMap(farrowingPenOrder)
    }
    LaunchedEffect(highlight) {
        val pulse = highlight ?: return@LaunchedEffect
        val pen = all.firstOrNull { it.id == pulse.second }?.location?.penLocation.orEmpty()
        scroll.animateScrollToKey("batch-pen:$pen")
        delay(1600)
        if (highlight == pulse) highlight = null
    }
    fun onRead(code: String) {
        val matches = all.filter { code in listOf(it.earTag, it.earNotch, it.extendedEarTag) }
        if (matches.size == 1) {
            val pig = matches.single()
            picked = picked + pig.id
            misses = misses.filterNot { it.code == code }
            highlight = ++sequence to pig.id
        } else if (lookingUp.add(code)) scope.launch {
            try {
                val result = if (matches.size > 1) FarrowingScanResult(code, message = R.string.fr_scan_ambiguous) else {
                    val lookup = try { model?.lookupScan(code) }
                    catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { null }
                    farrowingScanResult(code, lookup)
                }
                misses = (listOf(result) + misses.filterNot { it.code == code }).take(20)
                scroll.animateScrollToKey("batch-misses")
            } finally { lookingUp.remove(code) }
        }
    }
    fun previewRead() {
        val roll = kotlin.random.Random.nextInt(100)
        if (roll < 60 && previewMembers.isNotEmpty()) {
            val pig = previewMembers.filterNot { it.id in picked }.ifEmpty { previewMembers }.random()
            picked = picked + pig.id
            highlight = ++sequence to pig.id
            return
        }
        val profile = farrowingScanPreviewPig(dead = false)
        val result = when {
            roll < 60 -> FarrowingScanResult("DEMO-UNKNOWN", message = R.string.fr_scan_unknown, simulated = true)
            roll < 75 -> FarrowingScanResult("DEMO-OTHER", profile.copy(earTag = "DEMO-OTHER", location =
                PigProfileLocation("preview", "preview-other", null, "3", null, null, "A2", 2, null,
                    PigLocationName("3", previewOtherUnit, previewOtherUnit), null, null, null)), simulated = true)
            roll < 83 -> FarrowingScanResult("DEMO-DIED", profile.copy(earTag = "DEMO-DIED", lifecycle = "DEAD"), simulated = true)
            roll < 90 -> FarrowingScanResult("DEMO-SOLD", profile.copy(earTag = "DEMO-SOLD", lifecycle = "SOLD"), simulated = true)
            roll < 97 -> FarrowingScanResult("DEMO-UNKNOWN", message = R.string.fr_scan_unknown, simulated = true)
            else -> FarrowingScanResult("DEMO-DUPLICATE", message = R.string.fr_scan_ambiguous, simulated = true)
        }
        scope.launch {
            misses = (listOf(result) + misses.filterNot { it.code == result.code }).take(20)
            scroll.animateScrollToKey("batch-misses")
        }
    }
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().imePadding().testTag("farrowing-batch-pick")) {
        Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.fr_back), onBack)
            Column(Modifier.padding(start = 12.dp)) {
                Text(stringResource(R.string.fr_choose_pigs), fontSize = 20.sp, fontFamily = SentriType.sans)
                Text(stringResource(R.string.fr_batch_action_scope, stringResource(verifyActionLabel(action)), unitName),
                    fontSize = 12.sp, color = c.muted)
            }
        }
        SentriLookupToolbar(Modifier.padding(horizontal = 18.dp),
            filterCount = (if (filter.scope == BatchPigScope.ANY) 0 else 1) + if (filter.hasCondition) 1 else 0,
            filterLabel = stringResource(R.string.fr_filter), badgeModifier = Modifier.testTag("farrowing-batch-filter-count"),
            onFilter = { keyboard?.hide(); focus.clearFocus(); filterDraft = filter }) { fieldModifier ->
            if (scanning && shownRecord == null && filterDraft == null && active) {
                FarrowingRosterScanner({ scanning = false }, R.string.fr_scan_unverified,
                    fieldModifier, batch = true,
                    onPreviewRead = if (simulateScanner) ::previewRead else null, previewSession = scanPreview) { code -> onRead(code); true }
            } else {
                FarrowingBatchSearch(query, { appliedQuery = it },
                    fieldModifier.testTag("farrowing-batch-search"), scanEnabled = roster != null) {
                    keyboard?.hide()
                    focus.clearFocus()
                    scanPreview = FarrowingScannerPreview()
                    scanning = true
                }
            }
        }
        SentriScrollColumn(Modifier.weight(1f), state = scroll, contentPadding = PaddingValues(horizontal = 18.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (roster == null) item {
                if (failed) SentriButton(stringResource(R.string.fr_retry), { attempt++ }, primary = false)
                else SentriInlineLoading(stringResource(R.string.fr_loading))
            }
            if (selectionChanged) item {
                Text(stringResource(R.string.fr_selection_changed), color = c.amber, fontSize = 12.sp)
                SentriButton(stringResource(R.string.fr_clear), { picked = selected.map { it.id }.toSet() }, primary = false)
            }
            if (misses.isNotEmpty()) item("batch-misses") {
                val outside = misses.map { result ->
                    val profile = result.pig
                    val lifecycle = profile?.lifecycle
                    val knownAway = lifecycle in setOf("DEAD", "SOLD", "REMOVED", "MISSING")
                    val unitLabel = profile?.location?.unit?.let { if (zh) it.nameCn else it.nameEn }?.takeIf(String::isNotBlank)
                    val heading = when {
                        knownAway -> stringResource(R.string.fr_batch_not_on_farm)
                        profile == null -> stringResource(result.message ?: R.string.fr_scan_unverified)
                        unitLabel != null && profile.location?.unitId != unit.id -> unitLabel
                        else -> stringResource(R.string.fr_batch_reads_outside)
                    }
                    heading to result
                }.groupBy({ it.first }, { it.second })
                outside.forEach { (heading, results) ->
                    SentriSectionHeading(heading, Modifier.padding(bottom = 6.dp))
                    SentriPanel { Column {
                        results.forEachIndexed { index, result ->
                            if (index > 0) HorizontalDivider(color = c.rule)
                            val status = when (result.pig?.lifecycle) {
                                "DEAD" -> R.string.fr_scan_died
                                "SOLD" -> R.string.fr_scan_sold
                                "REMOVED" -> R.string.fr_scan_removed
                                "MISSING" -> R.string.fr_scan_missing
                                else -> null
                            }
                            val pen = result.pig?.location?.penLocation?.let(::farrowingPenLabel)
                            val detail = if (status != null) stringResource(status) else pen
                            SentriRow(result.code, detail, "tag", if (result.pig != null) ({ retainedRecord = result; shownRecord = result }) else null)
                        }
                    } }
                    Spacer(Modifier.height(10.dp))
                }
                Spacer(Modifier.height(12.dp))
                SentriSectionHeading(unitName)
            }
            visible.forEach { (pen, pigs) -> item("batch-pen:$pen") {
                SentriPanel { Column {
                    Row(Modifier.padding(14.dp), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                        Text(if (pen.isBlank()) stringResource(R.string.fr_no_pen) else farrowingPenLabel(pen),
                            fontFamily = SentriType.sans, fontSize = 14.sp)
                        Text("· " + stringResource(if (pigs.size == 1) R.string.fr_batch_one_pig else R.string.fr_batch_pig_count, pigs.size),
                            fontFamily = SentriType.sans, fontSize = 12.sp, color = c.muted)
                    }
                    pigs.forEach { pig ->
                        HorizontalDivider(color = c.rule)
                        val verified = remember(pig, zh) { verificationPig(pig, zh) }
                        val code = pig.earTag?.takeIf(String::isNotBlank) ?: pig.earNotch?.takeIf(String::isNotBlank)
                            ?: stringResource(R.string.inspection_no_tag)
                        val toggle: (Boolean) -> Unit = { checked -> picked = if (checked) picked + pig.id else picked - pig.id }
                        val sow = taskRows[pig.id]?.takeIf { pig.id in taskIds }
                        if (sow != null) FarrowingAnimalRow(sow, taskStamps[pig.id], highlightQuery = appliedQuery,
                            pendingSowDeath = pig.id in pendingSowDeaths,
                            modifier = Modifier.testTag("farrowing-batch-sow-${pig.id}"), selected = pig.id in picked,
                            selectionLabel = stringResource(R.string.fr_batch_toggle, code), onSelectedChange = toggle,
                            arriving = highlight?.second == pig.id, onOpen = { toggle(pig.id !in picked) })
                        else SentriAnimalRow(code, inspectionRosterDetail(pig),
                            verified.findings.map { it.name }, verified.findings.joinToString { it.name },
                            onOpen = { toggle(pig.id !in picked) }, selected = pig.id in picked,
                            selectionLabel = stringResource(R.string.fr_batch_toggle, code), onSelectedChange = toggle,
                            highlightQuery = appliedQuery, arriving = highlight?.second == pig.id,
                            diseaseNames = verified.findings.filter { it.key.startsWith("d:") }.map { it.name }.toSet(),
                            conditionContent = if (pig.conditions != null) ({ modifier ->
                                InspectionConditionTags(pig.conditions, modifier)
                            }) else null)
                    }
                } }
            } }
            if (roster != null && visible.isEmpty()) item { Text(stringResource(R.string.fr_batch_empty), color = c.muted) }
            if (selected.isNotEmpty() && !careAllowed) item { Text(stringResource(R.string.inspection_care_no_common), color = c.muted, fontSize = 12.sp) }
        }
        HorizontalDivider(color = c.rule)
        Row(Modifier.fillMaxWidth().background(c.paper).padding(18.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SentriButton(stringResource(R.string.fr_back), onBack, Modifier.weight(1f), primary = false, leadingIcon = "back")
            val next = when (selected.size) {
                0 -> stringResource(R.string.fr_batch_next)
                1 -> stringResource(R.string.fr_batch_next_one)
                else -> stringResource(R.string.fr_next_pigs, selected.size)
            }
            SentriButton(next, { scanning = false; onUse(FarrowingSharedAction(unit, selected, action, fromBatchPicker = true)) },
                Modifier.weight(2f), enabled = selected.isNotEmpty() && careAllowed && !selectionChanged)
        }
    }
    filterDraft?.let { draft ->
        SentriSheet(stringResource(R.string.fr_batch_filter), stringResource(R.string.fr_back), stringResource(R.string.home_close),
            { filterDraft = null }, centeredTitle = true, headerAction = if (draft != BatchPigFilter()) ({
                androidx.compose.material3.TextButton({ filterDraft = BatchPigFilter() }) {
                    Text(stringResource(R.string.fr_clear), color = c.ink)
                }
            }) else null, footerContent = { back ->
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    SentriButton(stringResource(R.string.fr_back), back, Modifier.weight(1f), primary = false, leadingIcon = "back")
                    val count = all.count { draft.matches(it, taskIds) && matchesQuery(it) }
                    SentriButton(stringResource(R.string.fr_batch_show, count), { filter = draft; filterDraft = null }, Modifier.weight(2f))
                }
            }) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                SentriSectionHeading(stringResource(R.string.fr_batch_pigs))
                SentriSegment(listOf(SentriSegmentOption("any", stringResource(R.string.fr_batch_any)),
                    SentriSegmentOption("task", stringResource(R.string.fr_batch_in_task)),
                    SentriSegmentOption("other", stringResource(R.string.fr_batch_other))),
                    draft.scope.name.lowercase(), stringResource(R.string.fr_batch_pigs), onSelect = {
                    filterDraft = draft.copy(scope = BatchPigScope.valueOf(it.uppercase()))
                })
                SentriSectionHeading(stringResource(R.string.fr_batch_condition))
                SentriSegment(listOf(SentriSegmentOption("any", stringResource(R.string.fr_batch_any)),
                    SentriSegmentOption("recorded", stringResource(R.string.fr_batch_has_condition))),
                    if (draft.hasCondition) "recorded" else "any", stringResource(R.string.fr_batch_condition), onSelect = {
                    filterDraft = draft.copy(hasCondition = it == "recorded")
                })
            }
        }
    }
    SentriPageRoute(shownRecord != null, { shownRecord = null }) {
        retainedRecord?.let { FarrowingScannedRecord(it, R.string.fr_batch_outside_list) { shownRecord = null } }
    }
}

/** Raw keystrokes recompose only the input; the eager roster changes after the debounce. */
@Composable private fun FarrowingBatchSearch(query: MutableState<String>, onQueryApplied: (String) -> Unit,
    modifier: Modifier = Modifier, scanEnabled: Boolean, onScan: () -> Unit) {
    val apply by rememberUpdatedState(onQueryApplied)
    LaunchedEffect(query.value) {
        if (query.value.isNotBlank()) delay(180)
        apply(query.value.trim())
    }
    FarrowingLookupField(query.value, { query.value = it }, stringResource(R.string.fr_search_hint),
        modifier, scanEnabled = scanEnabled, onScan = onScan)
}
