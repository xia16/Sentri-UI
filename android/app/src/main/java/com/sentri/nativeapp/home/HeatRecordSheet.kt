package com.sentri.nativeapp.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable internal fun HeatOutcomeChoices(choice: EstrusStatus?, enabled: Boolean, onChoose: (EstrusStatus) -> Unit) {
    val c = SentriTheme.colors
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        listOf(EstrusStatus.SIGNS_OF_ESTRUS, EstrusStatus.IN_ESTRUS).forEach { value ->
            val active = value == choice
            Surface(onClick = { onChoose(value) }, enabled = enabled, shape = RoundedCornerShape(14.dp),
                color = c.paper, border = BorderStroke(1.dp, if (active) c.ink else c.line)) {
                Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Surface(shape = RoundedCornerShape(10.dp), color = c.well) {
                        Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) { SentriIcon("heat", null, Modifier.size(22.dp), if (value == EstrusStatus.IN_ESTRUS) c.green else c.amber) }
                    }
                    Column(Modifier.weight(1f)) {
                        Text(stringResource(if (value == EstrusStatus.IN_ESTRUS) R.string.ht_in_heat else R.string.ht_signs),
                            fontFamily = SentriType.sans, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                        Text(stringResource(if (value == EstrusStatus.IN_ESTRUS) R.string.ht_confirm_heat else R.string.ht_save_observation),
                            Modifier.padding(top = 4.dp), fontSize = 12.sp, color = c.muted)
                    }
                    RadioButton(active, null, enabled = enabled, modifier = Modifier.size(24.dp), colors = RadioButtonDefaults.colors(selectedColor = c.ink))
                }
            }
        }
    }
}

