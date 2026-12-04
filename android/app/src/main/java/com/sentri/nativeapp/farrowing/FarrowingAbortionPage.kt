package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.SentriButton
import com.sentri.nativeapp.design.SentriDetailPage
import com.sentri.nativeapp.design.SentriInlineLoading
import com.sentri.nativeapp.inspection.AbortionRecordCallbacks
import com.sentri.nativeapp.inspection.AbortionRecordContext
import com.sentri.nativeapp.inspection.AbortionRecordForm
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.hasUnopenedLitter
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

internal fun AbortionRecordContext.matchesFarrowingAbortion(taskId: String, batchId: String, row: FarrowingRoomRow): Boolean =
    pig.id == row.pig.id && pig.currentBatchId == batchId && taskId in streamIds &&
        pig.locationCode == row.pig.location.locationCode && pig.location?.unitId == row.pig.location.unitId

@Composable internal fun FarrowingAbortionPage(row: FarrowingRoomRow, taskId: String, batchId: String,
    callbacks: AbortionRecordCallbacks, onBack: () -> Unit) {
    var facts by remember(row.pig.id) { mutableStateOf<AbortionRecordContext?>(null) }
    var failed by remember(row.pig.id) { mutableStateOf(false) }
    var attempt by remember(row.pig.id) { mutableIntStateOf(0) }
    val legacyCanSave = row.pig.hasUnopenedLitter() && row.localRecording == null
    LaunchedEffect(row.pig.id, attempt) {
        failed = false
        try { facts = callbacks.context(row.pig.id) }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { failed = true }
    }
    SentriDetailPage(stringResource(R.string.fr_sow_abortion), stringResource(R.string.fr_back), onBack) {
        val shown = facts
        when {
            shown != null -> AbortionRecordForm(shown.pig, callbacks, initialContext = shown, showSyncStatus = false,
                allowSave = { legacyCanSave && it.matchesFarrowingAbortion(taskId, batchId, row) },
                extraContext = R.string.fr_abortion_litter_kept.takeIf { (row.livePiglets ?: 0) > 0 },
                blockedReason = if (legacyCanSave) R.string.arecord_changed else R.string.fr_abortion_litter_service)
            failed -> SentriButton(stringResource(R.string.fr_retry), { attempt++ }, Modifier.fillMaxWidth(), primary = false)
            else -> SentriInlineLoading(stringResource(R.string.fr_loading))
        }
    }
}

internal fun farrowingAbortionStatusLabel(row: FarrowingRoomRow): Int? = when {
    row.confirmedAbortion -> R.string.fr_aborted
    !row.abortionBlocksRecording -> null
    else -> R.string.fr_sow_abortion
}


@Composable internal fun FarrowingLedgerAbortion(row: FarrowingRoomRow, model: FarrowingTaskViewModel, onBack: () -> Unit) {
    val scope = rememberCoroutineScope()
    var reason by remember(row.pig.id) { mutableStateOf<com.sentri.nativeapp.inspection.AbortionCause?>(null) }
    var busy by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    SentriDetailPage(stringResource(R.string.fr_sow_abortion), stringResource(R.string.fr_back), onBack) {
        if ((row.livePiglets ?: 0) > 0) androidx.compose.material3.Text(stringResource(R.string.fr_abortion_litter_kept))
        com.sentri.nativeapp.design.SentriPanel { androidx.compose.foundation.layout.Column {
            com.sentri.nativeapp.inspection.AbortionCause.entries.forEach { cause ->
                com.sentri.nativeapp.design.SentriRow(stringResource(com.sentri.nativeapp.inspection.abortionCauseLabel(cause)),
                    null, null, if (!busy) ({ reason = cause }) else null, selected = cause == reason)
            }
        } }
        SentriButton(stringResource(R.string.arecord_save), {
            val selected = reason ?: return@SentriButton
            if (!busy) scope.launch {
                busy = true; failed = false
                try { model.enqueueLedgerAction(row, "OUTCOME", "ABORTED", selected.name); onBack() }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { failed = true }
                finally { busy = false }
            }
        }, Modifier.fillMaxWidth(), enabled = reason != null && !busy)
        if (failed) androidx.compose.material3.Text(stringResource(R.string.fr_ledger_action_failed))
    }
}
