package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.HomeUnitPenRoster
import com.sentri.nativeapp.home.penMapRoom
import com.sentri.nativeapp.health.ConditionCare
import com.sentri.nativeapp.pigs.*

@Composable internal fun InspectionPenMapSheet(roster: CachedResult<HomeUnitPenRoster>?, loading: Boolean, failed: Boolean,
    shown: Map<String, List<PigProfile>>, filtered: Boolean, care: Map<String, VerifyPig>, current: String?,
    onBack: () -> Unit, onRetry: () -> Unit, onChoose: (String) -> Unit,
    peekRow: @Composable (PigProfile) -> Unit) {
    val c = SentriTheme.colors
    val room = remember(roster, shown, filtered, care) {
        val levels = shown.filterValues { it.isNotEmpty() }.mapValues { (_, pigs) ->
            if (pigs.any { inspectionMapNeedsYou(it, care) })
                PenMapLevel.NEEDS_YOU else PenMapLevel.PLAIN
        }
        roster?.value?.penMapRoom(levels, emptyPensEnterable = true, extraCodes = shown.keys.toList())
    }
    val needs = room?.pens?.count { it.level == PenMapLevel.NEEDS_YOU } ?: 0
    val currentId = room?.pens?.firstOrNull { it.destination == current }?.id
    SentriPenMapSheet(stringResource(R.string.inspection_go_to_pen), room, currentId,
        onBack, { it.destination?.let(onChoose) }, loading, failed, onRetry,
        needsLabel = stringResource(if (needs == 1) R.string.pen_map_needs_one else R.string.pen_map_needs_many, needs)) { pen ->
        val pigs = shown[pen.destination].orEmpty()
        val occupied = roster?.value?.pens?.firstOrNull { it.code == pen.destination }?.pigs ?: pigs.size
        Text(pen.code + " · " + stringResource(R.string.inspection_pen_map_pigs, occupied),
            fontFamily = SentriType.mono, fontSize = 15.sp, color = c.ink)
        pigs.sortedByDescending { inspectionMapNeedsYou(it, care) }.take(4).forEach { peekRow(it) }
        if (pigs.size > 4) Text(stringResource(R.string.pen_map_more, pigs.size - 4),
            Modifier.padding(top = 6.dp), color = c.muted, fontSize = 13.sp)
    }
}

private fun inspectionMapNeedsYou(pig: PigProfile, care: Map<String, VerifyPig>): Boolean =
    activeConditions(pig)?.any { it.care in setOf(ConditionCare.TREAT_IN_PLACE, ConditionCare.MOVE_TO_HOSPITAL_PEN) }
        ?: (pig.health?.triage in setOf("Emergency", "Priority") ||
            care[pig.id]?.findings?.any { it.care in setOf("treat", "hospital") } == true)
