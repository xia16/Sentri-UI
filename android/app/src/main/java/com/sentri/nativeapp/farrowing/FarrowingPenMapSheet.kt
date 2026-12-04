package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.HomeUnitPenRoster
import com.sentri.nativeapp.home.penMapRoom

@Composable internal fun FarrowingPenMapSheet(roster: HomeUnitPenRoster?, failed: Boolean,
    all: List<FarrowingRoomRow>, shown: List<FarrowingRoomRow>, current: String?,
    onBack: () -> Unit, onRetry: () -> Unit, onChoose: (String, Color) -> Unit) {
    val c = SentriTheme.colors
    val members = remember(shown) { shown.groupBy { it.pig.location.penLocation.orEmpty() } }
    val room = remember(roster, all, members) {
        val levels = all.groupBy { it.pig.location.penLocation.orEmpty() }.mapValues { (code, _) ->
            val pigs = members[code].orEmpty()
            when {
                pigs.any { it.overdue && !it.localSowDied && !it.abortionBlocksRecording } -> PenMapLevel.NEEDS_YOU
                pigs.any { it.roomStatus == FarrowingRoomStatus.ACTIVE } -> PenMapLevel.IN_PROGRESS
                pigs.isNotEmpty() -> PenMapLevel.PLAIN
                else -> PenMapLevel.HIDDEN
            }
        }
        roster?.penMapRoom(levels, extraCodes = levels.keys.toList())
    }
    val needs = room?.pens?.count { it.level == PenMapLevel.NEEDS_YOU } ?: 0
    val live = room?.pens?.count { it.level == PenMapLevel.IN_PROGRESS } ?: 0
    SentriPenMapSheet(stringResource(R.string.fr_map), room, room?.pens?.firstOrNull { it.destination == current }?.id,
        onBack, { pen -> pen.destination?.let { onChoose(it, penMapFill(pen.level, c)) } },
        loading = roster == null && !failed, failed = failed, onRetry = onRetry,
        needsLabel = stringResource(R.string.fr_map_needs_attention, needs),
        progressLabel = stringResource(R.string.fr_map_farrowing, live), tagPrefix = "farrowing-map-pen:") { pen ->
        val pigs = members[pen.destination].orEmpty().sortedByDescending { it.overdue }
        Text(pen.code + " · " + farrowingHeadCount(pigs.size), fontFamily = SentriType.mono, fontSize = 15.sp, color = c.ink)
        pigs.take(4).forEach { row -> Row(Modifier.fillMaxWidth().padding(top = 9.dp)) {
            Text(farrowingCode(row), Modifier.weight(1f), fontFamily = SentriType.mono, fontSize = 14.sp, color = c.ink)
            val status = when {
                row.sowDied || row.localSowDied -> R.string.fr_sow_died
                row.removedFromBatch -> R.string.fr_removed_from_batch
                row.overdue && !row.abortionBlocksRecording -> R.string.fr_overdue
                else -> farrowingAbortionStatusLabel(row) ?: farrowingStatusLabel(row.roomStatus)
            }
            val live = row.livePiglets?.takeIf { row.roomStatus in setOf(FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.DONE) && !row.removedFromBatch }
            val label = listOfNotNull(live?.let { stringResource(R.string.fr_piglets_recorded, it) }, stringResource(status)).joinToString(" · ")
            Text(label, color = if (status == R.string.fr_overdue) c.amber else c.muted, fontSize = 13.sp)
        } }
        if (pigs.size > 4) Text(stringResource(R.string.pen_map_more, pigs.size - 4),
            Modifier.padding(top = 6.dp), color = c.muted, fontSize = 13.sp)
    }
}
