package com.sentri.nativeapp.home

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.*

internal data class HeatFilter(val time: String = "all", val observation: String = "all") {
    val count get() = (if (time != "all") 1 else 0) + (if (observation != "all") 1 else 0)
    fun matches(pig: EstrusPig, expected: Int?): Boolean =
        (time == "all" || !heatInHeat(pig) && when (time) {
            "due" -> expected != null && expected <= 0
            "future" -> expected != null && expected > 0
            else -> expected == null
        }) && when (observation) {
            "signs" -> pig.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS && !heatInHeat(pig)
            "none" -> pig.checkStatus == null
            "observed" -> pig.isInEstrus != true && pig.checkStatus == EstrusStatus.IN_ESTRUS
            "confirmed" -> pig.isInEstrus == true
            else -> true
        }
}

@Composable internal fun HeatFilterSheet(applied: HeatFilter, pigs: List<EstrusPig>, lens: String,
    facts: Map<String, HeatRowFacts>?, onClose: () -> Unit, onApply: (HeatFilter) -> Unit) {
    var draft by remember { mutableStateOf(applied) }
    var picker by remember { mutableStateOf<String?>(null) }
    val count = pigs.count { heatMatchesWithForecast(it, lens, "all", "", facts?.get(it.id)?.expected) && draft.matches(it, facts?.get(it.id)?.expected) }
    SentriSheet(stringResource(R.string.ht_filter), stringResource(R.string.home_back), stringResource(R.string.home_close), onClose,
        headerAction = { if (draft.count > 0) TextButton({ draft = HeatFilter() }) { Text(stringResource(R.string.inspection_filter_reset), color = SentriTheme.colors.ink) } },
        footerContent = { close -> Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SentriButton(stringResource(R.string.home_back), close, Modifier.weight(1f), primary = false, leadingIcon = "back")
            SentriButton(stringResource(R.string.inspection_filter_show_count, count), { onApply(draft) }, Modifier.weight(1f), enabled = facts != null)
        } }) {
        Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
            SentriPickerField(stringResource(R.string.ht_expected_filter), stringResource(heatFilterLabel(draft.time)), { picker = "time" })
            SentriPickerField(stringResource(R.string.ht_observation_filter), stringResource(heatObservationLabel(draft.observation)), { picker = "observation" })
        }
    }
    if (picker != null) SentriSheet(stringResource(if (picker == "time") R.string.ht_expected_filter else R.string.ht_observation_filter),
        stringResource(R.string.home_back), stringResource(R.string.home_close), { picker = null }) {
        val options = if (picker == "time") listOf("all", "due", "future", "unknown") else listOf("all", "none", "signs", "observed", "confirmed")
        SentriPanel { Column { options.forEach { value ->
            SentriRow(stringResource(if (picker == "time") heatFilterLabel(value) else heatObservationLabel(value)), null, null,
                { draft = if (picker == "time") draft.copy(time = value) else draft.copy(observation = value); picker = null },
                selected = value == if (picker == "time") draft.time else draft.observation)
        } } }
    }
}

internal fun heatObservationLabel(value: String) = when (value) {
    "none" -> R.string.ht_no_record
    "signs" -> R.string.ht_signs
    "observed" -> R.string.ht_observed_heat
    "confirmed" -> R.string.ht_confirmed
    else -> R.string.ht_all
}
