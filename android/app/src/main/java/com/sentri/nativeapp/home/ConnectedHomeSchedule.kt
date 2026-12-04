package com.sentri.nativeapp.home

import androidx.activity.compose.BackHandler
import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.PlatformTextStyle
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import java.text.DateFormat
import java.util.*

/** Keep Home mounted. Work begins after the entering transition and is cancelled on close. */
@Composable internal fun HomeScheduleRoute(visible: Boolean, scopeIdentity: Any, timezone: String?, now: Long,
    filter: String, scopeTitle: String, reducedMotion: Boolean, loadCards: suspend () -> List<HomeCardDisplay>,
    onFilter: (String) -> Unit, onClose: () -> Unit, onOpen: (String) -> Unit, includeVaccination: Boolean = true) {
    val motion = remember { MutableTransitionState(false) }
    var cards by remember(scopeIdentity) { mutableStateOf<List<HomeCardDisplay>?>(null) }
    var loadedBy by remember(scopeIdentity) { mutableStateOf<Any?>(null) }
    var failed by remember(scopeIdentity) { mutableStateOf(false) }
    LaunchedEffect(visible) { motion.targetState = visible }
    LaunchedEffect(visible, loadCards, scopeIdentity) {
        if (!visible || loadedBy === loadCards) return@LaunchedEffect
        snapshotFlow { motion.isIdle && motion.currentState }.first { it }
        try {
            failed = false
            cards = loadCards()
            loadedBy = loadCards
        } catch (e: kotlinx.coroutines.CancellationException) { throw e }
        catch (_: Exception) { failed = true }
    }
    BackHandler(enabled = visible) { onClose() }
    SentriPageLayer(motion, Modifier.fillMaxSize(), reducedMotion = reducedMotion) {
        ConnectedHomeSchedule(cards, timezone, now, if (!includeVaccination && filter == "vaccination") "all" else filter, scopeTitle, visible, failed, onFilter, onClose, onOpen, includeVaccination)
    }
}

@Composable internal fun ConnectedHomeSchedule(cards: List<HomeCardDisplay>?, timezone: String?, now: Long,
    filter: String, scopeTitle: String, active: Boolean = true, failed: Boolean = false,
    onFilter: (String) -> Unit, onClose: () -> Unit, onOpen: (String) -> Unit, includeVaccination: Boolean = true) {
    var offset by rememberSaveable { mutableIntStateOf(0) }
    var showKey by rememberSaveable { mutableStateOf(false) }
    var selected by remember { mutableStateOf<HomeScheduleRow?>(null) }
    val locale = LocalConfiguration.current.locales[0]
    val week = remember(now, timezone, offset, locale) { scheduleWeek(now, timezone, offset, locale) }
    val input = remember(cards, week, filter) { Triple(cards, week, filter) }
    val prepared by produceState<Pair<Any, HomeScheduleBoard>?>(null, input, active) {
        if (!active || cards == null) return@produceState
        val board = withContext(Dispatchers.Default) {
            val job = coroutineContext
            prepareScheduleBoard(cards, week, filter, timezone) { job.ensureActive() }
        }
        value = input to board
    }
    val board = prepared?.takeIf { it.first === input }?.second
    Column(Modifier.fillMaxSize().background(SentriTheme.colors.background).safeDrawingPadding().testTag("schedule-shell")) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("close", stringResource(R.string.home_close), onClose, bordered = false)
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(week.label, fontFamily = SentriType.sans, fontSize = 20.sp, fontWeight = FontWeight.Medium, color = SentriTheme.colors.ink)
                Text(stringResource(R.string.home_schedule_week_context, week.weekNumber, scopeTitle),
                    fontFamily = SentriType.sans, fontSize = 11.sp, color = SentriTheme.colors.muted,
                    maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            SentriIconButton("info", stringResource(R.string.wb_how_to_read), { showKey = true })
        }
        SentriSegment((listOf("all") + HOME_TASK_SECTIONS.filter { includeVaccination || it != "vaccination" }).map { SentriSegmentOption(it, homeCategoryName(it)) },
            filter, stringResource(R.string.wb_schedule_link), onFilter, Modifier.padding(horizontal = 16.dp, vertical = 6.dp), equalWidth = false)
        BoxWithConstraints(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp)) {
            if (board == null) SentriPanel(Modifier.fillMaxWidth()) {
                Text(stringResource(if (failed) R.string.wb_read_error else R.string.wb_loading),
                    Modifier.fillMaxWidth().padding(22.dp), fontFamily = SentriType.sans, fontSize = 13.sp, color = SentriTheme.colors.muted)
            } else {
                val contentHeight = (54 + board.lines.sumOf { if (it.row != null) 48 else if (it.category != null) 44 else 34 } + if (board.lines.isEmpty()) 152 else 0).dp
                HomeScheduleBoardView(board, Modifier.fillMaxWidth().height(minOf(maxHeight, contentHeight)), onRow = { selected = it })
            }
        }
        HomeHairline()
        Row(Modifier.fillMaxWidth().background(SentriTheme.colors.paper).padding(horizontal = 12.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriButton(stringResource(R.string.home_schedule_week_number, week.previousWeek), { offset-- },
                Modifier.weight(1f).height(50.dp), primary = false, leadingIcon = "chevron", leadingIconRotation = 180f)
            SentriButton(stringResource(R.string.home_schedule_week_next, week.nextWeek), { offset++ }, Modifier.weight(1f).height(50.dp))
        }
    }
    if (showKey) HomeScheduleKey { showKey = false }
    selected?.let { row ->
        SentriSheet(row.card.title, stringResource(R.string.home_back), stringResource(R.string.home_close), { selected = null }) {
            Text(row.card.context, fontFamily = SentriType.sans, fontWeight = FontWeight.SemiBold, color = SentriTheme.colors.ink)
            week.days.zip(row.cells).filter { it.second.isNotBlank() }.forEach { (day, raw) ->
                val code = raw
                val n = code.drop(1)
                val phrase = when (code.firstOrNull()) {
                    'd' -> stringResource(R.string.wb_row_done, n)
                    'o' -> stringResource(R.string.wb_row_due, n)
                    'p' -> stringResource(R.string.wb_row_planned, n)
                    else -> stringResource(R.string.wb_key_none)
                }
                val date = DateFormat.getDateInstance(DateFormat.FULL, locale).apply {
                    timeZone = com.sentri.nativeapp.network.FarmTimezone.zone(timezone) ?: TimeZone.getDefault()
                }.format(Date(day.millis))
                SentriRow(phrase, date, null, onClick = null)
            }
            SentriButton(stringResource(R.string.home_view_task), { selected = null; onOpen(row.card.key) }, Modifier.fillMaxWidth())
        }
    }
}

