package com.sentri.nativeapp.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.*

/** Confirmed, signs and waiting are disjoint. Only the server confirmation fills the green part. */
@Composable internal fun HeatProgress(pigs: List<EstrusPig>, modifier: Modifier = Modifier) {
    val c = SentriTheme.colors
    val confirmed = pigs.count { it.isInEstrus == true }
    val observed = pigs.count { it.isInEstrus != true && it.checkStatus in setOf(EstrusStatus.SIGNS_OF_ESTRUS, EstrusStatus.IN_ESTRUS) }
    val waiting = pigs.size - confirmed - observed
    Row(modifier.fillMaxWidth().height(5.dp).background(c.well, RoundedCornerShape(4.dp)), horizontalArrangement = Arrangement.spacedBy(1.dp)) {
        listOf(confirmed to c.green, observed to c.amber, waiting to c.line).forEach { (count, color) ->
            if (count > 0) Box(Modifier.weight(count.toFloat()).fillMaxHeight().background(color))
        }
    }
}

@Composable internal fun HeatPigRow(pig: EstrusPig, selected: Boolean, writable: Boolean,
    localStatus: CommandStatus?, facts: HeatRowFacts?, onSelect: () -> Unit, onOpen: () -> Unit) {
    val c = SentriTheme.colors
    val failed = localStatus in setOf(CommandStatus.FAILED, CommandStatus.CONFLICTED, CommandStatus.UNCERTAIN)
    val queued = localStatus != null && localStatus != CommandStatus.SYNCED
    val status = when {
        failed -> R.string.ht_needs_review
        queued && pig.checkStatus == EstrusStatus.IN_ESTRUS -> R.string.ht_heat_pending
        queued -> R.string.ht_local
        pig.isInEstrus == true -> R.string.ht_confirmed
        pig.checkStatus == EstrusStatus.IN_ESTRUS -> R.string.ht_in_heat
        pig.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS -> R.string.ht_signs
        else -> R.string.ht_waiting
    }
    val color = when { failed -> c.red; queued || pig.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS -> c.amber
        heatInHeat(pig) -> c.green; else -> c.muted }
    Row(Modifier.fillMaxWidth().background(c.paper), verticalAlignment = Alignment.CenterVertically) {
        if (writable && pig.isInEstrus != true) Checkbox(selected, { onSelect() }, Modifier.size(44.dp), colors = CheckboxDefaults.colors(checkedColor = androidx.compose.ui.graphics.Color(0xFF258048), checkmarkColor = c.paper))
        Row(Modifier.weight(1f).clickable(onClick = onOpen).padding(horizontal = 12.dp, vertical = 16.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Column(Modifier.weight(1f)) {
                Text(heatPigCode(pig), fontFamily = SentriType.mono, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Text(facts?.stamp
                    ?: stringResource(R.string.ht_no_record), Modifier.padding(top = 5.dp), fontSize = 12.sp, color = c.muted)
            }
            Column(Modifier.widthIn(max = 128.dp), horizontalAlignment = Alignment.End) {
                if (!heatInHeat(pig)) Text(when {
                    facts?.expected == null -> "—"
                    facts.expected <= 0 -> stringResource(R.string.ht_due)
                    else -> stringResource(R.string.ht_in_days, facts.expected)
                }, fontFamily = SentriType.sans, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = c.ink)
                Text(stringResource(status), Modifier.padding(top = 4.dp), fontSize = 12.sp, color = color)
            }
            SentriIcon("chevron", null, Modifier.size(14.dp), c.muted)
        }
    }
}

@Composable internal fun HeatTaskDock(selected: Int, onSelection: () -> Unit, onClear: () -> Unit,
    onMap: () -> Unit, onSearch: () -> Unit, onScan: () -> Unit, onActions: () -> Unit, showMap: Boolean = true) {
    val c = SentriTheme.colors
    Column(Modifier.fillMaxWidth().background(c.paper)) {
        HorizontalDivider(color = c.line)
        if (selected > 0) Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            TextButton(onSelection) { Text(stringResource(R.string.ht_selected, selected) + "  ›", color = c.ink, fontSize = 13.sp) }
            Spacer(Modifier.weight(1f))
            TextButton(onClear) { Text(stringResource(R.string.ht_clear), color = c.muted, fontSize = 13.sp) }
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            if (showMap) SentriButton(stringResource(R.string.ht_pen_map), onMap, Modifier.weight(1f), primary = false, leadingIcon = "grid")
            SentriButton(stringResource(R.string.ht_scan), onScan, leadingIcon = "scan")
            SentriIconButton("search", stringResource(R.string.ht_find), onSearch)
            SentriIconButton("more", stringResource(R.string.ht_actions), onActions)
        }
    }
}
