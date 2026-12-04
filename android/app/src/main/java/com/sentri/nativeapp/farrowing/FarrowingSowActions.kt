package com.sentri.nativeapp.farrowing

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.inspection.InspectionVerifyAction
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

internal data class FarrowingNoteDraft(val text: String, val days: Int = 7) {
    init { require(text.length <= 500 && days in 1..60) }
}

@Composable internal fun FarrowingSowActions(row: FarrowingRoomRow, place: String, batchSerial: String?,
    productionStatus: FarrowingRoomStatus, sowDied: Boolean, noteAllowed: Boolean,
    genericBusy: Boolean, genericFailed: Boolean, enabledActions: Set<InspectionVerifyAction>,
    onBack: () -> Unit, onClose: () -> Unit, onNote: () -> Unit,
    onBatch: (() -> Unit)?, onAbortion: (() -> Unit)?, onFoster: (() -> Unit)?,
    onProfile: (() -> Unit)? = null, onGeneric: (InspectionVerifyAction) -> Unit) {
    val c = SentriTheme.colors
    val tiles = (farrowingBatchActions - InspectionVerifyAction.NOTE).toMutableList().apply {
        add(indexOf(InspectionVerifyAction.CARE), InspectionVerifyAction.RESOLVE)
    }
    val production = buildList {
        add(Triple(R.string.inspection_production_batch, "transfer", onBatch))
        if (!row.confirmedAbortion) {
            add(Triple(R.string.fr_sow_abortion, "production", onAbortion))
            if (sowDied || productionStatus != FarrowingRoomStatus.AWAITING)
                add(Triple(R.string.fr_foster_piglets, "pig", onFoster))
        }
    }
    SentriSheet(stringResource(R.string.fr_actions), stringResource(R.string.fr_back), stringResource(R.string.home_close),
        onBack, onClose = onClose, centeredTitle = true, headerContent = { FarrowingRecordIdentity(farrowingCode(row), place, onProfile) }) {
        Column(Modifier.testTag("farrowing-sow-actions"), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            FarrowingActionTiles(tiles, enabledActions, onGeneric)
            SentriPanel {
                SentriRow(stringResource(R.string.inspection_verify_tile_note), null, "note",
                    modifier = Modifier.testTag("farrowing-action-NOTE").alpha(if (noteAllowed) 1f else .45f),
                    onClick = onNote.takeIf { noteAllowed && !genericBusy })
            }
            if (genericBusy) SentriInlineLoading(stringResource(R.string.fr_loading))
            if (genericFailed) Text(stringResource(R.string.fr_sow_action_unavailable), color = c.amber, fontSize = 13.sp)
            SentriSectionHeading(stringResource(R.string.wb_production))
            SentriPanel { Column {
                production.forEachIndexed { index, (label, icon, click) ->
                    if (index > 0) HorizontalDivider(color = c.rule)
                    SentriRow(stringResource(label), batchSerial?.let { stringResource(R.string.connected_batch, it) }
                        .takeIf { label == R.string.inspection_production_batch }, icon, click,
                        modifier = Modifier.alpha(if (click == null) .45f else 1f))
                }
            } }
        }
    }
}

@Composable internal fun FarrowingSowNotePage(row: FarrowingRoomRow, model: FarrowingTaskViewModel,
    allowEdit: Boolean, onBack: () -> Unit) {
    val c = SentriTheme.colors
    val scope = rememberCoroutineScope()
    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    var original by remember { mutableStateOf<FarrowingNoteDraft?>(null) }
    var text by remember { mutableStateOf("") }
    var sharedNote by remember { mutableStateOf<String?>(null) }
    var loaded by remember { mutableStateOf(false) }
    var loadingFailed by remember { mutableStateOf(false) }
    var saveFailed by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var attempt by remember { mutableIntStateOf(0) }
    LaunchedEffect(model, row.pig.id, attempt) {
        try {
            val draft = model.readNote(row.pig.id)
            sharedNote = model.readSharedNote(row.pig.id)
            original = (draft?.text ?: sharedNote?.take(500))?.let(::FarrowingNoteDraft)
            text = original?.text.orEmpty()
            loaded = true
            loadingFailed = false
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { loadingFailed = true }
    }
    val current = FarrowingNoteDraft(text)
    val changed = current != (original ?: FarrowingNoteDraft(""))
    val saveChanged = current.text.trim() != sharedNote.orEmpty()
    fun back() {
        if (saving) return
        if (!allowEdit || !loaded || !changed) { onBack(); return }
        keyboard?.hide()
        focus.clearFocus()
        saving = true
        saveFailed = false
        scope.launch {
            try {
                model.saveNote(row.pig.id, current)
                onBack()
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { saveFailed = true }
            finally { saving = false }
        }
    }
    fun commit() {
        if (saving || !loaded || !allowEdit || !model.canSaveBatchNotes || !saveChanged) return
        keyboard?.hide()
        focus.clearFocus()
        saving = true
        saveFailed = false
        scope.launch {
            try {
                model.commitNote(row, current)
                onBack()
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { saveFailed = true }
            finally { saving = false }
        }
    }
    BackHandler(onBack = ::back)
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().imePadding().testTag("farrowing-sow-note")) {
        Box(Modifier.weight(1f)) {
            SentriDetailPage(stringResource(R.string.inspection_verify_tile_note), stringResource(R.string.fr_back), ::back) {
                Text(farrowingCode(row), fontFamily = SentriType.mono, fontSize = 14.sp, color = c.muted)
                when {
                    loadingFailed -> SentriButton(stringResource(R.string.fr_retry), { attempt++ }, primary = false)
                    !loaded -> SentriInlineLoading(stringResource(R.string.fr_loading))
                    else -> {
                        sharedNote?.takeIf(String::isNotBlank)?.let { saved ->
                            SentriPanel {
                                Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    SentriSectionHeading(stringResource(R.string.fr_note_current))
                                    Text(saved, color = c.ink, fontSize = 14.sp)
                                }
                            }
                        }
                        SentriField(text, { text = it.take(500) }, stringResource(R.string.inspection_verify_tile_note),
                            modifier = Modifier.testTag("farrowing-note-input"), singleLine = false, minLines = 5,
                            enabled = allowEdit && !saving)
                        if (saveFailed) Text(stringResource(R.string.fr_note_save_failed), color = c.red, fontSize = 13.sp)
                    }
                }
            }
        }
        HorizontalDivider(color = c.rule)
        Box(Modifier.fillMaxWidth().background(c.paper).padding(18.dp)) {
            SentriButton(stringResource(R.string.fr_note_save), ::commit,
                Modifier.fillMaxWidth().testTag("farrowing-note-save"),
                enabled = loaded && allowEdit && model.canSaveBatchNotes && saveChanged && !saving)
        }
    }
}