/** One bordered board, a fixed day header and virtualized rows. Full SNs share one measured gutter. */
@Composable internal fun HomeScheduleBoardView(board: HomeScheduleBoard, modifier: Modifier = Modifier,
    onRow: (HomeScheduleRow) -> Unit) {
    val c = SentriTheme.colors
    val density = LocalDensity.current
    val measurer = rememberTextMeasurer()
    val labelStyle = TextStyle(fontFamily = SentriType.sans, fontSize = 13.sp, fontWeight = FontWeight.Medium)
    val labelWidth = remember(board.lines, density, measurer) {
        val pixels = board.lines.mapNotNull { it.row?.label }.distinct().maxOfOrNull {
            measurer.measure(it, labelStyle, maxLines = 1, softWrap = false).size.width
        } ?: 0
        maxOf(36.dp, with(density) { pixels.toDp() } + 2.dp)
    }
    Surface(modifier.testTag("schedule-board"), color = c.paper, shape = RoundedCornerShape(16.dp), border = BorderStroke(1.dp, c.line)) {
        BoxWithConstraints(Modifier.padding(start = 14.dp, end = 14.dp, top = 4.dp, bottom = 6.dp)) {
            // Preserve complete identifiers and readable cells; long SNs pan with their day columns.
            val gutter = labelWidth + 4.dp
            val contentWidth = maxOf(maxWidth, gutter + 30.dp * 7 + 18.dp)
            val cellWidth = (contentWidth - gutter - 18.dp) / 7
            Box(Modifier.fillMaxSize().horizontalScroll(rememberScrollState())) {
                Box(Modifier.width(contentWidth).fillMaxHeight()) {
                    val today = board.week.days.indexOfFirst { it.today }
                    if (today >= 0) Box(Modifier.offset(x = gutter + (cellWidth + 3.dp) * today).width(cellWidth).then(if (board.lines.isEmpty()) Modifier.height(44.dp) else Modifier.fillMaxHeight())
                        .clip(RoundedCornerShape(8.dp)).background(androidx.compose.ui.graphics.Color(0xFFF1F5EB))) // Sentri-UI --press
                    Column(Modifier.fillMaxSize()) {
                        Row(Modifier.fillMaxWidth().height(44.dp)) {
                            Spacer(Modifier.width(gutter))
                            Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                                board.week.days.forEach { day -> Column(Modifier.weight(1f).fillMaxHeight(),
                                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                                    Text(day.weekday, fontFamily = SentriType.sans, fontSize = 11.sp, lineHeight = 14.sp,
                                        style = TextStyle(platformStyle = PlatformTextStyle(includeFontPadding = false)),
                                        color = c.muted, maxLines = 1)
                                    Spacer(Modifier.height(2.dp))
                                    Box(Modifier.requiredSize(28.dp)
                                        .then(if (day.today) Modifier.border(2.dp, c.progress, CircleShape).testTag("schedule-today-ring") else Modifier),
                                        contentAlignment = Alignment.Center) {
                                        Text(day.number, fontFamily = SentriType.mono, fontSize = 15.sp,
                                            color = if (day.today) c.progress else if (day.past) c.muted else c.ink)
                                    }
                                } }
                            }
                        }
                        LazyColumn(Modifier.weight(1f).fillMaxWidth()) {
                            if (board.lines.isEmpty()) item {
                                HomeHairline()
                                Column(Modifier.fillMaxWidth().height(146.dp).testTag("schedule-empty"),
                                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                                    Box(Modifier.size(44.dp).background(c.well, CircleShape), contentAlignment = Alignment.Center) {
                                        SentriIcon("calendar", null, Modifier.size(22.dp), c.muted)
                                    }
                                    Spacer(Modifier.height(12.dp))
                                    Text(stringResource(R.string.wb_nothing_planned), fontFamily = SentriType.sans,
                                        fontSize = 13.sp, fontWeight = FontWeight.Medium, color = c.muted)
                                }
                            }
                            items(board.lines, key = { it.key }, contentType = { if (it.row != null) "row" else "heading" }) { line ->
                                when {
                                    line.row != null -> Row(Modifier.fillMaxWidth().height(48.dp).clickable { onRow(line.row) }, verticalAlignment = Alignment.CenterVertically) {
                                        Text(line.row.label, Modifier.width(labelWidth), style = labelStyle,
                                            color = c.ink, maxLines = 1, softWrap = false)
                                        Spacer(Modifier.width(4.dp))
                                        Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                                            line.row.cells.forEach { code -> HomeWeekCell(code, Modifier.weight(1f)) }
                                        }
                                    }
                                    line.category != null -> Column {
                                        HomeHairline()
                                        Row(Modifier.height(43.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            SentriIcon(if (line.category == "production") "production" else if (line.category == "other") "transfer" else "health", null, Modifier.size(18.dp), c.inkSecondary)
                                            Text(homeCategoryName(line.category), fontFamily = SentriType.sans, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = c.ink)
                                        }
                                    }
                                    else -> Column {
                                        HomeHairline()
                                        Box(Modifier.height(33.dp).fillMaxWidth(), contentAlignment = Alignment.CenterStart) {
                                            Text(line.title, fontFamily = SentriType.sans, fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = c.ink)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** Only known daily counts receive a surface. Missing or unsupported values occupy an empty column. */
@Composable internal fun HomeWeekCell(raw: String, modifier: Modifier = Modifier) {
    val c = SentriTheme.colors
    val known = raw.firstOrNull() in listOf('d', 'o', 'p') && raw.drop(1).toIntOrNull()?.let { it >= 0 } == true
    val kind = raw.firstOrNull().takeIf { known }
    val background = when (kind) { 'o' -> c.progressFill; 'd' -> c.doneFill; else -> androidx.compose.ui.graphics.Color.Transparent }
    Box(modifier.height(30.dp).clip(RoundedCornerShape(6.dp)).background(background)
        .then(if (kind == 'p') Modifier.border(1.5.dp, c.inkSecondary, RoundedCornerShape(6.dp)) else Modifier),
        contentAlignment = Alignment.Center) {
        if (known) Text(scheduleCompact(raw.drop(1)), fontFamily = SentriType.mono, fontSize = 13.sp, fontWeight = FontWeight.Medium,
            color = when (kind) { 'o' -> c.progressFillInk; 'd' -> c.doneFillInk; else -> c.ink }, maxLines = 1)
    }
}

@Composable private fun HomeScheduleKey(onClose: () -> Unit) {
    SentriSheet(stringResource(R.string.wb_how_to_read), stringResource(R.string.home_back), stringResource(R.string.home_close), onClose) {
        Text(stringResource(R.string.wb_tap_row), fontFamily = SentriType.sans, fontSize = 15.sp, color = SentriTheme.colors.ink)
        listOf("d12" to R.string.wb_key_done, "o10" to R.string.wb_key_today, "p8" to R.string.wb_key_planned).forEach { (code, label) ->
            Row(Modifier.fillMaxWidth().height(55.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(label), Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 13.sp, color = SentriTheme.colors.ink)
                HomeWeekCell(code, Modifier.width(48.dp))
            }
            HomeHairline()
        }
    }
}
