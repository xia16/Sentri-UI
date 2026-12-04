package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

@Composable internal fun FarrowingTaskDeathReview(row: FarrowingRoomRow, facts: FarrowingTaskDeathFacts, onOpen: () -> Unit) {
    val c = SentriTheme.colors
    SentriPanel {
        Column {
            Row(Modifier.fillMaxWidth().clickable(onClick = onOpen).padding(14.dp), verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(farrowingCode(row), fontFamily = SentriType.mono, fontSize = 15.sp, color = c.ink)
                    Text(row.pig.location.penLocation?.let(::farrowingPenLabel) ?: "—", fontSize = 12.sp, color = c.muted)
                }
                Text(stringResource(when (facts.timing) {
                    FarrowingDeathTiming.BEFORE -> R.string.fr_death_before_farrowing
                    FarrowingDeathTiming.DURING -> R.string.fr_death_during_farrowing
                    FarrowingDeathTiming.AFTER -> R.string.fr_death_after_farrowing
                    FarrowingDeathTiming.UNKNOWN -> R.string.fr_death_timing_unknown
                }), fontSize = 11.sp, color = c.muted)
                SentriIcon("chevron", null, Modifier.size(14.dp), c.muted)
            }
            if ((facts.born ?: 0) > 0) {
                HorizontalDivider(color = c.rule)
                Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(stringResource(if (facts.includedInMetrics) R.string.fr_finished_litter else R.string.fr_recorded_litter), fontSize = 12.sp)
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(R.string.fr_born to facts.born, R.string.fr_alive_now to facts.alive, R.string.fr_dead_total to facts.deaths)
                            .forEach { (label, value) -> Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(stringResource(label), fontSize = 11.sp, color = c.muted)
                                Text(value?.toString() ?: "—", fontSize = 16.sp, fontFamily = SentriType.mono)
                            } }
                    }
                    Text(stringResource(if (facts.includedInMetrics) R.string.fr_death_kpi_included else R.string.fr_death_kpi_excluded),
                        fontSize = 11.sp, lineHeight = 16.sp, color = c.muted)
                }
            }
        }
    }
}
