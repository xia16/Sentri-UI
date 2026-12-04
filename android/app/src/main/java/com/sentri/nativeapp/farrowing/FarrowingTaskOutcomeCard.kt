package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

@Composable internal fun FarrowingOutcomeLine(outcomes: FarrowingTaskOutcomes): String? {
    val parts = listOf(R.string.fr_task_finished_farrowing to outcomes.finished,
        R.string.fr_sow_deaths to outcomes.sowDeaths)
        .filter { (it.second ?: 0) > 0 }.map { (label, count) ->
            stringResource(R.string.fr_outcome_count, count!!, stringResource(label))
        }
    return parts.takeIf { it.isNotEmpty() }?.joinToString(" · ")
}

@Composable internal fun FarrowingLeftOutcomeLine(outcomes: FarrowingTaskOutcomes): String? {
    val parts = listOf(R.string.fr_outcome_aborted to outcomes.aborted,
        R.string.fr_outcome_not_in_pig to outcomes.notInPig,
        R.string.fr_outcome_removed_earlier to outcomes.removedEarlier,
        R.string.fr_outcome_left_unknown to outcomes.unclassifiedLeft)
        .filter { (it.second ?: 0) > 0 }.map { (label, count) ->
            stringResource(R.string.fr_outcome_count, count!!, stringResource(label))
        }
    return parts.takeIf { it.isNotEmpty() }?.joinToString(" · ")
}

@Composable internal fun FarrowingTaskOutcomeCard(outcomes: FarrowingTaskOutcomes) {
    val c = SentriTheme.colors
    SentriSectionHeading(stringResource(R.string.fr_task_outcomes), icon = "record", meta = farrowingHeadCount(outcomes.total))
    SentriPanel(Modifier.testTag("farrowing-task-outcomes")) {
        Column {
            val rows = buildList {
                add(R.string.fr_task_finished_farrowing to outcomes.finished)
                add(R.string.fr_outcome_removed_end to outcomes.removedAtEnd)
                if (outcomes.removedEarlier == null || outcomes.removedEarlier > 0) add(R.string.fr_outcome_removed_earlier to outcomes.removedEarlier)
                if (outcomes.aborted == null || outcomes.aborted > 0) add(R.string.fr_outcome_aborted to outcomes.aborted)
                if (outcomes.notInPig == null || outcomes.notInPig > 0) add(R.string.fr_outcome_not_in_pig to outcomes.notInPig)
                if (outcomes.sowDeaths > 0) add(R.string.fr_sow_deaths to outcomes.sowDeaths)
                if (outcomes.unclassifiedLeft > 0) add(R.string.fr_outcome_left_unknown to outcomes.unclassifiedLeft)
                if (outcomes.unclassified > 0) add(R.string.fr_task_unclassified to outcomes.unclassified)
            }
            rows.forEachIndexed { index, (label, count) ->
                if (index > 0) HorizontalDivider(Modifier.padding(horizontal = 16.dp), color = c.rule)
                Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 13.dp), verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(stringResource(label), Modifier.weight(1f), fontSize = 13.sp, color = c.ink)
                    Text(count?.toString() ?: "—", fontFamily = SentriType.mono, fontSize = 16.sp, color = c.ink)
                }
            }
        }
    }
}
