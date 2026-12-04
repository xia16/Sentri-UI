package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import android.view.HapticFeedbackConstants
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.devices.*
import com.sentri.nativeapp.inspection.InspectionAnimalRow
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.pigs.DataSource
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.pigs.PigProfilePage
import com.sentri.nativeapp.pigs.cacheFirstRead
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay

internal data class FarrowingScanResult(val code: String, val pig: PigProfile? = null, val cached: Boolean = false,
    val message: Int? = null, val simulated: Boolean = false)

private data class FarrowingFindHit(val id: String, val unitId: String?, val tag: String, val pen: String?,
    val sow: FarrowingRoomRow? = null, val profile: PigProfile? = null, val cached: Boolean = false)

private fun PigProfile.findCode() = listOfNotNull(earTag, earNotch, extendedEarTag).firstOrNull(String::isNotBlank)

internal fun farrowingScanResult(code: String, result: CachedResult<List<PigProfile>>?): FarrowingScanResult =
    when {
        result == null -> FarrowingScanResult(code, message = R.string.fr_scan_unverified)
        result.value.size > 1 -> FarrowingScanResult(code, message = R.string.fr_scan_ambiguous)
        result.value.isEmpty() -> FarrowingScanResult(code, message =
            if (result.source == DataSource.NETWORK) R.string.fr_scan_unknown else R.string.fr_scan_unverified)
        else -> FarrowingScanResult(code, result.value.single(), cached = result.source == DataSource.CACHE)
    }

