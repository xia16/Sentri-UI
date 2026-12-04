package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.Alignment
import androidx.compose.ui.platform.testTag
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.FarmUnit

@Composable internal fun FarrowingFosterPicker(source: FarrowingRoomRow, rows: List<FarrowingRoomRow>,
    units: List<FarmUnit>, receiving: Boolean, onBack: () -> Unit, timezone: String? = null,
    directionEnabled: Boolean = false, active: Boolean = true, onDirection: (Boolean) -> Unit = {},
    onPick: (FarrowingRoomRow) -> Unit) {
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val c = SentriTheme.colors
    var search by rememberSaveable(source.pig.id) { mutableStateOf("") }
    var filter by rememberSaveable(source.pig.id, stateSaver = FarrowingFosterFilterSaver) {
        mutableStateOf(FarrowingFosterFilter(source.pig.location.unitId))
    }
    var filterOpen by remember { mutableStateOf(false) }
    var scanning by remember { mutableStateOf(false) }
    val now = remember(source.pig.id) { System.currentTimeMillis() }
    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    val otherSows = remember(rows, source, receiving, timezone, now) {
        farrowingFosterCandidates(source, rows, receiving, now, timezone)
    }
    fun name(unit: FarmUnit) = if (chinese) unit.nameCn else unit.nameEn
    val visible = remember(otherSows, search, filter, units) {
        otherSows.filter { filter.matchesSearch(it, search) }.groupBy { it.row.pig.location.unitId }
            .entries.sortedWith(compareBy({ it.key != source.pig.location.unitId },
                { entry -> units.indexOfFirst { it.id == entry.key }.takeIf { it >= 0 } ?: Int.MAX_VALUE }, { it.key }))
    }
    androidx.activity.compose.BackHandler(enabled = active, onBack = onBack)
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().imePadding()
        .testTag("farrowing-foster-picker")) {
        Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriIconButton("back", stringResource(R.string.fr_back), onBack)
            Column {
                Text(stringResource(if (directionEnabled) R.string.fr_foster_piglets else
                    if (receiving) R.string.fr_receive_piglets else R.string.fr_send_piglets), fontSize = 20.sp)
                Text(stringResource(if (receiving) R.string.fr_foster_to else R.string.fr_foster_from, farrowingCode(source)),
                    fontSize = 12.sp, color = c.muted)
            }
        }
        if (directionEnabled) SentriSegment(listOf(
            SentriSegmentOption("send", stringResource(R.string.fr_send_piglets)),
            SentriSegmentOption("receive", stringResource(R.string.fr_receive_piglets))),
            if (receiving) "receive" else "send", stringResource(R.string.fr_foster_piglets), {
                scanning = false
                onDirection(it == "receive")
            }, Modifier.padding(horizontal = 18.dp).testTag("farrowing-foster-direction"))
        SentriLookupToolbar(Modifier.padding(horizontal = 18.dp, vertical = 12.dp), filterCount = filter.count,
            filterLabel = stringResource(R.string.fr_filter),
            onFilter = { focus.clearFocus(); keyboard?.hide(); filterOpen = true }) { fieldModifier ->
            if (scanning && !filterOpen && active) FarrowingRosterScanner({ scanning = false },
                R.string.fr_foster_scan_no_match, fieldModifier, batch = true) { code ->
                otherSows.singleOrNull { it.row.pig.earTag == code || it.row.pig.earNotch == code }?.let { match ->
                    scanning = false
                    onPick(match.row)
                    true
                } ?: false
            } else FarrowingLookupField(search, { search = it }, stringResource(R.string.fr_search_hint),
                fieldModifier.testTag("farrowing-foster-search")) {
                focus.clearFocus()
                keyboard?.hide()
                scanning = true
            }
        }
        SentriScrollColumn(Modifier.weight(1f), contentPadding = PaddingValues(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (visible.isEmpty()) item { Text(stringResource(R.string.fr_no_foster_candidate), fontSize = 13.sp, color = c.muted) }
            visible.forEach { (id, sows) -> item("foster-unit:$id") {
                SentriSectionHeading(units.firstOrNull { it.id == id }?.let(::name) ?: stringResource(R.string.fr_no_unit))
                Spacer(Modifier.height(8.dp))
                SentriPanel { Column {
                    sows.sortedWith(compareBy<FarrowingFosterCandidate, String>(farrowingPenOrder) { it.row.pig.location.penLocation.orEmpty() }
                        .thenBy { it.row.pig.earTag ?: it.row.pig.earNotch }).forEachIndexed { index, candidate ->
                        if (index > 0) HorizontalDivider(Modifier.padding(horizontal = 14.dp), color = c.rule)
                        val row = candidate.row
                        FarrowingAnimalRow(row, row.pig.location.penLocation?.let(::farrowingPenLabel),
                            highlightQuery = search.trim(), modifier = Modifier.testTag("farrowing-foster-sow-${row.pig.id}")) { onPick(row) }
                    }
                } }
            } }
            item { Text(stringResource(R.string.fr_foster_candidates_scope), fontSize = 12.sp, color = c.muted) }
        }
    }
    if (filterOpen) FarrowingFosterFilterSheet(filter, source.pig.location.unitId, otherSows, units,
        { filterOpen = false }, { filter = it; filterOpen = false })
}
