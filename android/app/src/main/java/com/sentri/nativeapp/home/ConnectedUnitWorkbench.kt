package com.sentri.nativeapp.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.FarmUnit

internal const val UNIT_TASK_GROUP_FROM = 5

/** One work heading. Small lists stay flat; busy units expose all categories and fold their contents. */
@Composable internal fun ConnectedUnitWorkbench(state: HomeLiveState, cards: List<HomeCardDisplay>, unit: FarmUnit,
    timezone: String?, now: Long, onOpen: (String) -> Unit,
    closedCount: Int, onClosed: () -> Unit, scopeKey: String, unitHub: @Composable () -> Unit) {
    var showTasks by remember(state.lease, scopeKey, unit.id) { mutableStateOf(false) }
    LaunchedEffect(state.lease, scopeKey, unit.id) {
        // Present the selected scope/hub first; create the full task body on the following frame.
        withFrameNanos { }
        withFrameNanos { }
        showTasks = true
    }
    val c = SentriTheme.colors
    val unitLabel = if (androidx.compose.ui.platform.LocalConfiguration.current.locales[0].language == "zh") unit.nameCn else unit.nameEn
    val work = remember(cards) { cards.distinctBy { it.key } }
    val groups = remember(work) { HOME_TASK_SECTIONS.map { category -> category to work.filter { it.category == category } }
        .filter { it.second.isNotEmpty() } }
    // Null means no tasks have arrived yet; an empty list means the user collapsed every group.
    var expanded by rememberSaveable(state.lease?.scope, scopeKey, unit.id) { mutableStateOf<List<String>?>(null) }
    val firstCategory = groups.firstOrNull()?.first
    val expandedCategories = expanded ?: listOfNotNull(firstCategory)
    LaunchedEffect(state.lease?.scope, scopeKey, unit.id, firstCategory) {
        if (expanded == null && firstCategory != null) expanded = listOf(firstCategory)
    }
    val scroll = rememberSentriScrollState(state.lease?.scope, scopeKey, unit.id)
    SentriScrollColumn(Modifier.fillMaxSize().testTag("home-unit-list"), state = scroll,
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 6.dp, bottom = 32.dp)) {
        item(key = "unit-hub") { unitHub() }
        item(key = "unit-work-heading") {
            Row(Modifier.fillMaxWidth().padding(top = 22.dp, bottom = 12.dp), verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                Text(stringResource(R.string.home_todays_work), fontFamily = SentriType.sans, fontSize = 16.sp,
                    fontWeight = FontWeight.SemiBold, color = c.ink)
                Text(if (work.isEmpty() && (state.cacheRestoring || state.productionLoading || state.therapyLoading || state.transferLoading || state.vaccinationLoading)) "—" else work.size.toString(), Modifier.weight(1f), fontFamily = SentriType.mono, fontSize = 12.sp, color = c.muted)
            }
        }
        if (!showTasks) {
            item { SentriInlineLoading(stringResource(R.string.ui_preparing_work)) }
            return@SentriScrollColumn
        }
        if (work.isEmpty()) item(key = "unit-work-empty") {
            SentriPanel(Modifier.fillMaxWidth()) {
                Text(stringResource(when {
                    state.productionLoading || state.vaccinationLoading || state.therapyLoading || state.transferLoading -> R.string.wb_loading
                    state.productionIssue != null || state.vaccinationIssue != null || state.therapyIssue != null || state.transferIssue != null -> R.string.wb_read_error
                    else -> R.string.wb_nothing_open
                }), Modifier.padding(18.dp), fontFamily = SentriType.sans, fontSize = 12.sp, color = c.muted)
            }
        }
        else if (work.size < UNIT_TASK_GROUP_FROM) items(work, key = { it.key }, contentType = { "task" }) { card ->
            Box(Modifier.padding(bottom = 12.dp)) { ConnectedFullTaskCard(card, timezone, now, scopeLabel = unitLabel) { onOpen(card.key) } }
        }
        else groups.forEachIndexed { index, (category, group) ->
            val open = category in expandedCategories
            item(key = "unit-group:$category", contentType = "category") {
                UnitTaskGroupHeader(category, group.size, open, first = index == 0, last = index == groups.lastIndex) {
                    expanded = if (open) expandedCategories - category else expandedCategories + category
                }
            }
            if (open) items(group, key = { it.key }, contentType = { "group-task" }) { card ->
                val last = card.key == group.last().key
                Box(Modifier.fillMaxWidth().drawBehind {
                    drawLine(c.line, Offset(13.dp.toPx(), 0f),
                        Offset(13.dp.toPx(), size.height - if (last && index == groups.lastIndex) 12.dp.toPx() else 0f), 1.5.dp.toPx())
                }.padding(start = 34.dp, top = 2.dp, bottom = 10.dp)) {
                    ConnectedFullTaskCard(card, timezone, now, scopeLabel = unitLabel) { onOpen(card.key) }
                }
            }
        }
        if (closedCount > 0) item(key = "unit-closed") {
            SentriRow(stringResource(R.string.wb_closed_count, closedCount), null, "check", onClosed)
        }
    }
}

/** Selected option C: transparent category heading, a node and continuous side rail, no nested group panel. */
@Composable private fun UnitTaskGroupHeader(category: String, count: Int, expanded: Boolean,
    first: Boolean, last: Boolean, onToggle: () -> Unit) {
    val c = SentriTheme.colors
    val state = stringResource(if (expanded) R.string.home_revision_expanded else R.string.home_unit_group_collapsed)
    Row(Modifier.fillMaxWidth().heightIn(min = 48.dp)
        .drawBehind {
            val x = 13.dp.toPx()
            if (!first) drawLine(c.line, Offset(x, 0f), Offset(x, size.height / 2), 1.5.dp.toPx())
            if (!last || expanded) drawLine(c.line, Offset(x, size.height / 2), Offset(x, size.height), 1.5.dp.toPx())
        }.clickable(onClick = onToggle).testTag("home-unit-group-$category").semantics { stateDescription = state }
        .padding(vertical = 9.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.size(width = 26.dp, height = 28.dp).background(c.well, RoundedCornerShape(8.dp))
            .border(1.dp, c.line, RoundedCornerShape(8.dp)), contentAlignment = Alignment.Center) {
            SentriIcon(if (category == "production") "production" else if (category == "other") "transfer" else "health",
                null, Modifier.size(15.dp), c.rowIconInk)
        }
        Text(homeCategoryName(category), Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 14.sp,
            fontWeight = FontWeight.Medium, color = c.ink)
        Text(if (count == 1) stringResource(R.string.home_unit_one_task) else stringResource(R.string.home_revision_task_count, count),
            fontFamily = SentriType.sans, fontSize = 11.sp, color = c.muted)
        SentriIcon("down", null, Modifier.padding(end = 1.dp).size(14.dp).rotate(if (expanded) 180f else 0f), c.muted)
    }
}
