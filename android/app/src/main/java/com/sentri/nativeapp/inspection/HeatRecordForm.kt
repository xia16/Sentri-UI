package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.CommandStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun HeatRecordForm(pig: PigProfile, callbacks: HeatRecordCallbacks) {
    val scope = rememberCoroutineScope()
    var context by remember(pig.id) { mutableStateOf<HeatRecordContext?>(null) }
    var draft by remember(pig.id) { mutableStateOf(HeatRecordDraft()) }
    var selectedBatch by remember(pig.id) { mutableStateOf<ProductionBatch?>(null) }
    var result by remember(pig.id) { mutableStateOf<HeatRecordResult?>(null) }
    var loading by remember { mutableStateOf(true) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf(false) }
    var picking by remember { mutableStateOf(false) }
    var confirming by remember { mutableStateOf(false) }
    var cancelling by remember { mutableStateOf(false) }
    var cancelError by remember { mutableStateOf(false) }
    var reload by remember { mutableIntStateOf(0) }
    LaunchedEffect(pig.id, reload) {
        loading = true; error = false
        try {
            result = callbacks.load(pig.id, null)
            result?.input?.let { draft = HeatRecordDraft(it.mode, it.targetBatchId) }
            context = callbacks.context(pig.id)
        } catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { error = true }
        finally { loading = false }
    }
    LaunchedEffect(pig.id) {
        while (true) {
            kotlinx.coroutines.delay(3000)
            if (!busy) result?.let { current ->
                try { callbacks.load(pig.id, current.operationId)?.let { result = it } }
                catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { /* Keep the saved result. */ }
            }
        }
    }
    val facts = context
    val editable = !loading && !busy && result == null
    val supported = facts != null && when (draft.mode) {
        HeatRecordMode.RECORD_ONLY -> canRecordHeat(facts.pig)
        HeatRecordMode.JOIN_BATCH -> facts.offersJoin && facts.supportsJoin && selectedBatch?.let(::heatJoinCandidate) == true
        HeatRecordMode.RETURN_TO_DEFAULT -> facts.supportsReturn
    }
    fun save() {
        val shown = context ?: return
        if (busy || result != null) return
        busy = true; error = false
        scope.launch {
            try { result = callbacks.save(shown, draft) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { error = true }
            finally { busy = false; confirming = false }
        }
    }
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        SentriPanel { SentriRow(pig.earTag ?: pig.earNotch ?: stringResource(R.string.inspection_no_tag),
            facts?.productionBatch?.let { stringResource(R.string.connected_batch, it.serial) }
                ?: if (facts != null) stringResource(R.string.inspection_production_no_batch) else null, "tag", null) }
        if (loading) Text(stringResource(R.string.inspection_loading), color = SentriTheme.colors.muted)
        if (facts != null && (facts.offersJoin || facts.offersReturn)) {
            SentriPanel { Column {
                SentriRow(stringResource(R.string.hrecord_only), null, null,
                    if (editable) ({ draft = HeatRecordDraft(); selectedBatch = null }) else null,
                    selected = draft.mode == HeatRecordMode.RECORD_ONLY)
                if (facts.offersJoin) SentriRow(stringResource(R.string.hrecord_join), null, null,
                    if (editable) ({ draft = HeatRecordDraft(HeatRecordMode.JOIN_BATCH, selectedBatch?.id) }) else null,
                    selected = draft.mode == HeatRecordMode.JOIN_BATCH)
                if (facts.offersReturn) SentriRow(stringResource(R.string.hrecord_return), null, null,
                    if (editable) ({ draft = HeatRecordDraft(HeatRecordMode.RETURN_TO_DEFAULT) }) else null,
                    selected = draft.mode == HeatRecordMode.RETURN_TO_DEFAULT)
            } }
        }
        if (facts != null && !facts.offersJoin && !facts.offersReturn)
            Text(stringResource(R.string.hrecord_watched), color = SentriTheme.colors.muted)
        if (draft.mode == HeatRecordMode.JOIN_BATCH) {
            if (facts?.supportsJoin == false) Text(stringResource(R.string.hrecord_join_gap), color = SentriTheme.colors.amber)
            else SentriPanel { SentriRow(selectedBatch?.let { stringResource(R.string.connected_batch, it.serial) }
                ?: result?.input?.targetBatchId ?: stringResource(R.string.hrecord_choose_batch), selectedBatch?.line?.name,
                "chart", if (editable) ({ picking = true }) else null) }
        }
        if (draft.mode == HeatRecordMode.RETURN_TO_DEFAULT)
            Text(stringResource(if (facts?.supportsReturn == true) R.string.hrecord_return_warning else R.string.hrecord_return_gap),
                color = SentriTheme.colors.amber)
        result?.let { saved -> Text(stringResource(when (saved.status) {
            CommandStatus.SYNCED -> R.string.hrecord_synced
            CommandStatus.IN_FLIGHT -> R.string.hrecord_syncing
            CommandStatus.UNCERTAIN -> R.string.hrecord_uncertain
            CommandStatus.FAILED, CommandStatus.CONFLICTED -> R.string.hrecord_review
            CommandStatus.CANCELLED -> R.string.hrecord_cancelled
            else -> R.string.hrecord_queued
        }), color = SentriTheme.colors.muted) }
        if (error) {
            Text(stringResource(R.string.hrecord_error), color = SentriTheme.colors.red)
            if (facts == null && !busy && !loading) SentriButton(stringResource(R.string.hrecord_retry), { reload++ }, primary = false)
        }
        if (result?.status in setOf(CommandStatus.QUEUED, CommandStatus.FAILED, CommandStatus.CONFLICTED))
            SentriButton(stringResource(R.string.hrecord_process), { cancelError = false; cancelling = true },
                Modifier.fillMaxWidth(), primary = false, enabled = !busy)
        SentriButton(stringResource(when (draft.mode) {
            HeatRecordMode.JOIN_BATCH -> R.string.hrecord_save_join
            HeatRecordMode.RETURN_TO_DEFAULT -> R.string.hrecord_save_return
            else -> R.string.hrecord_save
        }), { if (draft.mode == HeatRecordMode.RETURN_TO_DEFAULT) confirming = true else save() },
            Modifier.fillMaxWidth(), enabled = editable && supported)
    }
    if (picking) InspectionProductionBatchPicker(callbacks.batches, { picking = false }) { batch ->
        selectedBatch = batch; draft = HeatRecordDraft(HeatRecordMode.JOIN_BATCH, batch.id); picking = false
    }
    if (confirming) SentriSheet(stringResource(R.string.hrecord_return), stringResource(R.string.home_back),
        stringResource(R.string.home_close), { if (!busy) confirming = false }, footerContent = { close ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SentriButton(stringResource(R.string.home_back), close, Modifier.weight(1f), primary = false, enabled = !busy)
                SentriButton(stringResource(R.string.hrecord_save_return), ::save, Modifier.weight(1f), enabled = !busy)
            }
        }) {
        Text(stringResource(R.string.hrecord_return_warning))
        if (error) Text(stringResource(R.string.hrecord_error), color = SentriTheme.colors.red)
    }
    if (cancelling) SentriSheet(stringResource(R.string.hrecord_process), stringResource(R.string.home_back),
        stringResource(R.string.home_close), { if (!busy) cancelling = false }, footerContent = { close ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SentriButton(stringResource(R.string.home_back), close, Modifier.weight(1f), primary = false, enabled = !busy)
                SentriButton(stringResource(R.string.hrecord_cancel), {
                    val saved = result
                    if (saved != null && !busy) { busy = true; scope.launch {
                        try {
                            callbacks.cancel(pig.id, saved.operationId); result = null; draft = HeatRecordDraft()
                            selectedBatch = null; cancelling = false; reload++
                        } catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { cancelError = true }
                        finally { busy = false }
                    } }
                }, Modifier.weight(1f), enabled = !busy)
            }
        }) {
        Text(stringResource(R.string.hrecord_cancel_warning))
        if (cancelError) Text(stringResource(R.string.hrecord_cancel_error), color = SentriTheme.colors.red)
    }
}
