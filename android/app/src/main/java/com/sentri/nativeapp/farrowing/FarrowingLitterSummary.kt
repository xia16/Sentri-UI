package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.homeMillis
import com.sentri.nativeapp.network.FarmTimezone

/** Partial legacy birth totals must never turn into invented current-alive or post-birth deaths. */
internal data class FarrowingLitterReadout(val bornAlive: Int?, val bornDead: Int?, val alive: Int?,
    val diedAfterBirth: Int?, val deaths: FarrowingDeaths? = null) {
    val born: Int? get() = if (bornAlive != null && bornDead != null)
        (bornAlive.toLong() + bornDead).takeIf { it <= Int.MAX_VALUE }?.toInt() else null
    companion object {
        fun from(row: FarrowingRoomRow, totals: FarrowingLitterTotals?) = if (totals != null)
            FarrowingLitterReadout(totals.bornAlive, totals.deaths.bornDead, totals.alive, totals.deaths.diedAfterBirth, totals.deaths)
        else FarrowingLitterReadout(row.recordedBornAlive, row.recordedBornDead,
            row.knownLivePiglets?.takeIf { it <= Int.MAX_VALUE }?.toInt(), null)
    }
}

@Composable internal fun FarrowingFinishedCard(row: FarrowingRoomRow, totals: FarrowingLitterTotals?,
    timezone: String?, localFinish: PendingFarrowingFinish?, onOpen: () -> Unit, localSowDeath: Boolean = false) {
    val c = SentriTheme.colors
    val facts = remember(row, totals) { FarrowingLitterReadout.from(row, totals) }
    val locale = LocalConfiguration.current.locales[0]
    val at = localFinish?.at ?: homeMillis(if (row.sowDied) row.pig.exitAt else row.pig.result?.lastAt)
    val date = remember(at, timezone, locale) { at?.let {
        java.text.DateFormat.getDateInstance(java.text.DateFormat.MEDIUM, locale).apply {
            timeZone = FarmTimezone.zone(timezone) ?: java.util.TimeZone.getDefault()
        }.format(java.util.Date(it))
    } }
    val heading = when {
        row.sowDied || localSowDeath -> listOfNotNull(stringResource(R.string.fr_sow_died), date.takeUnless { localSowDeath && !row.sowDied }).joinToString(" · ")
        row.confirmedAbortion -> stringResource(R.string.fr_aborted)
        date != null -> stringResource(R.string.fr_finished_on, date)
        else -> stringResource(R.string.fr_finished_record)
    }
    SentriPanel(Modifier.testTag("farrowing-locked-card")) {
        Column(Modifier.fillMaxWidth().clickable(onClick = onOpen)) {
            Box(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp)) {
                FarrowingDetailsHeading(heading, if (row.sowDied || localSowDeath) c.red else c.inkSecondary)
            }
            HorizontalDivider(color = c.rule)
            Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                val ringDescription = stringResource(R.string.fr_litter_ring, facts.alive?.toString() ?: "—",
                    facts.diedAfterBirth?.toString() ?: "—", facts.bornDead?.toString() ?: "—")
                Box(Modifier.size(150.dp).testTag("farrowing-locked-ring").semantics { contentDescription = ringDescription }, contentAlignment = Alignment.Center) {
                    Canvas(Modifier.fillMaxSize()) {
                        val inset = 17.dp.toPx()
                        val arcSize = Size(size.width - inset * 2, size.height - inset * 2)
                        val stroke = Stroke(18.dp.toPx())
                        drawArc(c.well, 0f, 360f, false, Offset(inset, inset), arcSize, style = stroke)
                        if (facts.alive != null && facts.diedAfterBirth != null && facts.bornDead != null) {
                            val sum = facts.alive.toLong() + facts.diedAfterBirth + facts.bornDead
                            var start = -90f
                            if (sum > 0) listOf(facts.alive to c.green, facts.diedAfterBirth to c.neutralMark,
                                facts.bornDead to c.handle).forEach { (n, color) ->
                                val sweep = 360f * n / sum
                                if (n > 0) drawArc(color, start + 1.5f, (sweep - 3f).coerceAtLeast(0f), false,
                                    Offset(inset, inset), arcSize, style = stroke)
                                start += sweep
                            }
                        }
                    }
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(facts.alive?.toString() ?: "—", Modifier.testTag("farrowing-locked-alive"),
                            fontFamily = SentriType.mono, fontSize = 40.sp, fontWeight = FontWeight.SemiBold)
                        Text(stringResource(R.string.fr_alive_now), fontSize = 13.sp, color = c.inkSecondary)
                    }
                }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    LitterKey(R.string.fr_alive_now, facts.alive?.toString(), c.green)
                    LitterKey(R.string.fr_died_after, facts.diedAfterBirth?.toString(), c.neutralMark)
                    LitterKey(R.string.fr_born_dead, facts.bornDead?.toString(), c.handle)
                    HorizontalDivider(color = c.rule)
                    LitterKey(R.string.fr_recorded_alive_short,
                        "${facts.bornAlive ?: "—"} / ${facts.born ?: "—"}")
                }
            }
        }
    }
}

