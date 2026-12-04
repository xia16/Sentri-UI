package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.background
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.foundation.layout.*
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.RangeSlider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import kotlin.math.roundToInt

internal data class FarrowingSowFilter(val from: Int = -7, val to: Int = 7, val parityMin: Int = 0, val parityMax: Int = 6) {
    val anyDate get() = from == -7 && to == 7
    val anyParity get() = parityMin == 0 && parityMax == 6
    val isDefault get() = anyDate && anyParity
    val activeCount get() = (if (anyDate) 0 else 1) + (if (anyParity) 0 else 1)
    val values get() = listOf(from, to, parityMin, parityMax)

    fun matches(row: FarrowingRoomRow): Boolean =
        row.roomListed &&
            (anyDate || row.dueInDays?.coerceIn(-7, 7)?.let { it in from..to } == true) &&
            (anyParity || row.pig.parity?.coerceAtMost(6)?.let { it in parityMin..parityMax } == true)
}

@Composable internal fun farrowingDueSummary(filter: FarrowingSowFilter): String {
    @Composable fun label(day: Int) = when (day) {
        -7 -> stringResource(R.string.fr_due_earlier_edge)
        7 -> stringResource(R.string.fr_due_later_edge)
        0 -> stringResource(R.string.fr_due_today)
        1 -> stringResource(R.string.fr_due_tomorrow)
        else -> stringResource(if (day < 0) R.string.fr_due_ago else R.string.fr_due_days, kotlin.math.abs(day))
    }
    return if (filter.from == filter.to) label(filter.from) else "${label(filter.from)} – ${label(filter.to)}"
}

@Composable private fun paritySummary(filter: FarrowingSowFilter): String {
    val low = filter.parityMin
    val high = filter.parityMax
    return when {
        filter.anyParity -> stringResource(R.string.fr_parity_any)
        low == 6 -> "6+"
        high == low -> low.toString()
        high == 6 -> stringResource(R.string.fr_parity_above, low)
        else -> "$low–$high"
    }
}

@Composable internal fun farrowingFilterSummary(filter: FarrowingSowFilter): String {
    val due = if (filter.anyDate) null else farrowingDueSummary(filter)
    val parity = if (filter.anyParity) null else stringResource(R.string.fr_parity_filter_summary, paritySummary(filter))
    return listOfNotNull(due, parity).joinToString(" · ")
}

