package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

@Composable internal fun FarrowingBatchComparison(facts: FarrowingLitterReadout,
    allRows: List<FarrowingRoomRow>) {
    val c = SentriTheme.colors
    val done = allRows.filter { it.finishedLitter }
    val reads = done.map { FarrowingLitterReadout.from(it, it.localRecording?.totals) }
    val measures = listOf(
        Triple(R.string.fr_recorded_alive_short, facts.bornAlive, reads.mapNotNull { it.bornAlive }),
        Triple(R.string.fr_born_dead, facts.bornDead, reads.mapNotNull { it.bornDead }),
        Triple(R.string.fr_died_after, facts.diedAfterBirth, reads.mapNotNull { it.diedAfterBirth }))
    val available = measures.mapNotNull { (label, mine, values) ->
        if (mine != null && values.size > 1) Triple(label, mine, values) else null
    }
    Column(Modifier.testTag("farrowing-against-batch"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        SentriSectionHeading(stringResource(R.string.fr_against_batch), icon = "batch",
            meta = stringResource(R.string.fr_batch_finished_count, done.size))
        SentriPanel {
            Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                if (available.isEmpty()) {
                    Text(stringResource(R.string.fr_comparison_unavailable), color = c.muted, fontSize = 13.sp)
                } else {
                    available.forEachIndexed { index, (label, mine, values) ->
                        if (index > 0) HorizontalDivider(color = c.rule)
                        BatchMeasure(stringResource(label), mine, values)
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally)) {
                        ComparisonKey(stringResource(R.string.fr_compare_sow), c.ink, dot = true)
                        ComparisonKey(stringResource(R.string.fr_compare_average), c.inkSecondary, tick = true)
                        ComparisonKey(stringResource(R.string.fr_compare_range), c.line)
                    }
                }
            }
        }
    }
}

@Composable private fun BatchMeasure(label: String, mine: Int, samples: List<Int>) {
    val c = SentriTheme.colors
    val locale = LocalConfiguration.current.locales[0]
    val lo = samples.min().toDouble(); val hi = samples.max().toDouble()
    val mean = samples.sumOf { it.toLong() }.toDouble() / samples.size
    val min = (minOf(lo, mine.toDouble()) - 2).coerceAtLeast(0.0)
    val max = maxOf(hi, mine.toDouble()) + 2
    val number = if (mean % 1.0 == 0.0) mean.toInt().toString() else String.format(locale, "%.1f", mean)
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text(label, Modifier.weight(1f), fontSize = 13.sp, fontWeight = FontWeight.Medium, color = c.ink)
            Text(stringResource(R.string.fr_batch_value, mine, number), fontFamily = SentriType.mono, fontSize = 12.sp, color = c.inkSecondary)
        }
        Canvas(Modifier.fillMaxWidth().height(26.dp)) {
            fun x(v: Double) = 5.dp.toPx() + ((v - min) / (max - min)).toFloat() * (size.width - 10.dp.toPx())
            val y = size.height / 2
            drawLine(c.rule, Offset(x(min), y), Offset(x(max), y), 5.dp.toPx())
            drawLine(c.line, Offset(x(lo), y), Offset(x(hi), y), 10.dp.toPx())
            drawLine(c.inkSecondary, Offset(x(mean), y - 11.dp.toPx()), Offset(x(mean), y - 4.dp.toPx()), 2.dp.toPx())
            drawCircle(c.ink, 4.dp.toPx(), Offset(x(mine.toDouble()), y))
        }
    }
}

@Composable internal fun ComparisonKey(label: String, color: Color, dot: Boolean = false, tick: Boolean = false,
    dashed: Boolean = false) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Canvas(Modifier.width(if (dashed) 12.dp else 8.dp).height(10.dp)) {
            when {
                dot -> drawCircle(color, 3.dp.toPx())
                tick -> drawLine(color, Offset(size.width / 2, 1.dp.toPx()), Offset(size.width / 2, size.height), 2.dp.toPx())
                dashed -> drawLine(color, Offset(0f, size.height/2), Offset(size.width, size.height/2), 1.dp.toPx(),
                    pathEffect = androidx.compose.ui.graphics.PathEffect.dashPathEffect(floatArrayOf(3.dp.toPx(), 2.dp.toPx())))
                else -> drawRoundRect(color, cornerRadius = androidx.compose.ui.geometry.CornerRadius(2.dp.toPx()))
            }
        }
        Text(label, fontSize = 10.sp, lineHeight = 13.sp, color = SentriTheme.colors.inkSecondary)
    }
}