@Composable private fun LitterKey(label: Int, value: String?, marker: Color? = null) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
        if (marker != null) Box(Modifier.size(9.dp).background(marker, RoundedCornerShape(3.dp)))
        Text(stringResource(label), Modifier.weight(1f), fontSize = 13.sp, lineHeight = 17.sp, color = SentriTheme.colors.ink)
        Text(value ?: "—", fontFamily = SentriType.mono, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
    }
}

@Composable internal fun FarrowingLitterBreakdown(facts: FarrowingLitterReadout) {
    val c = SentriTheme.colors
    Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 20.dp)) {
        Row(Modifier.fillMaxWidth().height(16.dp).clip(RoundedCornerShape(8.dp)).background(c.well)
            .testTag("farrowing-litter-bar"), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
            if (facts.alive != null && facts.diedAfterBirth != null && facts.bornDead != null)
                listOf(facts.alive to c.green, facts.diedAfterBirth to c.neutralMark, facts.bornDead to c.handle)
                    .forEach { (count, color) -> if (count > 0) Box(Modifier.weight(count.toFloat()).fillMaxHeight().background(color)) }
        }
        Spacer(Modifier.height(4.dp))
        BreakdownRow(R.string.fr_alive_now, facts.alive, c.green)
        HorizontalDivider(color = c.rule)
        BreakdownRow(R.string.fr_died_after, facts.diedAfterBirth, c.neutralMark, facts.deaths?.let { deathSummary(it, false) })
        HorizontalDivider(color = c.rule)
        BreakdownRow(R.string.fr_born_dead, facts.bornDead, c.handle, facts.deaths?.let { deathSummary(it, true) })
    }
}

@Composable private fun BreakdownRow(label: Int, value: Int?, marker: Color, detail: String? = null) {
    val c = SentriTheme.colors
    Row(Modifier.fillMaxWidth().padding(vertical = 11.dp), verticalAlignment = Alignment.Top,
        horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Box(Modifier.padding(top = 5.dp).size(10.dp).background(marker, RoundedCornerShape(3.dp)))
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(stringResource(label), fontSize = 15.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold, color = c.ink)
            if (!detail.isNullOrBlank()) Text(detail, fontSize = 13.sp, color = c.inkSecondary)
        }
        Text(value?.toString() ?: "—", fontFamily = SentriType.mono, fontSize = 18.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold)
    }
}

@Composable private fun deathSummary(deaths: FarrowingDeaths, bornDead: Boolean): String? =
    FarrowingDeathCause.entries.filter { it.bornDead == bornDead && deaths.value(it) > 0 }
        .map { "${deaths.value(it)} ${stringResource(farrowingDeathLabel(it))}" }.joinToString(" · ").takeIf(String::isNotBlank)