@Composable internal fun FarrowingRoomFilter(applied: FarrowingSowFilter, rows: List<FarrowingRoomRow>, lens: String,
    onClose: () -> Unit, onApply: (FarrowingSowFilter) -> Unit) {
    val c = SentriTheme.colors
    var draft by remember { mutableStateOf(applied) }
    val candidates = remember(rows, lens) { rows.filter { it.roomListed && (lens == "all" || it.roomStatus.name.lowercase() == lens) } }
    val bins = remember(candidates) { candidates.mapNotNull { it.dueInDays?.coerceIn(-7, 7) }.groupingBy { it }.eachCount() }
    val parityBins = remember(candidates) {
        candidates.mapNotNull { it.pig.parity?.coerceAtMost(6) }.groupingBy { it }.eachCount()
    }
    val count = candidates.count(draft::matches)
    SentriSheet(stringResource(R.string.fr_filter), stringResource(R.string.fr_back), stringResource(R.string.home_close), onClose,
        centeredTitle = true,
        headerAction = if (!draft.isDefault) ({
            TextButton({ draft = FarrowingSowFilter() }) {
                Text(stringResource(R.string.inspection_filter_reset), color = c.ink)
            }
        }) else null,
        footerContent = { close ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.fr_back), close, Modifier.weight(1f), primary = false, leadingIcon = "back")
                SentriButton(stringResource(R.string.fr_show, count), { onApply(draft) }, Modifier.weight(2f))
            }
        }) {
        FarrowingFilterRange(stringResource(R.string.fr_expectation), farrowingDueSummary(draft),
            -7..7, draft.from..draft.to, bins) { low, high -> draft = draft.copy(from = low, to = high) }
        if (parityBins.size > 1 || !draft.anyParity) {
            FarrowingFilterRange(stringResource(R.string.fr_parity), paritySummary(draft),
                0..6, draft.parityMin..draft.parityMax, parityBins,
                modifier = Modifier.testTag("farrowing-parity-range"), labels = listOf("0", "3", "6+")) { low, high ->
                draft = draft.copy(parityMin = low, parityMax = high)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable internal fun FarrowingFilterRange(title: String, summary: String, bounds: IntRange,
    selected: IntRange, bins: Map<Int, Int>, modifier: Modifier = Modifier, labels: List<String> = emptyList(),
    icon: String? = null, onChange: (Int, Int) -> Unit) {
    val c = SentriTheme.colors
    val peak = (bins.values.maxOrNull() ?: 1).coerceAtLeast(1)
    val narrowed = selected != bounds
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            SentriSectionHeading(title, Modifier.weight(1f), icon = icon)
            if (narrowed) Text(summary, Modifier.widthIn(max = 190.dp), fontFamily = SentriType.sans,
                color = c.muted, fontSize = 12.sp)
        }
        SentriPanel {
            Column(Modifier.padding(horizontal = 12.dp, vertical = 10.dp)) {
                @Composable fun handle() {
                    Box(Modifier.size(28.dp).background(c.paper, CircleShape).border(1.dp, c.controlBorder, CircleShape))
                }
                RangeSlider(value = selected.first.toFloat()..selected.last.toFloat(), onValueChange = {
                    onChange(it.start.roundToInt(), it.endInclusive.roundToInt())
                }, valueRange = bounds.first.toFloat()..bounds.last.toFloat(), steps = bounds.last - bounds.first - 1,
                    modifier = Modifier.fillMaxWidth().height(58.dp),
                    startThumb = { handle() }, endThumb = { handle() },
                    track = {
                        Canvas(Modifier.fillMaxWidth().height(58.dp)) {
                            val y = size.height / 2
                            val span = (bounds.last - bounds.first).toFloat()
                            fun x(n: Int) = (n - bounds.first) / span * size.width
                            drawLine(c.line, Offset(0f, y), Offset(size.width, y), 4.dp.toPx(), StrokeCap.Round)
                            if (narrowed) drawLine(c.green, Offset(x(selected.first), y), Offset(x(selected.last), y),
                                4.dp.toPx(), StrokeCap.Round)
                            bounds.forEach { bin ->
                                val at = x(bin)
                                drawLine(c.line, Offset(at, y + 10.dp.toPx()), Offset(at, y + 14.dp.toPx()), 1.dp.toPx())
                                val count = bins[bin] ?: 0
                                if (count > 0) {
                                    val height = 4.dp.toPx() + 16.dp.toPx() * count / peak
                                    drawRect(if (narrowed && bin in selected) c.green else c.controlBorder,
                                        Offset((at - 3.dp.toPx()).coerceIn(0f, size.width - 6.dp.toPx()), y - 6.dp.toPx() - height),
                                        Size(6.dp.toPx(), height))
                                }
                            }
                        }
                    })
                val ends = labels.ifEmpty { listOf(bounds.first.toString(), ((bounds.first + bounds.last) / 2).toString(), bounds.last.toString()) }
                Row(Modifier.fillMaxWidth()) {
                    ends.forEachIndexed { index, label ->
                        Text(label, Modifier.weight(1f), color = c.muted, fontSize = 11.sp,
                            textAlign = when (index) { 0 -> androidx.compose.ui.text.style.TextAlign.Start
                                ends.lastIndex -> androidx.compose.ui.text.style.TextAlign.End
                                else -> androidx.compose.ui.text.style.TextAlign.Center })
                    }
                }
            }
        }
    }
}
