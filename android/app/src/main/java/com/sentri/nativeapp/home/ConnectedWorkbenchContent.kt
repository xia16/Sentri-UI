package com.sentri.nativeapp.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import kotlinx.coroutines.launch
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.network.FarmTimezone
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.production.ProductionTaskKind
import com.sentri.nativeapp.therapy.TherapyRow
import java.text.SimpleDateFormat
import java.util.*
import kotlin.math.ceil

internal data class HomeCardDisplay(
    val key: String, val category: String, val title: String, val context: String,
    val count: Int?, val fact: String, val startAt: String?, val days: Int = 1,
    val done: Int? = null, val total: Int? = null, val ready: Boolean = false,
    val daily: Map<String, Pair<Int, Int>> = emptyMap(), val runKnown: Boolean = true,
    val statusText: String = "",
    val scheduleLabel: String = "", val scheduleCells: Map<String, String> = emptyMap(),
    val routeFrom: String? = null, val routeTo: String? = null, val fullContext: String? = null,
    val scopeLabel: String = "", val elapsedDay: Int? = null, val icon: String? = null,
    val resumeLabel: String? = null, val resumeSummary: String? = null,
)

internal fun homeMillis(at: String?): Long? = at?.let {
    runCatching { TimestampInstant.seconds(it).movePointRight(3).toLong() }.getOrNull()
}
internal fun homeDay(at: Long, timezone: String?): String = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT)
    .apply { timeZone = FarmTimezone.zone(timezone) ?: TimeZone.getDefault() }.format(Date(at))
internal fun homeDayDistance(from: Long, until: Long, timezone: String?): Int {
    val format = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply { timeZone = TimeZone.getTimeZone("UTC") }
    return ((format.parse(homeDay(until, timezone))!!.time - format.parse(homeDay(from, timezone))!!.time) / 86_400_000).toInt()
}

/** Same prefix/any-target rule as the legacy Home; unmatched targets do not hide matched ones. */
internal fun homeTherapies(rows: List<TherapyRow>, section: HomePlaceSection, unit: FarmUnit?): List<TherapyRow> {
    val code = unit?.locationCode ?: section.locationCode
    return rows.filter { row -> row.tasks.any { it.pig?.locationCode?.startsWith(code) == true } }
}

@Composable
internal fun connectedCardModels(production: List<HomeScopedTask>, vaccinations: List<HomeScopedVaccination>,
    therapies: List<TherapyRow>, transfers: List<HomeScopedTransfer>, section: HomePlaceSection,
    unit: FarmUnit?, timezone: String?, now: Long, routeUnits: List<FarmUnit> = section.units): List<HomeCardDisplay> {
    val resources = androidx.compose.ui.platform.LocalContext.current.resources
    val zh = androidx.compose.ui.platform.LocalConfiguration.current.locales[0].language == "zh"
    return remember(production, vaccinations, therapies, transfers, section, unit, timezone, now, zh, routeUnits) {
        buildHomeCardModels(production, vaccinations, therapies, transfers, section, unit, timezone, now, zh, routeUnits = routeUnits,
            text = { id, values -> resources.getString(id, *values) })
    }
}

