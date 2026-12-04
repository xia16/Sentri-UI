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
import com.sentri.nativeapp.inspection.EstrusQuickDraft
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.launch

@Composable internal fun HeatTaskOverview(task: TaskMetadata, pigs: List<EstrusPig>, local: Map<String, HeatLocalRecord>,
    units: List<Pair<String, String>>) {
    val locale = androidx.compose.ui.platform.LocalConfiguration.current.locales[0]
    val confirmed = pigs.count { it.isInEstrus == true }
    SentriPanel { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(stringResource(R.string.connected_batch, task.batch.serial), fontFamily = SentriType.sans, fontSize = 16.sp)
        Text(stringResource(R.string.ht_confirmed_progress, confirmed, pigs.size), fontFamily = SentriType.mono, fontSize = 24.sp)
        HeatProgress(pigs)
        Text(stringResource(R.string.ht_signs_count, pigs.count { it.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS && !heatInHeat(it) }), color = SentriTheme.colors.muted)
        Text(stringResource(R.string.ht_remaining, pigs.size - confirmed), color = SentriTheme.colors.muted)
    } }
    units.forEach { (id, name) ->
        val unitPigs = pigs.filter { it.location?.unitId == id }
        SentriRow(name, stringResource(R.string.ht_confirmed_progress, unitPigs.count { it.isInEstrus == true }, unitPigs.size), "grid", null)
    }
    val unplaced = pigs.count { pig -> units.none { it.first == pig.location?.unitId } }
    if (unplaced > 0) SentriRow(stringResource(R.string.ht_no_location), stringResource(R.string.ht_heads, unplaced), "alert", null)
    val config = remember(task.batch.profile) { runCatching {
        org.json.JSONObject(task.batch.profile?.encoded ?: "{}").optJSONObject("estrus_detection")
    }.getOrNull() }
    task.batch.line?.sowCapacity?.takeIf { it > 0 }?.let { capacity ->
        val percent = (confirmed * 100.0 / capacity).let { "%.0f".format(locale, it) }
        SentriRow(stringResource(R.string.ht_heat_rate), stringResource(R.string.ht_rate_value, percent, capacity), null, null)
    }
    config?.optDouble("kpi_estrus_rate", Double.NaN)?.takeIf { it.isFinite() && it in 0.0..1.0 }?.let { value ->
        SentriRow(stringResource(R.string.ht_rate_target), "%.0f%%".format(locale, value * 100), null, null)
    }
    task.plan?.durationDays?.let { SentriRow(stringResource(R.string.ht_duration), stringResource(R.string.ht_days, it), null, null) }
    config?.optInt("estrus_daily_times", 0)?.takeIf { it > 0 }?.let { times ->
        SentriRow(stringResource(R.string.ht_cadence), stringResource(R.string.ht_daily_times, times), null, null)
    }
    if (local.isNotEmpty()) Text(stringResource(R.string.ht_local_count, local.size), color = SentriTheme.colors.amber)
}

@Composable internal fun HeatBulkSheet(targets: List<EstrusPig>, initialChoice: EstrusStatus?, onClose: () -> Unit,
    onSave: suspend (List<EstrusPig>, EstrusQuickDraft) -> List<String>) {
    val original = remember { targets }
    var remaining by remember { mutableStateOf(original) }
    var choice by remember { mutableStateOf(initialChoice) }
    var busy by remember { mutableStateOf(false) }
    var completed by remember { mutableStateOf<Int?>(null) }
    val scope = rememberCoroutineScope()
    fun save() {
        val value = choice ?: return
        if (busy || remaining.isEmpty()) return
        busy = true
        scope.launch {
            try {
                val failed = onSave(remaining, EstrusQuickDraft(value, confirm = value == EstrusStatus.IN_ESTRUS))
                completed = (completed ?: 0) + remaining.size - failed.size
                remaining = remaining.filter { it.id in failed }
            } finally { busy = false }
        }
    }
    SentriSheet(stringResource(R.string.ht_record_heat), stringResource(R.string.home_back), stringResource(R.string.home_close), onClose,
        containerColor = SentriTheme.colors.background, footerContent = { close ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.home_back), close, Modifier.weight(1f), primary = false, leadingIcon = "back")
                if (remaining.isNotEmpty()) SentriButton(stringResource(if (busy) R.string.ht_saving else if (choice == EstrusStatus.IN_ESTRUS) R.string.ht_confirm_heat else R.string.ht_save_observation),
                    ::save, Modifier.weight(1.5f), enabled = choice != null && !busy)
            }
        }) {
        SentriPanel { Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(stringResource(R.string.ht_selected, original.size), fontSize = 16.sp)
            Text(original.joinToString(" · ") { it.earTag ?: it.earNotch ?: "—" }, fontFamily = SentriType.mono, fontSize = 13.sp, color = SentriTheme.colors.muted)
        } }
        if (completed != null) {
            Text(stringResource(R.string.ht_saved_count, completed ?: 0), color = SentriTheme.colors.green)
            if (remaining.isNotEmpty()) Text(stringResource(R.string.ht_failed_count, remaining.size), color = SentriTheme.colors.red)
        }
        if (remaining.isNotEmpty()) HeatOutcomeChoices(choice, !busy && completed == null) { choice = it }
    }
}