/** Searches the task and the farm directory without switching the room's selected unit. */
@Composable internal fun FarrowingFindPage(rows: List<FarrowingRoomRow>, units: List<Pair<String, String>>,
    currentUnit: String?, scanning: Boolean, suspended: Boolean, onBack: () -> Unit, onScan: () -> Unit,
    onChoose: (String) -> Unit, lookupScan: suspend (String) -> CachedResult<List<PigProfile>>?,
    searchFarm: (suspend (String, Int, Boolean) -> CachedResult<PigProfilePage>)? = null,
    onFoundRecord: ((FarrowingScanResult) -> Unit)? = null,
    simulateScanner: Boolean = com.sentri.nativeapp.BuildConfig.DEBUG, previewChoice: (() -> Int)? = null) {
    val c = SentriTheme.colors
    val context = LocalContext.current
    val readView = LocalView.current
    val keyboard = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
    val focusManager = androidx.compose.ui.platform.LocalFocusManager.current
    var query by remember { mutableStateOf("") }
    var paused by remember { mutableStateOf(false) }
    var simulatedDisconnected by remember { mutableStateOf(false) }
    var simulationUsed by remember { mutableStateOf(false) }
    var devices by remember { mutableStateOf<List<ScannerKeyboard>>(emptyList()) }
    var chosenDevice by remember { mutableStateOf<Int?>(null) }
    var scanner by remember { mutableStateOf<AndroidScannerInput?>(null) }
    var scanSequence by remember { mutableLongStateOf(0L) }
    var scanRequest by remember { mutableStateOf<Pair<Long, String>?>(null) }
    var notice by remember { mutableStateOf<FarrowingScanResult?>(null) }
    var record by remember { mutableStateOf<FarrowingScanResult?>(null) }
    var retainedRecord by remember { mutableStateOf<FarrowingScanResult?>(null) }
    val scanBlocked = paused || suspended || record != null || simulatedDisconnected
    val latestBlocked by rememberUpdatedState(scanBlocked)
    val latestLookup by rememberUpdatedState(lookupScan)
    val latestChoose by rememberUpdatedState(onChoose)
    val latestRows by rememberUpdatedState(rows)
    val latestFoundRecord by rememberUpdatedState(onFoundRecord)
    // One preview per opening, cancelled on leave/real read. Real hardware always takes precedence.
    LaunchedEffect(scanning, suspended, devices.isEmpty(), paused) {
        if (!scanning || suspended || paused || simulationUsed || devices.isNotEmpty() || !simulateScanner || !com.sentri.nativeapp.BuildConfig.DEBUG) return@LaunchedEffect
        delay(2000)
        if (latestBlocked || scanRequest != null) return@LaunchedEffect
        simulationUsed = true
        val candidates = latestRows
        val choices = if (candidates.isEmpty()) listOf(1, 2, 3, 4, 5) else listOf(0, 1, 2, 3, 4, 5)
        when (val choice = previewChoice?.invoke()?.takeIf { it in choices } ?: choices.random()) {
            0 -> latestChoose(candidates.random().pig.id)
            1 -> notice = FarrowingScanResult("DEMO-000999", message = R.string.fr_scan_unknown)
            2 -> notice = FarrowingScanResult("DEMO-000418", message = R.string.fr_scan_ambiguous)
            3 -> simulatedDisconnected = true
            else -> {
                val profile = farrowingScanPreviewPig(dead = choice == 5)
                val result = FarrowingScanResult(requireNotNull(profile.earTag), profile, simulated = true)
                if (latestFoundRecord != null) latestFoundRecord?.invoke(result)
                else { retainedRecord = result; record = result }
            }
        }
    }
    val focus = remember { FocusRequester() }
    val searchFocus = remember { FocusRequester() }
    var normalized by remember { mutableStateOf("") }
    LaunchedEffect(query) {
        if (query.isNotBlank()) delay(180)
        normalized = query.trim()
    }
    var pages by remember(normalized) { mutableStateOf(emptyMap<Int, CachedResult<PigProfilePage>>()) }
    var offset by remember(normalized) { mutableIntStateOf(0) }
    var attempt by remember(normalized) { mutableIntStateOf(0) }
    var searchFailed by remember(normalized) { mutableStateOf(false) }
    var searching by remember(normalized) { mutableStateOf(searchFarm != null && normalized.isNotBlank()) }
    val latestSearch by rememberUpdatedState(searchFarm)
    LaunchedEffect(scanning, suspended, record != null) {
        if (!scanning && !suspended && record == null) { withFrameNanos { }; searchFocus.requestFocus() }
    }
    LaunchedEffect(normalized, offset, attempt, searchFarm != null) {
        val lookup = latestSearch ?: return@LaunchedEffect
        if (normalized.isBlank()) return@LaunchedEffect
        searching = true
        searchFailed = false
        try {
            cacheFirstRead({ cached -> lookup(normalized, offset, cached) }) { page ->
                if (page.value.request.offset == offset && page.value.request.filter.search == normalized) {
                    pages = pages + (offset to page)
                }
            }
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { searchFailed = true }
        finally { searching = false }
    }
    DisposableEffect(scanning, context, readView) {
        val input = if (scanning) AndroidScannerInput(context, { devices = it }, { tag ->
            if (!latestBlocked) {
                readView.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                scanRequest = ++scanSequence to tag
            }
        }, { chosenDevice = null }, continuous = true) else null
        scanner = input
        onDispose { input?.close() }
    }
    LaunchedEffect(scanner, devices, chosenDevice, scanBlocked) {
        scanner?.let { input ->
            val device = chosenDevice?.takeIf { id -> devices.any { it.id == id } } ?: devices.singleOrNull()?.id
            if (scanBlocked || device == null) input.cancel()
            else { input.start(device); focus.requestFocus() }
        }
    }
    LaunchedEffect(scanRequest, scanning, scanBlocked) {
        val request = scanRequest ?: return@LaunchedEffect
        if (!scanning || scanBlocked) { scanRequest = null; return@LaunchedEffect }
        val tag = request.second
        notice = null
        val matches = latestRows.filter { it.pig.earTag == tag || it.pig.earNotch == tag }
        if (matches.size == 1) {
            scanRequest = null
            latestChoose(matches.single().pig.id)
            return@LaunchedEffect
        }
        val result = if (matches.size > 1) FarrowingScanResult(tag, message = R.string.fr_scan_ambiguous)
        else {
            val lookup = try { latestLookup(tag) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { null }
            farrowingScanResult(tag, lookup)
        }
        if (scanRequest != request || latestBlocked) return@LaunchedEffect
        scanRequest = null
        val taskPig = result.pig?.let { profile ->
            latestRows.singleOrNull { it.pig.id == profile.id &&
                (profile.lifecycle == "ACTIVE" && !it.sowDied || profile.lifecycle == "DEAD" && it.sowDied || it.status == FarrowingRoomStatus.LEFT) }
        }
        when {
            taskPig != null -> latestChoose(taskPig.pig.id)
            result.pig != null -> {
                if (latestFoundRecord != null) latestFoundRecord?.invoke(result)
                else { retainedRecord = result; record = result }
            }
            else -> notice = result
        }
    }
    val visible = remember(rows, normalized, pages, scanning) {
        if (scanning || normalized.isBlank()) emptyList() else {
            val taskSows = rows.associateBy { it.pig.id }
            val taskMatches = taskSows.values.filter { row ->
                listOfNotNull(row.pig.earTag, row.pig.earNotch, row.pig.location.penLocation).any { it.contains(normalized, true) }
            }.map { row -> FarrowingFindHit(row.pig.id, row.pig.location.unitId, row.pig.earTag ?: row.pig.earNotch.orEmpty(),
                row.pig.location.penLocation, sow = row) }
            val directoryMatches = pages.values.flatMap { result -> result.value.pigs.map { pig ->
                val row = taskSows[pig.id]
                FarrowingFindHit(pig.id, row?.pig?.location?.unitId ?: pig.location?.unitId, pig.findCode().orEmpty(),
                    row?.pig?.location?.penLocation ?: pig.location?.penLocation, sow = row, profile = pig,
                    cached = result.source == DataSource.CACHE)
            } }
            (taskMatches + directoryMatches).distinctBy { it.id }.sortedWith(
                compareBy<FarrowingFindHit> {
                    when {
                        it.tag.startsWith(normalized, true) -> 0
                        it.tag.contains(normalized, true) -> 1
                        else -> 2
                    }
                }.thenBy(String.CASE_INSENSITIVE_ORDER) { it.tag },
            )
        }
    }
    val groups = visible.groupBy { it.unitId }.entries.sortedBy { entry ->
        if (entry.key == currentUnit) -1 else units.indexOfFirst { it.first == entry.key }.takeIf { it >= 0 } ?: Int.MAX_VALUE
    }
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().focusRequester(focus)
        .onPreviewKeyEvent { scanner?.dispatch(it.nativeKeyEvent) == true }.focusable().testTag("farrowing-find")) {
        if (scanning) Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriIconButton("back", stringResource(R.string.fr_back), onBack)
            Text(stringResource(R.string.fr_scan_tags), fontFamily = SentriType.sans, fontSize = 20.sp)
        }
        if (!scanning) {
            Row(Modifier.padding(horizontal = 14.dp, vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically) {
                SentriLookupField(query, { query = it }, stringResource(R.string.fr_search_hint),
                    stringResource(R.string.fr_search_clear), stringResource(R.string.fr_scan),
                    { keyboard?.hide(); onScan() },
                    Modifier.weight(1f).focusRequester(searchFocus).testTag("farrowing-search"),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Ascii))
                TextButtonCompat(stringResource(R.string.cancel)) { keyboard?.hide(); onBack() }
            }

        }
        if (!scanning) {
            HorizontalDivider(color = c.line)
            SentriScrollColumn(Modifier.weight(1f), contentPadding = PaddingValues(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (normalized.isBlank()) item { Text(stringResource(R.string.fr_search_start), color = c.muted) }
                else if (visible.isEmpty() && !searching && !searchFailed && pages.values.none { it.source == DataSource.CACHE })
                    item { Text(stringResource(R.string.fr_search_none, normalized), color = c.muted) }
                groups.forEach { (unitId, members) -> item("unit:$unitId") {
                    Text(units.firstOrNull { it.first == unitId }?.second ?: stringResource(R.string.fr_no_unit),
                        Modifier.padding(bottom = 8.dp), fontFamily = SentriType.sans, fontSize = 14.sp)
                    SentriPanel { Column { members.forEachIndexed { index, hit ->
                        if (index > 0) HorizontalDivider(color = c.line)
                        val pen = hit.pen?.let { stringResource(R.string.inspection_pen_code, farrowingPenLabel(it)) }
                        val open = {
                            keyboard?.hide()
                            focusManager.clearFocus()
                            if (hit.sow != null) onChoose(hit.id)
                            else {
                                val result = FarrowingScanResult(hit.tag, hit.profile, hit.cached)
                                if (onFoundRecord != null) onFoundRecord(result)
                                else { retainedRecord = result; record = result }
                            }
                        }
                        if (hit.sow != null) FarrowingAnimalRow(hit.sow, pen, highlightQuery = normalized, onOpen = open)
                        else hit.profile?.let { pig ->
                            InspectionAnimalRow(pig, false, null, open, contextOverride = pen.orEmpty(), highlightQuery = normalized,
                                codeOverride = hit.tag.takeIf(String::isNotBlank))
                        }
                    } } }
                } }
                if (normalized.isNotBlank()) {
                    if (searching && visible.isEmpty()) item { Text(stringResource(R.string.inspection_search_loading), color = c.muted) }
                    if (!searching && searchFailed) item {
                        SentriButton(stringResource(R.string.fr_retry), { attempt++ }, primary = false)
                    }
                    val page = pages[offset]?.value
                    if (!searchFailed && page != null && page.pigs.isNotEmpty() &&
                        page.total?.let { offset + page.pigs.size < it } == true) item {
                        SentriButton(stringResource(R.string.fr_search_more), { offset += page.pigs.size },
                            Modifier.fillMaxWidth(), primary = false, enabled = !searching)
                    }
                }
            }
        } else {
            if (devices.size > 1) SentriPanel(Modifier.fillMaxWidth().padding(horizontal = 18.dp)) {
                Column { devices.forEach { device ->
                    SentriRow(device.name, null, "scan", { chosenDevice = device.id }, selected = chosenDevice == device.id)
                } }
            }
            Box(Modifier.fillMaxWidth().weight(1f).padding(vertical = 16.dp), contentAlignment = Alignment.Center) {
                val title = when {
                    simulatedDisconnected || devices.isEmpty() && !(simulateScanner && com.sentri.nativeapp.BuildConfig.DEBUG) -> R.string.fr_reader_disconnected
                    paused -> R.string.fr_scan_stopped
                    else -> R.string.fr_reader_hold
                }
                val detail = when {
                    simulatedDisconnected || devices.isEmpty() && !(simulateScanner && com.sentri.nativeapp.BuildConfig.DEBUG) -> R.string.fr_reader_connect
                    paused -> R.string.fr_scan_resume_hint
                    else -> R.string.fr_scan_opens_sow
                }
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    SentriIcon("scan", null, Modifier.size(38.dp), tint = c.muted)
                    Text(stringResource(title), fontFamily = SentriType.sans, fontSize = 17.sp, color = c.ink,
                        maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                    Text(stringResource(detail), fontFamily = SentriType.sans, fontSize = 14.sp, color = c.muted,
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                }
            }
            notice?.let { result ->
                SentriToast(stringResource(requireNotNull(result.message)), result.code,
                    Modifier.padding(top = 8.dp).testTag("farrowing-scan-notice"),
                    onDismiss = { notice = null }, dismissLabel = stringResource(R.string.home_close))
            }
            if (!simulatedDisconnected && (devices.isNotEmpty() || simulateScanner && com.sentri.nativeapp.BuildConfig.DEBUG))
                SentriButton(stringResource(if (paused) R.string.fr_resume else R.string.fr_stop),
                { paused = !paused }, Modifier.fillMaxWidth().padding(18.dp), primary = false)
        }
    }
    SentriPageRoute(record != null, { record = null }, windowed = true) {
        retainedRecord?.let { FarrowingScannedRecord(it) { record = null } }
    }
}

@Composable internal fun FarrowingScannedRecord(result: FarrowingScanResult,
    activeMessage: Int = R.string.fr_scan_outside_task, onBack: () -> Unit) {
    val pig = result.pig
    val zh = androidx.compose.ui.platform.LocalConfiguration.current.locales[0].language == "zh"
    val location = pig?.location
    val unit = location?.unit?.let { if (zh) it.nameCn else it.nameEn }
    val place = listOfNotNull(unit, location?.penLocation?.let(::farrowingPenLabel)).joinToString(" · ").ifBlank { null }
    val message = result.message ?: when (pig?.lifecycle) {
        "ACTIVE" -> activeMessage
        "DEAD" -> R.string.fr_scan_died
        "SOLD" -> R.string.fr_scan_sold
        "REMOVED" -> R.string.fr_scan_removed
        "MISSING" -> R.string.fr_scan_missing
        else -> R.string.fr_scan_unverified
    }
    SentriDetailPage(pig?.findCode() ?: result.code, stringResource(R.string.fr_back), onBack) {
        SentriPanel {
            SentriRow(stringResource(message), place, "tag", null)
        }
        if (result.simulated) Text(stringResource(R.string.fr_scan_preview_record), color = SentriTheme.colors.amber, fontSize = 13.sp)
        if (result.cached) Text(stringResource(R.string.fr_scan_cached), fontSize = 13.sp, color = SentriTheme.colors.muted)
        if (pig != null) com.sentri.nativeapp.inspection.InspectionPigRecord(pig, emptyList(), {},
            onLogOpen = null)
    }
}

@Composable private fun TextButtonCompat(label: String, onClick: () -> Unit) {
    androidx.compose.material3.TextButton(onClick) { Text(label, color = SentriTheme.colors.ink) }
}

/** Read-only preview identity. It never enters the directory, queue, or an action selector. */
internal fun farrowingScanPreviewPig(dead: Boolean) = PigProfile(
    id = "scan-preview", farmId = "scan-preview", earTag = "DEMO-000434", earNotch = null, extendedEarTag = null,
    role = "PRODUCTION_SOW", sex = "FEMALE", lifecycle = if (dead) "DEAD" else "ACTIVE", origin = "BORN",
    locationCode = null, birthday = null, entryDate = null, remark = null, weight = null, parity = null,
    breedType = null, breederCode = null, teatCount = null, firstEstrusAt = null, lastEstrusAt = null,
    lastFarrowingAt = null, lastLactationAt = null, lastMatingAt = null, productionStatus = null,
    currentBatchId = null, breederProductionStatus = null, batch = null, semen = null, location = null,
    health = null, deathImages = null)
