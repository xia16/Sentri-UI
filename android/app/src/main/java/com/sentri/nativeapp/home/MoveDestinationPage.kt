package com.sentri.nativeapp.home

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.FarmUnit
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun MoveDestinationPage(units: List<FarmUnit>, initialUnit: String?, origins: Set<String>,
    summary: String, read: suspend (String, Boolean) -> HomeUnitPenRoster?, onBack: () -> Unit,
    save: (suspend (String, HomeRegisteredPen) -> Unit)? = null, anonymousOrigins: Set<String> = emptySet(), incoming: Long = 1,
    reviewSources: Map<String, String> = emptyMap()) {
    var unitId by rememberSaveable { mutableStateOf(initialUnit ?: units.firstOrNull()?.id) }
    var penId by rememberSaveable { mutableStateOf<Int?>(null) }
    var previousUnit by rememberSaveable { mutableStateOf<String?>(null) }
    var previousPen by rememberSaveable { mutableStateOf<Int?>(null) }
    var review by rememberSaveable { mutableStateOf(false) }
    var chooseUnit by rememberSaveable { mutableStateOf(false) }
    var roomQuery by rememberSaveable { mutableStateOf("") }
    var roster by remember(unitId) { mutableStateOf<HomeUnitPenRoster?>(null) }
    var attempt by remember { mutableIntStateOf(0) }
    var loading by remember(unitId) { mutableStateOf(true) }
    var failed by remember(unitId) { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var saveFailed by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val readLatest by rememberUpdatedState(read)
    val unit = units.firstOrNull { it.id == unitId }
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    fun name(value: FarmUnit) = if (chinese) value.nameCn else value.nameEn
    LaunchedEffect(unit?.id, attempt) {
        loading = true
        failed = false
        if (unit != null) for (cached in listOf(true, false)) {
            try { readLatest(unit.id, cached)?.takeIf { it.unitId == unit.id }?.let { roster = it } }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { if (!cached) failed = true }
        }
        loading = false
    }
    val room = remember(roster, origins, incoming) { roster?.moveDestinationMap(origins, incoming) }
    val selected = roster?.registeredPens?.singleOrNull { it.id == penId && room?.pens?.any { tile -> tile.id == "registered:${it.id}" && tile.enabled } == true }
    val back = {
        if (!saving) {
            when {
                chooseUnit -> chooseUnit = false
                review -> { previousUnit = null; review = false }
                previousUnit != null -> {
                    unitId = previousUnit
                    penId = previousPen
                    previousUnit = null
                    review = true
                }
                else -> onBack()
            }
        }
    }
    BackHandler(onBack = back)
    fun location(value: FarmUnit) = listOfNotNull(
        if (chinese) value.zoneNameCn else value.zoneNameEn,
        if (chinese) value.sectionNameCn else value.sectionNameEn
    ).filter { it.isNotBlank() && it != name(value) }.distinct().joinToString(" · ")
    val colors = SentriTheme.colors
    Column(Modifier.fillMaxSize().background(colors.background).safeDrawingPadding().padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriIconButton("back", stringResource(R.string.home_back), back)
            Text(stringResource(when {
                chooseUnit -> R.string.choose_unit
                else -> R.string.move_destination
            }), fontFamily = SentriType.sans, fontSize = 20.sp, color = colors.ink)
        }
        when {
            chooseUnit -> {
                OutlinedTextField(roomQuery, { roomQuery = it }, Modifier.fillMaxWidth(), singleLine = true,
                    placeholder = { Text(stringResource(R.string.move_find_room)) },
                    leadingIcon = { SentriIcon("search", null, Modifier.size(18.dp)) })
                Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    val matching = units.filter { (name(it) + " " + location(it) + " " + it.locationCode).contains(roomQuery.trim(), true) }
                    for ((area, options) in matching.groupBy(::location)) {
                        if (area.isNotBlank()) SentriSectionHeading(area)
                        SentriPanel { Column { options.forEachIndexed { i, option ->
                            if (i > 0) HorizontalDivider(color = colors.line)
                            SentriRow(name(option), option.locationCode, "pen", {
                                if (unitId != option.id) penId = null
                                unitId = option.id
                                chooseUnit = false
                            }, selected = option.id == unitId)
                        } } }
                    }
                    if (matching.isEmpty()) Text(stringResource(R.string.fr_no_unit), color = colors.muted)
                }
            }
            else -> {
                SentriPanel { SentriRow(unit?.let(::name) ?: stringResource(R.string.choose_unit),
                    unit?.let(::location)?.takeIf(String::isNotBlank), "pen", { roomQuery = ""; chooseUnit = true }) }
                if (failed && roster != null) SentriButton(stringResource(R.string.fr_retry), { attempt++ }, primary = false)
                key(unitId) {
                    SentriPenMapSheet(stringResource(R.string.move_destination), room, null, back,
                        { tile -> penId = roster?.registeredPens?.singleOrNull { it.code == tile.destination }?.id },
                        loading = loading, failed = failed, onRetry = { attempt++ }, embedded = true,
                        selectedId = selected?.let { "registered:${it.id}" }, pageAction = { modifier ->
                            SentriButton(stringResource(R.string.move_review), {
                                saveFailed = false
                                previousUnit = null
                                review = true
                            }, modifier, enabled = selected != null)
                        }) { Text(it.code) }
                }
            }
        }
    }
    if (review) MoveReviewSheet(back, destination = listOfNotNull(unit?.let(::name), selected?.code).joinToString(" · "),
        onChange = { previousUnit = unitId; previousPen = penId; review = false }, saving = saving,
        canSave = save != null && selected != null && unit != null, onSave = {
            if (save != null && selected != null && unit != null && !saving) {
                saving = true
                scope.launch {
                    try { save(unit.id, selected) }
                    catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { saveFailed = true }
                    finally { saving = false }
                }
            }
        }, error = saveFailed, note = anonymousOrigins.takeIf { it.isNotEmpty() }?.let {
            stringResource(R.string.move_clear_source_conditions, it.joinToString(" · "))
        }) {
        if (reviewSources.isEmpty()) SentriRow(summary, origins.joinToString(" · "), "pig", null)
        else reviewSources.entries.forEachIndexed { index, (pen, subjects) ->
            if (index > 0) HorizontalDivider(color = colors.line)
            SentriRow(pen, subjects, "pig", null)
        }
    }
}

