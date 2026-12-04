package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

/** Shared by task overview, pre-end review and the frozen receipt. */
@Composable internal fun FarrowingTaskPerformanceCard(facts: FarrowingTaskPerformance) {
    val c = SentriTheme.colors
    val formatter = java.text.NumberFormat.getNumberInstance(LocalConfiguration.current.locales[0]).apply {
        minimumFractionDigits = 1; maximumFractionDigits = 1
    }
    fun one(value: Double?) = value?.let(formatter::format) ?: "—"
    fun perLitter(value: Long?) = value?.takeIf { facts.litters > 0 }?.toDouble()?.div(facts.litters)
    fun percent(value: Long?) = value?.takeIf { (facts.born ?: 0) > 0 }?.let { one(100.0 * it / facts.born!!) + "%" } ?: "—"
    fun share(value: Long?) = value?.takeIf { (facts.born ?: 0) > 0 }?.let {
        kotlin.math.round(100.0 * it / facts.born!!).toInt().toString() + "%"
    } ?: "—"
    val bornPerLitter = perLitter(facts.bornAlive)
    val below = facts.target != null && bornPerLitter != null && bornPerLitter < facts.target.toDouble()
    val deadColors = listOf(c.inkSecondary, c.handle, c.rule)
    SentriSectionHeading(stringResource(R.string.fr_end_metrics), icon = "chart",
        meta = stringResource(R.string.fr_end_finished_litters, facts.litters))
    SentriPanel(Modifier.testTag("farrowing-task-performance")) {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    PerformanceLabel(stringResource(R.string.fr_end_born_alive_per_litter))
                    PerformanceNumber(one(bornPerLitter))
                    val targetText = when {
                        facts.target == null -> stringResource(R.string.fr_perf_target_unknown)
                        bornPerLitter == null -> stringResource(R.string.fr_perf_target, facts.target.stripTrailingZeros().toPlainString())
                        else -> stringResource(if (below) R.string.fr_perf_below_target else R.string.fr_perf_on_target,
                            facts.target.stripTrailingZeros().toPlainString())
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        if (facts.target != null && bornPerLitter != null) SentriIcon(if (below) "alert" else "check", null,
                            Modifier.size(12.dp), if (below) c.amber else c.green)
                        Text(targetText, fontSize = 11.sp, color = if (facts.target == null) c.muted else if (below) c.amber else c.green)
                    }
                }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    PerformanceLabel(stringResource(R.string.fr_end_stillborn_rate))
                    PerformanceNumber(percent(facts.stillborn))
                    Text(stringResource(R.string.fr_perf_mummified_rate, percent(facts.mummified)), fontSize = 11.sp, color = c.muted)
                }
            }
            if (facts.litters > 0) {
                HorizontalDivider(color = c.rule)
                Column(verticalArrangement = Arrangement.spacedBy(11.dp)) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text(stringResource(R.string.fr_perf_piglets_born, facts.born?.toString() ?: "—"), Modifier.weight(1f),
                            fontSize = 12.sp, color = c.muted)
                        Text(stringResource(R.string.fr_perf_per_litter, one(perLitter(facts.born))), fontSize = 12.sp, color = c.ink)
                    }
                    Row(Modifier.fillMaxWidth().height(10.dp).clip(RoundedCornerShape(5.dp)).background(c.well),
                        horizontalArrangement = Arrangement.spacedBy(1.dp)) {
                        if (facts.balanced && facts.born!! > 0) listOf(facts.aliveNow!!, facts.diedAfterBirth!!, facts.bornDead!!)
                            .forEachIndexed { index, n -> if (n > 0) Box(Modifier.weight(n.toFloat()).fillMaxHeight().background(deadColors[index])) }
                    }
                    val causes = facts.afterBirthCauses?.entries?.filter { it.value > 0 }?.sortedByDescending { it.value }?.map {
                        stringResource(R.string.fr_perf_cause_count, it.value.toString(), stringResource(it.key.performanceLabel()))
                    }?.joinToString(" · ")
                    PerformancePart(R.string.fr_alive_now, facts.aliveNow, share(facts.aliveNow), deadColors[0])
                    HorizontalDivider(color = c.rule)
                    PerformancePart(R.string.fr_died_after, facts.diedAfterBirth, share(facts.diedAfterBirth), deadColors[1], causes)
                    HorizontalDivider(color = c.rule)
                    val bornDeadDetail = if (facts.stillborn != null && facts.mummified != null)
                        stringResource(R.string.fr_perf_born_dead_detail, facts.stillborn.toString(), facts.mummified.toString()) else null
                    PerformancePart(R.string.fr_born_dead, facts.bornDead, share(facts.bornDead), deadColors[2], bornDeadDetail)
                }
                HorizontalDivider(color = c.rule)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    PerformanceFact(R.string.fr_perf_alive_per_litter, one(perLitter(facts.aliveNow)), Modifier.weight(1f))
                    PerformanceFact(R.string.fr_assisted, facts.assisted?.let { stringResource(R.string.fr_perf_assisted_of, it, facts.litters) } ?: "—",
                        Modifier.weight(1f))
                    PerformanceFact(R.string.fr_perf_weight_per_litter,
                        facts.weightPerLitterKg?.let { one(it.toDouble()) + " kg" } ?: "—", Modifier.weight(1f))
                }
            }
        }
    }
}

@Composable private fun PerformanceLabel(text: String) {
    Text(text, fontSize = 11.sp, lineHeight = 16.sp, color = SentriTheme.colors.muted)
}
@Composable private fun PerformanceNumber(text: String) {
    Text(text, fontFamily = SentriType.mono, fontSize = 28.sp, lineHeight = 34.sp, color = SentriTheme.colors.ink)
}
@Composable private fun PerformanceFact(label: Int, value: String, modifier: Modifier) {
    Column(modifier, verticalArrangement = Arrangement.spacedBy(5.dp)) {
        PerformanceLabel(stringResource(label))
        Text(value, fontFamily = SentriType.mono, fontSize = 13.sp, color = SentriTheme.colors.ink)
    }
}
@Composable private fun PerformancePart(label: Int, value: Long?, percent: String, fill: androidx.compose.ui.graphics.Color, detail: String? = null) {
    val c = SentriTheme.colors
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(9.dp)) {
            Box(Modifier.size(6.dp).background(fill, CircleShape))
            Text(stringResource(label), Modifier.weight(1f), fontSize = 12.sp, color = c.ink)
            Text(value?.toString() ?: "—", fontFamily = SentriType.mono, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            Text(percent, Modifier.width(38.dp), fontSize = 11.sp, color = c.muted, textAlign = androidx.compose.ui.text.style.TextAlign.End)
        }
        detail?.takeIf(String::isNotBlank)?.let { Text(it, Modifier.padding(start = 15.dp), fontSize = 11.sp, lineHeight = 16.sp, color = c.muted) }
    }
}
private fun FarrowingDeathCause.performanceLabel() = when (this) {
    FarrowingDeathCause.STILLBORN -> R.string.fr_dead_stillborn
    FarrowingDeathCause.MUMMIFIED -> R.string.fr_dead_mummified
    FarrowingDeathCause.CRUSHED -> R.string.fr_dead_crushed
    FarrowingDeathCause.SCOURS -> R.string.fr_dead_scours
    FarrowingDeathCause.STARVED -> R.string.fr_dead_starved
    FarrowingDeathCause.PUT_DOWN -> R.string.fr_dead_put_down
    FarrowingDeathCause.OTHER -> R.string.fr_dead_other
}
