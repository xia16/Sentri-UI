package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

internal fun farrowingStatusLabel(status: FarrowingRoomStatus) = when (status) {
    FarrowingRoomStatus.AWAITING -> R.string.fr_awaiting; FarrowingRoomStatus.ACTIVE -> R.string.fr_active
    FarrowingRoomStatus.DONE -> R.string.fr_done; FarrowingRoomStatus.LEFT -> R.string.fr_sows_left_title
    FarrowingRoomStatus.UNKNOWN -> R.string.fr_unknown
}
internal fun farrowingPenLabel(code: String) = code.substringAfterLast('-').ifBlank { code }
internal val farrowingPenOrder = compareBy<String>(
    { farrowingPenLabel(it).dropLastWhile(Char::isDigit) },
    { farrowingPenLabel(it).takeLastWhile(Char::isDigit).toIntOrNull() ?: Int.MAX_VALUE },
    { it },
)
@Composable internal fun farrowingCode(row: FarrowingRoomRow) = row.pig.earTag?.takeIf { it.isNotBlank() }
    ?: row.pig.earNotch?.takeIf { it.isNotBlank() } ?: stringResource(R.string.inspection_no_tag)

@Composable internal fun FarrowingProgress(projection: FarrowingTaskProjection) {
    val c = SentriTheme.colors
    Row(Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)).background(c.handle), horizontalArrangement = Arrangement.spacedBy(1.dp)) {
        listOf(projection.done to c.doneMark, projection.active to c.progressMark, (projection.awaiting + projection.unknown) to c.handle)
            .forEach { (n, color) -> if (n > 0) Box(Modifier.weight(n.toFloat()).fillMaxHeight().background(color)) }
    }
}
@Composable internal fun FarrowingAnimalRow(row: FarrowingRoomRow, stamp: String?, highlightQuery: String? = null,
    pendingSowDeath: Boolean = false, modifier: Modifier = Modifier, selected: Boolean? = null,
    selectionLabel: String? = null, arriving: Boolean = false, onSelectedChange: ((Boolean) -> Unit)? = null,
    onOpen: () -> Unit) {
    val c = SentriTheme.colors
    val abortionLabel = farrowingAbortionStatusLabel(row)
    val sowDied = pendingSowDeath || row.localSowDied || row.sowDied
    Row(modifier.fillMaxWidth().then(if (arriving) Modifier.background(c.well) else Modifier),
        verticalAlignment = Alignment.CenterVertically) {
        if (selected != null && onSelectedChange != null) Checkbox(selected, onSelectedChange,
            Modifier.size(48.dp).semantics { selectionLabel?.let { contentDescription = it } },
            colors = CheckboxDefaults.colors(checkedColor = c.green, checkmarkColor = c.paper, uncheckedColor = c.muted))
        Row(Modifier.weight(1f).clickable(onClick = onOpen).padding(horizontal = 14.dp, vertical = 15.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Column(Modifier.weight(1f)) {
                Text(animalSearchMatch(farrowingCode(row), highlightQuery,
                    if (highlightQuery == null) c.ink else c.inkSecondary, c.ink), fontFamily = SentriType.mono, fontSize = 16.sp, fontWeight = FontWeight.SemiBold, color = c.ink)
                val parity = row.pig.parity?.takeIf { !sowDied && row.status == FarrowingRoomStatus.AWAITING }
                    ?.let { stringResource(R.string.fr_sow_parity, it) }
                val context = listOfNotNull(stamp, parity).joinToString(" · ")
                if (context.isNotBlank()) Text(context, Modifier.padding(top = 4.dp), fontSize = 13.sp, color = c.muted)
            }
            Column(Modifier.widthIn(max = 145.dp), horizontalAlignment = Alignment.End) {
                if (sowDied || row.confirmedAbortion) row.livePiglets?.takeIf { it > 0 }?.let {
                    Text(stringResource(R.string.fr_piglets_recorded, it), fontSize = 13.sp, color = c.inkSecondary)
                }
                else if (row.localRecording != null) Text(stringResource(R.string.fr_room_local_alive, row.localRecording.totals.alive),
                    fontSize = 16.sp, color = c.ink)
                else if (abortionLabel == null && row.status == FarrowingRoomStatus.AWAITING) Text(when (val days = row.dueInDays) {
                    null -> stringResource(R.string.fr_due_unknown)
                    0 -> stringResource(R.string.fr_due_today)
                    1 -> stringResource(R.string.fr_due_tomorrow)
                    -1 -> stringResource(R.string.fr_one_day)
                    else -> stringResource(if (days < 0) R.string.fr_overdue_days else R.string.fr_due_days, kotlin.math.abs(days))
                }, fontSize = 16.sp, color = when {
                    row.overdue -> c.red
                    (row.dueInDays ?: Int.MAX_VALUE) > 1 -> c.muted
                    else -> c.ink
                })
                else if (highlightQuery.isNullOrBlank() && row.status in setOf(FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.DONE)) {
                    Text(row.livePiglets?.let { stringResource(R.string.fr_room_local_alive, it.toInt()) } ?: "—", fontSize = 16.sp, color = c.inkSecondary)
                }
                Row(Modifier.padding(top = 3.dp), verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    if (row.overdue && abortionLabel == null && !sowDied) SentriIcon("alert", null, Modifier.size(13.dp), c.red)
                    Text(stringResource(if (sowDied) R.string.fr_sow_died else abortionLabel ?: when {
                        row.removedFromBatch -> R.string.fr_removed_from_batch
                        row.localRecording != null -> R.string.fr_active
                        row.overdue -> R.string.fr_overdue
                        row.status == FarrowingRoomStatus.AWAITING -> R.string.fr_due_status
                        else -> farrowingStatusLabel(row.status)
                    }), fontSize = 13.sp, color = when {
                        sowDied -> c.muted
                        row.abortionBlocksRecording || row.localRecording != null -> c.amber
                        row.overdue -> c.red
                        else -> c.muted
                    },
                        fontWeight = if (row.status == FarrowingRoomStatus.ACTIVE) FontWeight.SemiBold else FontWeight.Normal)
                }
            }
            if (selected == null) SentriIcon("chevron", null, Modifier.size(14.dp), c.muted)
        }
    }
}
@Composable internal fun FarrowingRoomGroup(pen: String, rows: List<FarrowingRoomRow>, total: Int, stamps: Map<String, String>,
    landing: Color?, onPen: (() -> Unit)?, pendingSowDeaths: Set<String> = emptySet(), onOpen: (String) -> Unit) {
    val c = SentriTheme.colors
    SentriPanel(Modifier.fillMaxWidth().padding(top = 12.dp)) { Column(Modifier.then(
        if (landing == c.paper) Modifier.border(2.dp, c.ink, RoundedCornerShape(SentriDimens.panelRadius)) else Modifier)) {
        Row(Modifier.fillMaxWidth().background(landing ?: c.well).then(if (onPen != null) Modifier.clickable(onClick = onPen) else Modifier)
            .heightIn(min = 48.dp).padding(horizontal = 14.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically) {
                Text(farrowingPenLabel(pen).ifBlank { stringResource(R.string.fr_no_pen) }, fontFamily = SentriType.mono,
                    fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                Text(" · " + farrowingHeadCount(total), Modifier.padding(start = 4.dp), fontSize = 12.sp, color = c.muted)
                if (onPen != null) SentriIcon("chevron", null, Modifier.padding(start = 6.dp).size(14.dp), c.muted)
            }
            if (rows.size != total) Text(stringResource(R.string.fr_filtered_shown, rows.size), fontSize = 12.sp, color = c.muted)
        }
        HorizontalDivider(Modifier.padding(horizontal = 14.dp), color = c.rule)
        rows.forEachIndexed { index, row ->
            FarrowingAnimalRow(row, stamps[row.pig.id], pendingSowDeath = row.pig.id in pendingSowDeaths) { onOpen(row.pig.id) }
            if (index < rows.lastIndex) HorizontalDivider(Modifier.padding(horizontal = 14.dp), color = c.rule)
        }
    } }
}

@Composable internal fun farrowingHeadCount(count: Int) = if (count == 1) stringResource(R.string.fr_one_sow) else stringResource(R.string.fr_heads, count)