/** Immutable display facts. Daily histories are built only for Schedule, off the UI thread. */
internal fun buildHomeCardModels(production: List<HomeScopedTask>, vaccinations: List<HomeScopedVaccination>,
    therapies: List<TherapyRow>, transfers: List<HomeScopedTransfer>, section: HomePlaceSection,
    unit: FarmUnit?, timezone: String?, now: Long, zh: Boolean, includeDaily: Boolean = false,
    checkCancelled: () -> Unit = {}, routeUnits: List<FarmUnit> = section.units, text: (Int, Array<out Any>) -> String): List<HomeCardDisplay> {
    fun label(id: Int, vararg args: Any) = text(id, args)
    val timestamps = mutableMapOf<String, Long?>()
    fun millis(value: String?): Long? = value?.let { timestamps.getOrPut(it) { homeMillis(it) } }
    val dayFormat = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply {
        timeZone = FarmTimezone.zone(timezone) ?: TimeZone.getDefault()
    }
    fun dateKey(value: Long) = dayFormat.format(Date(value))
    val dayParser = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply { timeZone = TimeZone.getTimeZone("UTC") }
    val today = requireNotNull(dayParser.parse(dateKey(now))).time
    val elapsedDays = mutableMapOf<String, Int>()
    fun elapsedDay(at: Long): Int {
        val day = dateKey(at)
        return elapsedDays.getOrPut(day) {
            ((today - requireNotNull(dayParser.parse(day)).time) / 86_400_000).toInt() + 1
        }
    }
    val unitIds = unit?.let { setOf(it.id) } ?: section.units.map { it.id }.toSet()
    val code = unit?.locationCode ?: section.locationCode
    val productionCards = production.map { scoped ->
        checkCancelled()
        val task = scoped.task
        val count = scoped.pigUnitIds.count { it.value in unitIds }.takeIf { scoped.pigUnitIds.isNotEmpty() }
        HomeCardDisplay("production:${task.id}", "production", label(taskKindResource(task.kind)),
            label(R.string.connected_batch, task.batch.serial), count,
            if (count == null) label(R.string.home_revision_scope_pending)
            else label(R.string.home_revision_pigs_in_task, count),
            task.plan?.startedAt ?: task.startedAt, task.plan?.durationDays?.coerceAtLeast(1) ?: 1,
            runKnown = task.plan?.startedAt != null && task.plan.durationDays != null,
            statusText = label(if (task.status == com.sentri.nativeapp.production.ProductionTaskStatus.RUNNING)
                R.string.connected_running else R.string.connected_scheduled), scheduleLabel = task.batch.serial, icon = when (task.kind) {
                ProductionTaskKind.MATING -> "service"
                ProductionTaskKind.RE_ESTRUS -> "return-heat"
                ProductionTaskKind.PIGLET_PROCESSING -> "pig"
                else -> "production"
            })
    }
    val vaccinationCards = vaccinations.map { scoped ->
        checkCancelled()
        val task = scoped.task
        val targets = task.targets.filter { it.pig?.locationCode?.startsWith(code) == true ||
            scoped.pigUnitIds[it.targetId] in unitIds }.ifEmpty { task.targets }
        val pending = targets.filter { it.status == "PENDING" }
        val due = pending.filter { millis(it.scheduledAt)?.let { at -> at <= now } != false }
        val pigCount = due.map { it.targetId }.distinct().size
        val name = task.vaccine?.let { if (zh) it.chinese else it.english }.orEmpty()
        val daily = if (!includeDaily) emptyMap() else targets.filter { it.scheduledAt != null }.groupBy { dateKey(millis(it.scheduledAt) ?: now) }
            .mapValues { (_, doses) -> doses.count { it.status == "COMPLETED" } to doses.count { it.status == "PENDING" } }
        HomeCardDisplay("vaccination:${task.id}", "vaccination", label(R.string.wb_vaccination),
            name.ifBlank { label(R.string.connected_vaccination_name_unknown) }, pigCount,
            if (due.isNotEmpty()) label(R.string.home_revision_vaccination_due, pigCount)
            else label(R.string.wb_none_now), task.scheduledAt,
            done = targets.count { it.status == "COMPLETED" }, total = targets.size, daily = daily,
            runKnown = false, statusText = label(if (task.status == "IN_PROGRESS") R.string.connected_running else R.string.connected_scheduled))
    }
    val therapyCards = therapies.map { row ->
        checkCancelled()
        val targets = row.tasks.filter { it.pig?.locationCode?.startsWith(code) == true }
        // Legacy HealCard groups by administration number. It counts Done and Skipped as recorded.
        val open = targets.filter { it.status == "InProgress" }
        val due = open.filter { (millis(it.scheduledAt) ?: now) + (row.interval ?: 0) * 3_600_000L <= now }
        val done = targets.count { it.status in setOf("Done", "Skipped") }
        val count = due.map { it.targetId }.distinct().size
        val name = row.medication?.let { if (zh) it.chinese else it.english }.orEmpty()
        val days = ceil(((row.times - 1).coerceAtLeast(0) * (row.interval ?: 0)) / 24.0).toInt() + 1
        val daily = if (!includeDaily) emptyMap() else targets.filter { it.scheduledAt != null }.groupBy {
            dateKey((millis(it.scheduledAt) ?: now) + (row.interval ?: 0) * 3_600_000L)
        }.mapValues { (_, records) -> records.count { it.status in setOf("Done", "Skipped") } to records.count { it.status == "InProgress" } }
        HomeCardDisplay("therapy:${row.id}", "health", label(R.string.wb_treatment), name,
            count, when {
                targets.isNotEmpty() && done == targets.size -> label(R.string.wb_ready_to_close)
                count > 0 -> label(R.string.home_revision_treatment_due, count)
                else -> label(R.string.wb_none_now)
            }, row.startDate ?: row.createdAt, days, done, targets.size,
            ready = targets.isNotEmpty() && done == targets.size, daily = daily)
    }
    val other = transfers.map { scoped ->
        val task = scoped.task
        val from = section.units.filter { it.id in scoped.fromUnitIds }.joinToString { if (zh) it.nameCn else it.nameEn }
        val to = section.units.filter { it.id in scoped.toUnitIds }.joinToString { if (zh) it.nameCn else it.nameEn }
        HomeCardDisplay("transfer:${task.id}", "other",
            if (to.isNotBlank()) label(R.string.home_revision_move_to, to) else label(R.string.connected_transfer_title),
            if (from.isNotBlank()) label(R.string.home_revision_move_from, from) else task.batchSerial.orEmpty(),
            null, label(R.string.connected_running), task.plannedAt, runKnown = false,
            routeFrom = homeTransferRouteLabel(task.fromUnitCodes, routeUnits, zh),
            routeTo = homeTransferRouteLabel(task.toUnitCodes, routeUnits, zh),
            fullContext = task.batchSerial?.takeIf(String::isNotBlank)?.let { label(R.string.connected_batch, it) })
    }
    val selectedScope = unit?.let { if (zh) it.nameCn else it.nameEn }.orEmpty()
    return (productionCards + vaccinationCards + therapyCards + other).map { card ->
        card.copy(scopeLabel = selectedScope, elapsedDay = millis(card.startAt)?.let(::elapsedDay) ?: 0)
    }
}

