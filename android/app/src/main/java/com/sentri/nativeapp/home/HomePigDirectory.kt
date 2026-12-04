package com.sentri.nativeapp.home

import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.TextButton
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.LocalFocusManager
import com.sentri.nativeapp.farrowing.farrowingPenOrder
import com.sentri.nativeapp.farrowing.farrowingPenLabel
import com.sentri.nativeapp.inspection.healthDay
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.inspection.InspectionWalkViewModel
import com.sentri.nativeapp.inspection.healthCareLabel
import com.sentri.nativeapp.inspection.label
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay

/** The directory keeps its own query and filters underneath the pig record. */
@Composable internal fun HomePigDirectory(kind: String, lease: ScopeLease, units: List<FarmUnit>,
    reader: InspectionWalkViewModel, marks: List<SectionCareMark>?, marksFailed: Boolean, retryMarks: () -> Unit, onBack: () -> Unit, onOpen: (FarmUnit, PigProfile, String?) -> Unit) {
    var query by rememberSaveable(kind) { mutableStateOf("") }
    var scan by rememberSaveable(kind) { mutableStateOf(false) }
    var selectedUnit by rememberSaveable(kind) { mutableStateOf<String?>(null) }
    var selectedCare by rememberSaveable(kind) { mutableStateOf<String?>(null) }
    var selectedCondition by rememberSaveable(kind) { mutableStateOf<String?>(null) }
    var filters by remember { mutableStateOf(false) }
    var retry by remember { mutableIntStateOf(0) }
    var offset by rememberSaveable(query) { mutableIntStateOf(0) }
    var hasNext by remember(query, offset) { mutableStateOf(false) }
    var pigs by remember(lease, kind) { mutableStateOf(emptyList<PigProfile>()) }
    var loading by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val finding = kind != "scan"
    val search = if (finding) "" else query.trim()
    val marked = remember(marks, kind) { marks?.filter { (it.care == "MONITOR") == (kind == "monitor") } }
    val markedIds = remember(marked) { marked.orEmpty().map { it.id }.toSet() }
    LaunchedEffect(lease, kind, units, marked, search, offset, retry) {
        pigs = emptyList(); failed = false; hasNext = false
        if (!finding && search.isBlank()) { loading = false; return@LaunchedEffect }
        loading = true
        if (!finding) delay(180)
        if (finding) {
            if (marked == null) return@LaunchedEffect
            val chunks = marked.map { it.pigId }.distinct().chunked(100)
            val byChunk = mutableMapOf<Int, List<PigProfile>>()
            for (cached in listOf(true, false)) for ((index, ids) in chunks.withIndex()) {
                try {
                    byChunk[index] = reader.markedProfiles(lease, ids, cached)
                    pigs = byChunk.values.flatten()
                } catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { if (!cached) failed = true }
            }
        } else for (cached in listOf(true, false)) {
            try {
                val page = reader.directorySearch(lease, search, offset, cached)
                pigs = page.pigs
                hasNext = offset + pigs.size < (page.total ?: 0)
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { if (!cached) failed = true }
        }
        loading = false
    }
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    fun matches(item: PigCondition) = item.id in markedIds && item.status == ConditionStatus.ACTIVE && when(kind) {
        "monitor" -> item.care == ConditionCare.MONITOR
        else -> item.care in setOf(ConditionCare.TREAT_IN_PLACE, ConditionCare.MOVE_TO_HOSPITAL_PEN)
    }
    val eligible = remember(pigs, markedIds, kind) {
        pigs.associate { pig -> pig.id to pig.conditions.orEmpty().filter(::matches) }
    }
    val options = remember(eligible) { eligible.values.flatten().distinctBy { it.catalogueId }.sortedBy { it.label(chinese) } }
    val filterCount = listOf(selectedUnit, selectedCare, selectedCondition).count { it != null }
    val focus = LocalFocusManager.current
    fun filtered(pig: PigProfile, care: String?, condition: String?) = eligible[pig.id].orEmpty().filter {
        (care == null || it.care.name == care) && (condition == null || it.catalogueId == condition)
    }
    fun matchesQuery(pig: PigProfile) = listOfNotNull(pig.earTag, pig.earNotch, pig.extendedEarTag, pig.location?.penLocation)
        .any { it.contains(query.trim(), ignoreCase = true) } || query.isBlank()
    val rows = remember(pigs, eligible, selectedUnit, selectedCare, selectedCondition, query, finding) {
        pigs.filter { pig ->
            (selectedUnit == null || pig.location?.unitId == selectedUnit) &&
                (!finding || filtered(pig, selectedCare, selectedCondition).isNotEmpty() &&
                    matchesQuery(pig))
        }.sortedWith(compareBy<PigProfile, String>(farrowingPenOrder) { it.location?.penLocation.orEmpty() }
            .thenBy { it.earTag ?: it.earNotch }).groupBy { it.location?.unitId }
    }
    SentriDetailPage(stringResource(when(kind) { "monitor" -> R.string.wb_monitoring; "treat" -> R.string.wb_to_treat; else -> R.string.wb_find_pig }),
        stringResource(R.string.home_back), onBack) {
        SentriLookupToolbar(filterCount = filterCount, filterLabel = stringResource(R.string.inspection_filter_open),
            onFilter = if (finding) ({ focus.clearFocus(); scan = false; filters = true }) else null) { field ->
            if (scan) com.sentri.nativeapp.farrowing.FarrowingRosterScanner({ scan = false }, R.string.fr_piglet_scan_no_match,
                field, scanPrompt = R.string.fr_scan) { code -> query = code; scan = false; true }
            else SentriLookupField(query, { query = it }, stringResource(R.string.directory_search_hint), stringResource(R.string.fr_search_clear),
                stringResource(R.string.fr_scan), { focus.clearFocus(); scan = true }, field)
        }
        for (unit in units) {
            val animals = rows[unit.id].orEmpty()
            if (animals.isEmpty()) continue
            SentriSectionHeading(unitName(unit))
            SentriPanel { Column { animals.forEachIndexed { index, pig ->
                if (index > 0) HorizontalDivider(Modifier.padding(horizontal = 14.dp), color = SentriTheme.colors.rule)
                val entries = filtered(pig, selectedCare, selectedCondition)
                val first = entries.firstOrNull()
                val care = when (first?.care) {
                    ConditionCare.TREAT_IN_PLACE -> stringResource(R.string.wb_in_place)
                    ConditionCare.MOVE_TO_HOSPITAL_PEN -> stringResource(R.string.wb_hospital)
                    else -> null
                }
                val wait = first?.let { healthDay(it.startedAt)?.minus(1) }?.takeIf { it > 0 }
                val context = listOfNotNull(pig.location?.penLocation?.let { stringResource(R.string.wb_pen) + " " + farrowingPenLabel(it) },
                    care, wait?.let { stringResource(R.string.directory_wait_days, it) }).joinToString(" · ")
                val labels = entries.map { it.label(chinese) }
                SentriAnimalRow(pig.earTag?.takeIf(String::isNotBlank) ?: pig.earNotch?.takeIf(String::isNotBlank)
                    ?: stringResource(R.string.inspection_no_tag), context, labels, labels.joinToString(", "),
                    onOpen = { onOpen(unit, pig, first?.id) }, highlightQuery = query, contextWidth = null) { modifier ->
                    Row(modifier, verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp, Alignment.End)) {
                        labels.firstOrNull()?.let { label ->
                            Text(label, Modifier.weight(1f, fill = false), maxLines = 1, overflow = TextOverflow.Ellipsis,
                                fontFamily = SentriType.sans, fontSize = 13.sp, color = SentriTheme.colors.muted)
                        }
                        if (labels.size > 1) Text("+${labels.size - 1}", fontFamily = SentriType.mono,
                            fontSize = 12.sp, color = SentriTheme.colors.muted)
                    }
                }
            } } }
        }
        if (rows.isEmpty()) {
            if (loading && !(finding && marksFailed)) SentriInlineLoading(stringResource(R.string.wb_loading))
            else if (!failed && !marksFailed && (finding || search.isNotBlank())) {
                Text(stringResource(if (query.isBlank() && filterCount == 0 && finding) R.string.wb_nothing_marked else R.string.directory_no_pigs))
                if (filterCount > 0) SentriButton(stringResource(R.string.directory_show_all), {
                    selectedUnit = null; selectedCondition = null; selectedCare = null; query = ""
                }, primary = false)
            }
        }
        if (failed || finding && marksFailed) SentriButton(stringResource(R.string.fr_retry), { if (finding) retryMarks(); retry++ }, primary = false)
        if (!finding && offset > 0) SentriButton(stringResource(R.string.home_back), { offset = (offset - 30).coerceAtLeast(0) }, primary = false)
        if (!finding && hasNext) SentriButton(stringResource(R.string.inspection_next), { offset += 30 }, primary = false)
    }
    if (filters) {
        var unit by rememberSaveable { mutableStateOf(selectedUnit) }
        var care by rememberSaveable { mutableStateOf(selectedCare) }
        var condition by rememberSaveable { mutableStateOf(selectedCondition) }
        var picking by rememberSaveable { mutableStateOf(false) }
        val availableUnits = units.filter { u -> pigs.any { it.location?.unitId == u.id && eligible[it.id].orEmpty().isNotEmpty() } }
        val count = pigs.count { matchesQuery(it) && (unit == null || unit == it.location?.unitId) && filtered(it, care, condition).isNotEmpty() }
        val any = stringResource(R.string.inspection_filter_any)
        SentriSheet(stringResource(R.string.inspection_filter_open), stringResource(R.string.home_back),
            stringResource(R.string.home_close), { filters = false }, centeredTitle = true, compactHeader = true,
            headerAction = if (unit != null || care != null || condition != null) ({
                TextButton(onClick = { unit = null; care = null; condition = null }) { Text(stringResource(R.string.inspection_filter_reset)) }
            }) else null, footerContent = { back -> Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SentriButton(stringResource(R.string.home_back), back, Modifier.weight(1f), primary = false, leadingIcon = "back")
                SentriButton(stringResource(if (count == 1) R.string.inspection_filter_show_one else R.string.inspection_filter_show_count, count), {
                    selectedUnit = unit; selectedCare = care; selectedCondition = condition; filters = false
                }, Modifier.weight(1f))
            } }) {
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                if (availableUnits.size > 1) {
                    SentriSectionHeading(stringResource(R.string.directory_filter_unit))
                    SentriFilterChips(listOf(SentriFilterChip("", any)) + availableUnits.map { SentriFilterChip(it.id, unitName(it)) },
                        unit.orEmpty(), { unit = it.ifBlank { null } })
                }
                if (kind == "treat") {
                    SentriSectionHeading(stringResource(R.string.inspection_filter_care))
                    SentriSegment(listOf(SentriSegmentOption("", any),
                        SentriSegmentOption(ConditionCare.MOVE_TO_HOSPITAL_PEN.name, stringResource(R.string.wb_hospital)),
                        SentriSegmentOption(ConditionCare.TREAT_IN_PLACE.name, stringResource(R.string.wb_in_place))),
                        care.orEmpty(), stringResource(R.string.inspection_filter_care), { care = it.ifBlank { null } })
                }
                SentriPickerField(stringResource(R.string.inspection_filter_condition),
                    options.firstOrNull { it.catalogueId == condition }?.label(chinese) ?: stringResource(R.string.inspection_filter_any_condition),
                    { picking = true })
            }
        }
        if (picking) SentriSheet(stringResource(R.string.inspection_filter_condition), stringResource(R.string.home_back),
            stringResource(R.string.home_close), { picking = false }, centeredTitle = true, compactHeader = true) {
            SentriPanel { Column {
                SentriRow(stringResource(R.string.inspection_filter_any_condition), null, null,
                    { condition = null; picking = false }, selected = condition == null)
                options.forEach { item ->
                    val n = pigs.count { matchesQuery(it) && (unit == null || unit == it.location?.unitId) && filtered(it, care, item.catalogueId).isNotEmpty() }
                    SentriRow(item.label(chinese), null, null, { condition = item.catalogueId; picking = false },
                        selected = condition == item.catalogueId, trailing = n.toString())
                }
            } }
        }
    }
}
