package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun FarrowingSowDispositionSheet(row: FarrowingRoomRow, place: String,
    kind: FarrowingSowDispositionKind, pending: PendingFarrowingSowDisposition?, batchSerial: String?,
    onBack: () -> Unit, onClose: () -> Unit,
    onSave: (suspend (FarrowingSowDispositionReason, String?) -> PendingFarrowingSowDisposition?)?,
    onWithdraw: suspend (PendingFarrowingSowDisposition) -> Unit) {
    val c = SentriTheme.colors
    val scope = rememberCoroutineScope()
    var saved by remember(row.pig.id, kind) { mutableStateOf(pending) }
    var reason by remember(row.pig.id, kind) { mutableStateOf(pending?.input?.reason) }
    var note by remember(row.pig.id, kind) { mutableStateOf(pending?.input?.note.orEmpty()) }
    var noteOpen by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val removing = kind == FarrowingSowDispositionKind.REMOVE_FROM_BATCH
    SentriSheet(stringResource(R.string.inspection_production_batch), stringResource(R.string.fr_back), stringResource(R.string.home_close),
        { if (!busy) onBack() }, onClose = { if (!busy) onClose() }, centeredTitle = true,
        headerContent = { FarrowingRecordIdentity(farrowingCode(row), place) },
        footerContent = { back ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.fr_back), back, Modifier.weight(1f), primary = false,
                    leadingIcon = "back", enabled = !busy)
                if (onSave != null || saved != null) SentriButton(stringResource(if (saved == null) R.string.fr_sow_disposition_save else R.string.fr_disposition_withdraw), {
                    busy = true
                    failed = false
                    scope.launch {
                        try {
                            val existing = saved
                            if (existing != null) { onWithdraw(existing); saved = null }
                            else saved = requireNotNull(onSave)(requireNotNull(reason), note.trim().takeIf(String::isNotEmpty))
                        } catch (cancelled: CancellationException) { throw cancelled }
                        catch (_: Exception) { failed = true }
                        finally { busy = false }
                    }
                }, Modifier.weight(2f).testTag("farrowing-disposition-save"), enabled = !busy && (saved != null || reason != null))
            }
        }) {
        Column(Modifier.testTag("farrowing-sow-disposition"), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            if (batchSerial != null) SentriPanel {
                SentriRow(stringResource(R.string.connected_batch, batchSerial), null, "transfer", null)
            }
            if (saved == null && onSave == null) return@Column
            if (saved == null) Text(stringResource(if (removing) R.string.fr_disposition_remove_effect else R.string.fr_disposition_not_pregnant_effect),
                color = c.inkSecondary, fontSize = 13.sp)
            SentriSectionHeading(stringResource(R.string.fr_disposition_reason))
            SentriPanel { Column {
                FarrowingSowDispositionReason.entries.filter { it.kind == kind }.forEachIndexed { index, option ->
                    if (index > 0) HorizontalDivider(color = c.rule)
                    SentriRow(stringResource(option.label()), null, null,
                        if (saved == null && !busy) ({ reason = option }) else null, selected = reason == option)
                }
            } }
            if (saved == null) {
                SentriOptionalAction(stringResource(R.string.inspection_verify_tile_note), { noteOpen = !noteOpen },
                    value = note.takeIf(String::isNotBlank), onClear = { note = ""; noteOpen = false }, enabled = !busy)
                if (noteOpen) SentriField(note, { note = it.take(500) }, stringResource(R.string.inspection_verify_tile_note),
                    enabled = !busy, singleLine = false, minLines = 2)
            }
            else saved?.input?.note?.let { Text(it, color = c.ink, fontSize = 14.sp) }
            if (failed) Text(stringResource(R.string.fr_sow_disposition_failed), color = c.red, fontSize = 13.sp)
        }
    }
}

internal fun FarrowingSowDispositionKind.title() = when (this) {
    FarrowingSowDispositionKind.REMOVE_FROM_BATCH -> R.string.fr_sow_remove_batch
    FarrowingSowDispositionKind.NOT_IN_PIG -> R.string.fr_sow_not_in_pig
}

internal fun FarrowingSowDispositionReason.label() = when (this) {
    FarrowingSowDispositionReason.ASSIGNMENT -> R.string.fr_disposition_assignment
    FarrowingSowDispositionReason.TIMING -> R.string.fr_disposition_timing
    FarrowingSowDispositionReason.OTHER_PRODUCTION -> R.string.fr_disposition_other_production
    FarrowingSowDispositionReason.PREGNANCY_CHECK -> R.string.fr_disposition_pregnancy_check
    FarrowingSowDispositionReason.RETURNED_TO_HEAT -> R.string.fr_disposition_returned_to_heat
    FarrowingSowDispositionReason.OTHER_OBSERVATION -> R.string.fr_disposition_other_observation
}