@Composable
internal fun ConnectedWorkbenchContent(state: HomeLiveState, cards: List<HomeCardDisplay>, unit: FarmUnit?,
    timezone: String?, now: Long, onOpen: (String) -> Unit, onSchedule: (String) -> Unit,
    closedCount: Int, onClosed: () -> Unit, scopeKey: String = "",
    includeVaccination: Boolean = true, onMarked: (String) -> Unit = {}, sectionMarks: List<com.sentri.nativeapp.pigs.SectionCareMark>? = null, unitHub: @Composable () -> Unit) {
    if (unit != null) {
        key(state.lease, scopeKey, unit.id) {
            ConnectedUnitWorkbench(state, cards, unit, timezone, now, onOpen, closedCount, onClosed, scopeKey, unitHub)
        }
        return
    }
    val categories = remember(includeVaccination) { HOME_TASK_SECTIONS.filter { includeVaccination || it != "vaccination" } }
    var productionExpanded by rememberSaveable(state.lease?.scope, scopeKey, unit?.id) { mutableStateOf(false) }
    var vaccinationExpanded by rememberSaveable(state.lease?.scope, scopeKey, unit?.id) { mutableStateOf(false) }
    val scroll = rememberSentriScrollState(state.lease?.scope, scopeKey, unit?.id)
    val coroutine = rememberCoroutineScope()
    val groups = remember(cards, categories) { categories.associateWith { category -> cards.filter { it.category == category }.distinctBy { it.key } } }
    fun isExpanded(category: String) = if (category == "production") productionExpanded else vaccinationExpanded
    fun canFold(category: String) = category in listOf("production", "vaccination") && groups.getValue(category).size > HOME_TASK_PREVIEW_LIMIT
    SentriScrollColumn(Modifier.fillMaxSize(), state = scroll,
        contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 6.dp, bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)) {
        categories.forEach { category ->
            val all = groups.getValue(category)
            val folded = canFold(category) && !isExpanded(category)
            val list = if (folded) all.take(HOME_TASK_PREVIEW_LIMIT) else all
            val loading = when(category) {
                "production" -> state.productionLoading; "vaccination" -> state.vaccinationLoading
                "health" -> state.therapyLoading; else -> state.transferLoading
            }
            val issue = when(category) {
                "production" -> state.productionIssue; "vaccination" -> state.vaccinationIssue
                "health" -> state.therapyIssue; else -> state.transferIssue
            }
            item(key = "heading:$category") {
                HomeTaskSectionHeading(category, if (all.isEmpty() && (loading || issue != null)) null else all.size, onSchedule)
            }
            if (category == "health") item {
                SentriPanel(Modifier.fillMaxWidth()) { Column {
                    SentriRow(stringResource(R.string.wb_to_treat), null, "treat", { onMarked("treat") }, trailing = sectionMarks?.filter { it.care != "MONITOR" }?.distinctBy { it.pigId }?.size?.toString())
                    HomeHairline()
                    SentriRow(stringResource(R.string.wb_monitoring), null, "monitor", { onMarked("monitor") }, trailing = sectionMarks?.filter { it.care == "MONITOR" }?.distinctBy { it.pigId }?.size?.toString())
                } }
            }
            if (list.isEmpty()) item(key = "empty:$category") { HomeQuietPanel(stringResource(when {
                loading -> R.string.wb_loading
                issue != null -> R.string.wb_read_error
                category == "health" -> R.string.home_revision_no_health
                else -> R.string.wb_nothing_open
            })) }
            else if (category == "other") item(key = "rows:other") {
                SentriPanel(Modifier.fillMaxWidth()) { Column { list.forEachIndexed { index, card ->
                    if (index > 0) HomeHairline()
                    SentriRow(card.title, card.context, "transfer", { onOpen(card.key) })
                } } }
            }
            else items(count = (list.size + 1) / 2, key = { "pair:${list[it * 2].key}" },
                contentType = { "task-pair" }) { row ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    for (index in row * 2 until minOf(row * 2 + 2, list.size)) {
                        val card = list[index]
                        Box(Modifier.weight(1f)) { ConnectedTaskTile(card, timezone, now) { onOpen(card.key) } }
                    }
                    if (row * 2 + 1 >= list.size) Spacer(Modifier.weight(1f))
                }
            }
            if (canFold(category)) item(key = "fold:$category") {
                HomeTaskFoldButton(category, all.size, isExpanded(category)) {
                    val collapse = isExpanded(category)
                    if (category == "production") productionExpanded = !productionExpanded
                    else vaccinationExpanded = !vaccinationExpanded
                    if (collapse) coroutine.launch { scroll.animateScrollToKey("heading:$category") }
                }
            }
            if (category == "production" && closedCount > 0) item(key = "closed") {
                SentriRow(stringResource(R.string.wb_closed_count, closedCount), null, "check", onClosed)
            }
        }
    }

}