/** Both entry paths keep a single review above the destination they came from. */
@Composable internal fun MoveReviewSheet(onBack: () -> Unit, destination: String, onChange: () -> Unit,
    tag: String? = null, saving: Boolean = false, canSave: Boolean = false, onSave: () -> Unit = {},
    error: Boolean = false, note: String? = null, source: @Composable () -> Unit) {
    SentriSheet(stringResource(R.string.move_review), stringResource(R.string.home_back),
        stringResource(R.string.home_close), onBack, dismissEnabled = !saving, centeredTitle = true, compactHeader = true,
        headerContent = tag?.let { { SentriSheetSubject(it) } },
        footerContent = { leave -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back), leave, Modifier.weight(1f), primary = false, leadingIcon = "back", enabled = !saving)
            SentriButton(stringResource(R.string.inspection_scan_transfer_submit), onSave, Modifier.weight(1f), enabled = canSave && !saving)
        } }) {
        SentriPanel { Column {
            source()
            HorizontalDivider(color = SentriTheme.colors.line)
            SentriRow(destination, stringResource(R.string.move_target_pen), null, onChange.takeUnless { saving })
        } }
        if (note != null) Text(note, Modifier.padding(top = 12.dp), color = SentriTheme.colors.muted)
        if (error) Text(stringResource(R.string.fr_disposition_failed), color = SentriTheme.colors.red)
    }
}