@Composable internal fun HeatPigSheet(pig: EstrusPig, facts: HeatRowFacts?, writable: Boolean,
    model: HomeEstrusDetailViewModel?, task: TaskMetadata, onClose: () -> Unit, onNext: (() -> Unit)?) {
    val c = SentriTheme.colors
    var choice by remember(pig.id) { mutableStateOf<EstrusStatus?>(null) }
    var loaded by remember(pig.id) { mutableStateOf(model == null || pig.isInEstrus == true) }
    var initialFailed by remember(pig.id) { mutableStateOf(false) }
    var busy by remember(pig.id) { mutableStateOf(false) }
    var error by remember(pig.id) { mutableStateOf(false) }
    var record by remember(pig.id) { mutableStateOf<EstrusQuickState?>(null) }
    var didSave by remember(pig.id) { mutableStateOf(false) }
    var recovering by remember(pig.id) { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(pig.id, model) {
        if (model != null) {
            try {
                record = model.loadPig(pig.id)
                if (record?.result?.status == CommandStatus.QUEUED) {
                    choice = record?.draft?.status?.takeIf { it != EstrusStatus.NOT_IN_ESTRUS }
                }
            }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { initialFailed = true }
            finally { loaded = true }
            while (true) {
                delay(3000)
                if (!busy) try { record = model.loadPig(pig.id) }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { /* Keep the last known command state. */ }
            }
        }
    }
    val status = record?.result?.status
    val blocked = status in setOf(CommandStatus.UNCERTAIN, CommandStatus.FAILED, CommandStatus.CONFLICTED)
    val confirmed = pig.isInEstrus == true || record?.confirmed == true
    val editable = writable && loaded && !initialFailed && !confirmed && !blocked && !busy
    val saved = didSave && status in setOf(CommandStatus.QUEUED, CommandStatus.SYNCED)
    SentriSheet(stringResource(if (confirmed) R.string.ht_in_heat else R.string.ht_record_heat),
        stringResource(R.string.home_back), stringResource(R.string.home_close), onClose,
        containerColor = c.background, footerContent = { close ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.home_back), close, Modifier.weight(1f), primary = false, leadingIcon = "back")
                if (saved && onNext != null) SentriButton(stringResource(R.string.ht_next_pig), onNext, Modifier.weight(1f))
                else if (!confirmed && writable) SentriButton(stringResource(if (busy) R.string.ht_saving else if (choice == EstrusStatus.IN_ESTRUS) R.string.ht_confirm_heat else R.string.ht_save_observation), {
                    val value = choice
                    if (value != null && model != null && editable) {
                        busy = true; error = false
                        scope.launch {
                            try {
                                val result = model.savePig(task, pig.id, EstrusQuickDraft(value, confirm = value == EstrusStatus.IN_ESTRUS))
                                record = EstrusQuickState(EstrusQuickDraft(value, confirm = value == EstrusStatus.IN_ESTRUS), value == EstrusStatus.IN_ESTRUS, result)
                                didSave = true
                            } catch (cancelled: CancellationException) { throw cancelled }
                            catch (_: Exception) { error = true }
                            finally { busy = false }
                        }
                    }
                }, Modifier.weight(1.5f), enabled = editable && choice != null)
            }
        }) {
        SentriPanel { Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Surface(shape = RoundedCornerShape(10.dp), color = c.well) { Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) { SentriIcon("tag", null, Modifier.size(20.dp), c.muted) } }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(heatPigCode(pig), fontFamily = SentriType.mono, fontSize = 19.sp, fontWeight = FontWeight.SemiBold)
                Text(listOfNotNull(pig.location?.unitLocation, pig.location?.penLocation).joinToString(" · "), fontSize = 12.sp, color = c.muted)
            }
        } }
        Spacer(Modifier.height(12.dp))
        if (confirmed || !writable) {
            SentriPanel { Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Box(Modifier.size(8.dp).background(when {
                        pig.isInEstrus == true -> c.green
                        blocked -> c.red
                        confirmed -> c.amber
                        else -> c.muted
                    }, CircleShape))
                    Text(stringResource(when {
                        pig.isInEstrus == true -> R.string.ht_confirmed
                        blocked -> R.string.ht_needs_review
                        confirmed -> R.string.ht_heat_pending
                        else -> R.string.ht_read_only
                    }), fontSize = 18.sp, fontWeight = FontWeight.SemiBold)
                }
                facts?.stamp?.let { stamp -> HorizontalDivider(color = c.rule); Text(stringResource(R.string.ht_recorded_at, stamp), fontSize = 13.sp, color = c.muted) }
            } }
        } else HeatOutcomeChoices(choice, editable) { choice = it; didSave = false }
        if (!loaded) SentriInlineLoading(stringResource(R.string.inspection_loading))
        if (error || initialFailed) Text(stringResource(R.string.ehq_error), color = c.red)
        if (status != null) Text(stringResource(when (status) {
            CommandStatus.SYNCED -> R.string.ehq_synced
            CommandStatus.UNCERTAIN -> R.string.ehq_uncertain
            CommandStatus.FAILED, CommandStatus.CONFLICTED -> R.string.ehq_review
            else -> if (confirmed) R.string.ehq_confirm_queued else R.string.ehq_saved
        }), color = if (blocked) c.red else c.muted, fontSize = 13.sp)
        if (status in setOf(CommandStatus.QUEUED, CommandStatus.FAILED, CommandStatus.CONFLICTED))
            TextButton({ recovering = true }, enabled = !busy) { Text(stringResource(R.string.ehq_recover), color = c.muted) }
    }
    if (recovering) SentriSheet(stringResource(R.string.ehq_recover), stringResource(R.string.home_back), stringResource(R.string.home_close), { recovering = false },
        footerContent = { close -> Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SentriButton(stringResource(R.string.home_back), close, Modifier.weight(1f), primary = false)
            SentriButton(stringResource(R.string.ehq_cancel_record), {
                val id = record?.result?.operationId
                if (id != null && model != null && !busy) { busy = true; scope.launch {
                    try { model.cancelPig(pig.id, id); record = null; didSave = false; recovering = false }
                    catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { error = true }
                    finally { busy = false }
                } }
            }, Modifier.weight(1f), enabled = !busy)
        } }) { Text(stringResource(R.string.ehq_recover_warning)) }
}