@Composable internal fun homeCategoryName(category: String) = stringResource(when (category) {
    "production" -> R.string.wb_production; "vaccination" -> R.string.wb_vaccination; "health" -> R.string.wb_health; "other" -> R.string.wb_other; else -> R.string.wb_all
})
@Composable private fun ConnectedTaskTile(card: HomeCardDisplay, timezone: String?, now: Long, onOpen: () -> Unit) {
    val day = card.elapsedDay?.coerceAtLeast(1) ?: remember(card.startAt, now, timezone) {
        homeMillis(card.startAt)?.let { homeDayDistance(it, now, timezone) + 1 }?.coerceAtLeast(1) ?: 1
    }
    // A planned duration is context, not a fabricated medical deadline.
    val showNumber = card.count != null && card.count > 0 && !card.ready
    SentriWorkTile(card.title, card.context, WorkTileTodo(quiet = if (showNumber) "" else card.fact, tick = card.ready,
        value = if (showNumber) card.count.toString() else "",
        label = stringResource(when {
            card.key.startsWith("therapy:") -> R.string.home_revision_to_treat_label
            card.key.startsWith("vaccination:") -> R.string.home_revision_to_vaccinate_label
            else -> R.string.wb_pigs
        })),
        day.coerceAtMost(card.days), card.days, if (card.runKnown) (day - card.days).coerceAtLeast(0) else 0, onOpen,
        runLabel = if (card.runKnown) null else card.statusText.ifBlank { stringResource(R.string.connected_running) },
        resumeLabel = card.resumeLabel)
}
/** Unit variant of astra-home-task-card: identity, one action fact, then meaningful progress. */
@Composable internal fun ConnectedFullTaskCard(card: HomeCardDisplay, timezone: String?, now: Long, scopeLabel: String = card.scopeLabel, showFooter: Boolean = true, onOpen: () -> Unit) {
    val c = SentriTheme.colors
    androidx.compose.material3.Surface(onClick = onOpen, modifier = Modifier.fillMaxWidth(),
        shape = androidx.compose.foundation.shape.RoundedCornerShape(18.dp), color = c.paper,
        border = androidx.compose.foundation.BorderStroke(1.dp, androidx.compose.ui.graphics.Color(0xFFDBE2D2))) {
        Column(Modifier.fillMaxWidth()) {
            Row(Modifier.fillMaxWidth().padding(start = 14.dp, end = 14.dp, top = 12.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(Modifier.size(width = 33.dp, height = 36.dp).background(c.rowIconBackground,
                    androidx.compose.foundation.shape.RoundedCornerShape(10.dp)), contentAlignment = Alignment.Center) {
                    SentriIcon(card.icon ?: if (card.category in listOf("health", "vaccination")) "health" else if (card.category == "other") "transfer" else "production",
                        null, Modifier.size(17.dp), c.rowIconInk)
                }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(if (card.key.startsWith("transfer:")) stringResource(R.string.connected_transfer_title) else card.title, fontFamily = SentriType.sans, fontSize = 14.sp, fontWeight = FontWeight.Medium,
                        color = c.ink, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                    Text(card.fullContext ?: card.context, fontFamily = SentriType.sans, fontSize = 10.sp, color = c.muted,
                        maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                }
                SentriIcon("chevron", null, Modifier.size(12.dp), c.muted)
            }
            if (card.resumeSummary != null) {
                Text(card.resumeSummary, Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                    fontFamily = SentriType.sans, fontSize = 12.sp, color = c.ink)
            } else if (card.count != null && card.count > 0 && !card.ready) {
                Row(Modifier.fillMaxWidth().padding(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 12.dp)
                    .heightIn(min = 38.dp).semantics { contentDescription = card.fact },
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(13.dp)) {
                    Text(card.count.toString(), fontFamily = SentriType.sans, fontSize = 36.sp,
                        lineHeight = 38.sp, style = androidx.compose.ui.text.TextStyle(
                            platformStyle = androidx.compose.ui.text.PlatformTextStyle(includeFontPadding = false)),
                        letterSpacing = (-1.7).sp, color = c.ink)
                    Text(stringResource(when (card.category) {
                        "vaccination" -> R.string.home_revision_to_vaccinate_label
                        "health" -> R.string.home_revision_to_treat_label
                        "other" -> R.string.home_unit_transfer_remaining
                        else -> R.string.home_unit_task_pigs
                    }), fontFamily = SentriType.sans, fontSize = 12.sp, fontWeight = FontWeight.Medium, color = c.ink)
                }
            } else Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                SentriIcon(if (card.ready) "check" else "clock", null, Modifier.size(14.dp), c.muted)
                Text(card.fact, fontFamily = SentriType.sans, fontSize = 12.sp, color = c.muted)
            }
            if (card.key.startsWith("transfer:")) HomeTransferRoute(card.routeFrom, card.routeTo)
            if (card.done != null && card.total != null && card.total > 0) Column(
                Modifier.fillMaxWidth().padding(start = 14.dp, end = 14.dp, bottom = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text(stringResource(R.string.home_revision_recorded), Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 10.sp, color = c.muted)
                    Text("${card.done} / ${card.total}", fontFamily = SentriType.sans, fontSize = 10.sp, color = c.ink)
                }
                SentriProgress(card.done, card.total,
                    fill = if (card.done >= card.total) c.doneMark else c.progressMark, track = c.handle)
            } else if (card.runKnown && card.startAt != null) {
                val elapsed = card.elapsedDay ?: remember(card.startAt, now, timezone) { homeMillis(card.startAt)?.let { homeDayDistance(it, now, timezone) + 1 } ?: 0 }
                Column(Modifier.fillMaxWidth().padding(start = 14.dp, end = 14.dp, bottom = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(Modifier.fillMaxWidth()) {
                        Text(stringResource(R.string.home_unit_plan_window), Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 10.sp, color = c.muted)
                        val lateDays = elapsed - card.days
                        Text(if (lateDays > 0) stringResource(if (lateDays == 1) R.string.wb_day_overdue else R.string.wb_days_late, lateDays)
                            else stringResource(R.string.wb_day_of, elapsed.coerceAtLeast(1), card.days),
                            fontFamily = SentriType.sans, fontSize = 10.sp, color = if (elapsed > card.days) c.amber else c.muted)
                    }
                    // One drawing node instead of up to 31 separately measured boxes per card.
                    androidx.compose.foundation.Canvas(Modifier.fillMaxWidth().height(7.dp)) {
                        val plannedSegments = card.days.coerceIn(1, 31)
                        val segments = plannedSegments + (elapsed - card.days).coerceIn(0, 5)
                        val today = (elapsed - 1L) * plannedSegments / card.days.coerceAtLeast(1)
                        val gap = 4.dp.toPx()
                        val width = ((size.width - gap * (segments - 1)) / segments).coerceAtLeast(0f)
                        repeat(segments) { index ->
                            drawRoundRect(when {
                                index >= plannedSegments -> c.lateMark
                                elapsed > card.days || index < today -> c.doneMark
                                index.toLong() == today && elapsed > 0 -> c.progressMark
                                else -> c.well
                            }, androidx.compose.ui.geometry.Offset(index * (width + gap), 0f),
                                androidx.compose.ui.geometry.Size(width, size.height),
                                androidx.compose.ui.geometry.CornerRadius(3.dp.toPx()))
                        }
                    }
                }
            }
            if (showFooter) {
                HomeHairline()
                Row(Modifier.fillMaxWidth().background(c.inset).heightIn(min = 42.dp)
                    .padding(horizontal = 14.dp, vertical = 10.dp)
                    .testTag("home-task-footer:${card.key}"), verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (scopeLabel.isNotBlank()) {
                        SentriIcon("place", null, Modifier.size(14.dp), c.muted)
                        Text(scopeLabel, Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 10.sp,
                            color = c.muted, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                    } else Spacer(Modifier.weight(1f))
                    Text(card.resumeLabel ?: stringResource(R.string.home_view_task), fontFamily = SentriType.sans,
                        fontSize = 12.sp, color = c.ink, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                    SentriIcon("chevron", null, Modifier.size(14.dp), c.muted)
                }
            }
        }
    }
}
@Composable private fun HomeQuietPanel(label: String) { SentriPanel(Modifier.fillMaxWidth()) {
    Text(label, Modifier.padding(16.dp), fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted)
} }
@Composable internal fun HomeHairline() { Box(Modifier.fillMaxWidth().height(1.dp).background(SentriTheme.colors.rule)) }

/** Exact known unit identity, or the original code when the directory cannot resolve it. Never drop a cross-section route. */
internal fun homeTransferRouteLabel(codes: List<String>, units: List<FarmUnit>, zh: Boolean): String? =
    codes.distinct().map { code ->
        val unit = units.singleOrNull { it.locationCode == code }
        if (unit == null) code else listOfNotNull(
            (if (zh) unit.sectionNameCn else unit.sectionNameEn)?.takeIf(String::isNotBlank),
            (if (zh) unit.nameCn else unit.nameEn).takeIf(String::isNotBlank) ?: code).joinToString(" · ")
    }.joinToString(", ").takeIf(String::isNotBlank)

@Composable private fun HomeTransferRoute(from: String?, to: String?) {
    val c = SentriTheme.colors
    Row(Modifier.padding(start = 14.dp, end = 14.dp, bottom = 12.dp).fillMaxWidth()
        .background(c.inset, androidx.compose.foundation.shape.RoundedCornerShape(8.dp)).padding(10.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(stringResource(R.string.home_unit_route_from), fontFamily = SentriType.sans, fontSize = 10.sp, color = c.muted)
            Text(from ?: stringResource(R.string.home_unit_route_unknown), fontFamily = SentriType.sans, fontSize = 11.sp,
                fontWeight = FontWeight.Medium, color = c.ink)
        }
        SentriIcon("chevron", null, Modifier.size(14.dp), c.muted)
        Column(Modifier.weight(1f), horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(stringResource(R.string.home_unit_route_to), fontFamily = SentriType.sans, fontSize = 10.sp, color = c.muted)
            Text(to ?: stringResource(R.string.home_unit_route_unknown), fontFamily = SentriType.sans, fontSize = 11.sp,
                textAlign = androidx.compose.ui.text.style.TextAlign.End, fontWeight = FontWeight.Medium, color = c.ink)
        }
    }
}
