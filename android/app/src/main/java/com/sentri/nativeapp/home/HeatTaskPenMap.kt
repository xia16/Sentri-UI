package com.sentri.nativeapp.home

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.EstrusPig
import com.sentri.nativeapp.production.EstrusStatus

@Composable internal fun HeatTaskPenMap(roster: HomeUnitPenRoster?, pigs: List<EstrusPig>,
    shown: List<EstrusPig>, current: String?, failed: Boolean,
    onRetry: () -> Unit, onBack: () -> Unit, onChoose: (String) -> Unit) {
    val c = SentriTheme.colors
    val members = remember(shown) { shown.groupBy { it.location?.penLocation.orEmpty() } }
    val room = remember(roster, pigs, members) {
        val levels = pigs.groupBy { it.location?.penLocation.orEmpty() }.mapValues { (code, _) ->
            val group = members[code].orEmpty()
            when {
                group.any { it.isInEstrus != true && it.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS } -> PenMapLevel.NEEDS_YOU
                group.isNotEmpty() -> PenMapLevel.PLAIN
                else -> PenMapLevel.HIDDEN
            }
        }
        roster?.penMapRoom(levels, extraCodes = levels.keys.toList())
    }
    val needs = room?.pens?.count { it.level == PenMapLevel.NEEDS_YOU } ?: 0
    SentriPenMapSheet(stringResource(R.string.ht_pen_map), room, room?.pens?.firstOrNull { it.destination == current }?.id,
        onBack, { it.destination?.let(onChoose) }, loading = roster == null && !failed, failed = failed, onRetry = onRetry,
        needsLabel = stringResource(R.string.pen_map_signs, needs), tagPrefix = "heat-map-pen:") { pen ->
        val group = members[pen.destination].orEmpty()
        Text(pen.code + " · " + stringResource(R.string.ht_heads, group.size), fontFamily = SentriType.mono, fontSize = 15.sp, color = c.ink)
        group.sortedByDescending { it.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS }.take(4).forEach { pig ->
            Row(Modifier.fillMaxWidth().padding(top = 9.dp)) {
                Text(pig.earTag.orEmpty().ifBlank { pig.id }, Modifier.weight(1f), fontFamily = SentriType.mono, fontSize = 14.sp, color = c.ink)
                Text(stringResource(when {
                    pig.isInEstrus == true -> R.string.ht_confirmed
                    pig.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS -> R.string.ht_signs
                    else -> R.string.ht_waiting
                }), fontSize = 13.sp, color = c.muted)
            }
        }
        if (group.size > 4) Text(stringResource(R.string.pen_map_more, group.size - 4), color = c.muted, fontSize = 13.sp)
    }
}
