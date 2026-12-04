package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.hasUnopenedLitter


private object FarrowingRecordColumns {
    val gap = 8.dp
    const val centerWeight = 2.4f
}

/** Both rows share 1 : 2.4 : 1 columns. Never squeeze a translated Back label into two lines. */
@Composable internal fun FarrowingRecordBack(onBack: () -> Unit, modifier: Modifier = Modifier) {
    val label = stringResource(R.string.fr_back)
    val measurer = androidx.compose.ui.text.rememberTextMeasurer()
    val textWidth = with(androidx.compose.ui.platform.LocalDensity.current) {
        measurer.measure(label, androidx.compose.ui.text.TextStyle(fontFamily = SentriType.sans,
            fontSize = 13.sp, fontWeight = FontWeight.Medium), maxLines = 1).size.width.toDp()
    }
    BoxWithConstraints(modifier) {
        if (maxWidth >= textWidth + 17.dp + 8.dp + 16.dp) {
            SentriButton(label, onBack, Modifier.fillMaxWidth().height(56.dp), primary = false, leadingIcon = "back",
                contentPadding = PaddingValues(horizontal = 8.dp), maxLines = 1)
        } else SentriIconButton("back", label, onBack, Modifier.fillMaxWidth().height(56.dp))
    }
}

@Composable internal fun FarrowingSowSheet(row: FarrowingRoomRow, state: FarrowingDraftUi?, model: FarrowingTaskViewModel?,
    onClose: () -> Unit, taskEditable: Boolean = true, outstandingWork: Int? = null, onDetails: () -> Unit = {}, timezone: String? = null, onPiglets: ((Boolean, Boolean) -> Unit)? = null,
    startInActions: Boolean = false, onAbortion: (() -> Unit)? = null,
    pendingSowDeath: FarrowingSowDeathInput? = null,
    pendingFinish: PendingFarrowingFinish? = null,
    pendingDisposition: PendingFarrowingSowDisposition? = null, batchId: String? = null, batchSerial: String? = null,
    onRemovalSaved: () -> Unit = {},
    availableSharedActions: Set<com.sentri.nativeapp.inspection.InspectionVerifyAction> = farrowingBatchActions.toSet(),
    onProfile: (suspend (Boolean) -> Boolean)? = null,
    onGeneric: (suspend (com.sentri.nativeapp.inspection.InspectionVerifyAction) -> Boolean)? = null) {
    val c = SentriTheme.colors
    var level by remember(row.pig.id) { mutableStateOf(if (startInActions) "actions" else "count") }
    val scope = rememberCoroutineScope()
    var genericBusy by remember { mutableStateOf(false) }
    var genericFailed by remember { mutableStateOf(false) }
    val draft = state?.value?.draft ?: FarrowingVisitDraft()
    val baseline = remember(row.pig) { row.pig.result?.let { com.sentri.nativeapp.inspection.farrowingObservation(row.pig).toString() } }
    val pending = state?.pending.orEmpty()
    var locallyReported by remember(row.pig.id) { mutableStateOf<FarrowingSowDeathInput?>(null) }
    val sowDeath = pendingSowDeath ?: locallyReported
    var locallyFinished by remember { mutableStateOf<PendingFarrowingFinish?>(null) }
    var finishBusy by remember { mutableStateOf(false) }
    var finishFailed by remember { mutableStateOf(false) }
    val localFinish = (locallyFinished ?: pendingFinish)?.takeUnless { row.pig.result?.status == com.sentri.nativeapp.production.FarrowingStatus.COMPLETED }
    var locallyDisposed by remember { mutableStateOf<PendingFarrowingSowDisposition?>(null) }
    var withdrawnDisposition by remember { mutableStateOf<String?>(null) }
    val disposition = (locallyDisposed ?: pendingDisposition)?.takeUnless { it.queueId == withdrawnDisposition }
    var dispositionKind by remember { mutableStateOf(FarrowingSowDispositionKind.REMOVE_FROM_BATCH) }
    val changed = state?.value?.let { it.baselineRevision != baseline } == true || pending.any { it.input.baseline != baseline }
    val died = row.sowDied || sowDeath != null
    val finished = row.status == FarrowingRoomStatus.DONE
    val lockedFace = finished || localFinish != null || died || row.confirmedAbortion
    val canRecordAfterFinish = taskEditable && lockedFace && (localFinish != null || row.finishedLitter || died || row.confirmedAbortion) &&
        baseline != null && disposition == null && !row.abortionBlocksRecording && !changed &&
        state?.loaded == true && !state.posting && model?.canSaveVisit == true &&
        (draft.empty || state.value?.afterFinish == true) && (localFinish != null || died || pending.all { it.input.afterFinish })
    val restoredDeath = state?.value?.takeIf { it.afterFinish }?.restoredFrom
    LaunchedEffect(restoredDeath) {
        if (restoredDeath != null && canRecordAfterFinish) level = "record-dead"
    }
    val editable = taskEditable && sowDeath == null && localFinish == null && disposition == null && !row.abortionBlocksRecording && state?.loaded == true && !state.posting &&
        row.status in setOf(FarrowingRoomStatus.AWAITING, FarrowingRoomStatus.ACTIVE) && !changed
    val finishEditable = taskEditable && localFinish == null && disposition == null && row.canFinishFarrowing() &&
        (sowDeath == null || row.sowDied) && state?.loaded == true && !state.posting && !changed
    val knownEmpty = row.status == FarrowingRoomStatus.AWAITING && row.pig.hasUnopenedLitter()
    val localLitter = remember(row, pending, changed) {
        if (changed) null else localFarrowingLitter(row, pending) ?: row.localRecording?.totals
    }
    val preview = remember(draft, localLitter) { localLitter?.let { runCatching { it.preview(draft) }.getOrNull() } }
    val code = farrowingCode(row)
    val place = listOfNotNull(row.pig.location.unitLocation, row.pig.location.penLocation?.let(::farrowingPenLabel),
        row.pig.parity?.let { stringResource(R.string.fr_sow_parity, it) }).joinToString(" · ")
    fun profile(fromActions: Boolean) {
        if (genericBusy || onProfile == null) return
        genericBusy = true
        genericFailed = false
        scope.launch {
            try { genericFailed = !onProfile(fromActions) }
            catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
            catch (_: Exception) { genericFailed = true }
            finally { genericBusy = false }
        }
    }
    fun openDetails() { onDetails() }
    fun openPiglets(foster: Boolean) { onPiglets?.invoke(foster, false) }
    fun edit(value: FarrowingVisitDraft) = model?.edit(row.pig.id, value, baseline)
    val living = sowDeath == null && disposition == null && !row.sowDied && row.status in setOf(FarrowingRoomStatus.AWAITING, FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.DONE)
    val hasLive = (row.remainingPiglets ?: localLitter?.alive?.toLong() ?: row.livePiglets ?: 0L) > 0
    val canFoster = taskEditable && living && onPiglets != null && hasLive && !row.abortionBlocksRecording && draft.empty &&
        row.status in setOf(FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.DONE)
    val hasPiglets = onPiglets != null && lockedFace && hasLive
    val canRemove = editable && knownEmpty && pending.isEmpty() && draft.empty && state?.value?.finish == null &&
        outstandingWork == 0 && model?.canSaveVisit == true && batchId != null
    val hasFinishDraft = state?.value?.finish?.let { it != FarrowingFinishDraft() } == true
    val recordColumns = !lockedFace && sowDeath == null && localFinish == null && disposition == null
    val countLabel = stringResource(R.string.fr_birth_alive)
    val minimum = localLitter?.let { (draft.deaths.diedAfterBirth - it.alive).coerceIn(0, draft.bornAlive) } ?: 0
    SentriSheet(stringResource(R.string.fr_record_title), stringResource(R.string.fr_back), stringResource(R.string.home_close),
        onClose, onClose = onClose,
        centeredTitle = true, compactHeader = true, leadingClose = true, headerAction = if (!draft.empty || finished && hasFinishDraft) ({
            TextButton({ model?.clear(row.pig.id, includeFinish = finished) }, enabled = state?.posting != true) {
                Text(stringResource(R.string.fr_clear), color = c.ink)
            }
        }) else null,
        headerContent = { FarrowingRecordIdentity(code, place, if (onProfile != null && !genericBusy) ({ profile(false) }) else null) },
        footerContent = { back ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(if (recordColumns) FarrowingRecordColumns.gap else 10.dp),
                verticalAlignment = Alignment.CenterVertically) {
                FarrowingRecordBack(back,
                    (if (recordColumns) Modifier.weight(1f) else Modifier.width(88.dp)).testTag("farrowing-footer-back"))
                if (lockedFace) {
                    SentriButton(stringResource(R.string.fr_actions), { level = "actions" },
                        Modifier.weight(1f).height(56.dp).testTag("farrowing-footer-actions"), leadingIcon = "more",
                        contentPadding = PaddingValues(horizontal = 4.dp), maxLines = 1)
                    SentriButton(stringResource(R.string.fr_record_dead), {
                        level = "record-dead"
                    }, Modifier.width(124.dp).height(56.dp).testTag("farrowing-footer-record-dead"), primary = false,
                        leadingIcon = "death", enabled = canRecordAfterFinish,
                        contentPadding = PaddingValues(horizontal = 8.dp), maxLines = 1)
                } else {
                    if (sowDeath == null && localFinish == null && disposition == null && !draft.empty) {
                        SentriButton(stringResource(R.string.fr_save), { model?.saveVisit(row.pig.id, baseline, ledgerVersion = row.pig.result?.ledgerRead?.version) },
                            Modifier.weight(if (recordColumns) FarrowingRecordColumns.centerWeight else 1f).testTag("farrowing-visit-save"),
                            contentPadding = PaddingValues(horizontal = 10.dp), maxLines = 1,
                            enabled = editable && state?.saving == false && !state.failed && model?.canSaveVisit == true && (!knownEmpty || preview != null))
                    } else if (sowDeath == null && localFinish == null && disposition == null) {
                        SentriButton(stringResource(R.string.fr_finish), { level = "finish" },
                            Modifier.weight(if (recordColumns) FarrowingRecordColumns.centerWeight else 1f).testTag("farrowing-footer-finish"),
                            contentPadding = PaddingValues(horizontal = 10.dp), maxLines = 1,
                            enabled = editable && (row.status == FarrowingRoomStatus.ACTIVE || pending.isNotEmpty()) ||
                                taskEditable && disposition == null && state?.loaded == true && !state.posting && hasFinishDraft)
                    } else Spacer(Modifier.weight(1f))
                    if (sowDeath == null && disposition == null) SentriIconButton("more", stringResource(R.string.fr_actions), { level = "actions" },
                        (if (recordColumns) Modifier.weight(1f) else Modifier.width(56.dp))
                            .height(56.dp).testTag("farrowing-footer-actions"))
                }
            }
        }) {
        Column(Modifier.testTag("farrowing-sow"), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            if (genericBusy) SentriInlineLoading(stringResource(R.string.fr_loading))
            if (genericFailed) Text(stringResource(R.string.fr_sow_action_unavailable), color = c.amber, fontSize = 13.sp)
            if (disposition != null) {
                SentriButton(stringResource(R.string.fr_disposition_review), {
                    dispositionKind = disposition.input.kind
                    level = "disposition"
                }, primary = false)
            }
            if (state?.failed == true) SentriButton(stringResource(R.string.fr_retry), { model?.retry(row.pig.id) }, primary = false)
            if (row.abortionBlocksRecording) Text(stringResource(requireNotNull(farrowingAbortionStatusLabel(row))),
                color = c.amber, fontSize = 13.sp)
            if (changed) Text(stringResource(R.string.fr_source_changed), color = c.amber, fontSize = 13.sp)
            if (lockedFace) {
                FarrowingFinishedCard(row, localLitter, timezone, localFinish, onOpen = ::openDetails, localSowDeath = sowDeath != null)
                if (died && finishEditable && draft.empty) {
                    SentriPanel(Modifier.testTag("farrowing-deceased-finish")) {
                        SentriRow(stringResource(R.string.fr_finish), null, "check", { level = "finish" })
                    }
                }
                if (hasPiglets) {
                    SentriPanel(Modifier.testTag("farrowing-piglets-card")) { SentriRow(stringResource(R.string.fr_piglets),
                        if (died || row.confirmedAbortion) stringResource(R.string.fr_foster_or_move) else null, "pig", { openPiglets(false) }) }
                }
            } else {
                SentriPanel {
                    Column(Modifier.fillMaxWidth().clickable(onClick = ::openDetails).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        FarrowingDetailsHeading(
                            stringResource(if (preview == null) R.string.fr_alive_unavailable else R.string.fr_alive_now),
                            draftLabel = stringResource(R.string.fr_draft).takeIf { !draft.empty },
                        )
                        Row(Modifier.fillMaxWidth().heightIn(min = 78.dp).testTag("farrowing-alive-figure"),
                            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(preview?.alive?.toString() ?: "—", fontFamily = SentriType.sans, fontSize = 64.sp,
                                lineHeight = 68.sp, fontWeight = FontWeight.SemiBold, color = c.ink)
                            if (!draft.empty) Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                if (draft.bornAlive > 0) VisitChip("pig", stringResource(R.string.fr_draft_births, draft.bornAlive), c.greenWash, c.green)
                                if (draft.deaths.diedAfterBirth > 0) VisitChip("death", stringResource(R.string.fr_draft_died, draft.deaths.diedAfterBirth), c.redWash, c.red)
                                if (draft.deaths.bornDead > 0) VisitChip("minus", stringResource(R.string.fr_draft_born_dead, draft.deaths.bornDead), c.well, c.ink)
                            }
                        }
                    }
                }
                if (sowDeath == null && localFinish == null) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(FarrowingRecordColumns.gap)) {
                    FarrowingCountKey("minus", null, stringResource(R.string.inspection_count_decrease, countLabel),
                        { edit(draft.copy(bornAlive = draft.bornAlive - 1)) }, Modifier.weight(1f).testTag("farrowing-count-minus"), enabled = editable && draft.bornAlive > minimum)
                    FarrowingCountKey("plus", stringResource(R.string.fr_recorded_alive_short), stringResource(R.string.inspection_count_increase, countLabel),
                        { edit(draft.copy(bornAlive = draft.bornAlive + 1)) }, Modifier.weight(FarrowingRecordColumns.centerWeight).testTag("farrowing-count-alive"),
                        enabled = editable && draft.bornAlive < Int.MAX_VALUE - draft.deaths.total, primary = true)
                    FarrowingCountKey("death", stringResource(R.string.fr_death_short), stringResource(R.string.fr_death),
                        { level = "death" }, Modifier.weight(1f).testTag("farrowing-count-death"), enabled = editable, stackIcon = true)
                }
                if (!draft.empty && state?.failed == true) Text(stringResource(R.string.fr_draft_error), fontSize = 12.sp, color = c.red)
            }
        }
    }
    if (level in setOf("actions", "note", "disposition")) {
            FarrowingSowActions(row, place, batchSerial,
                if (lockedFace) FarrowingRoomStatus.DONE else row.status, died,
                noteAllowed = model?.canSaveVisit == true && (living || died || row.confirmedAbortion),
                genericBusy, genericFailed,
                enabledActions = availableSharedActions.takeIf { living && !genericBusy && onGeneric != null }.orEmpty(),
                onProfile = if (onProfile != null && !genericBusy) ({ profile(true) }) else null,
                onBack = { level = "count" }, onClose = onClose, onNote = { level = "note" },
                onBatch = if (!died && batchSerial != null) ({
                    if (disposition == null) dispositionKind = FarrowingSowDispositionKind.REMOVE_FROM_BATCH
                    level = "disposition"
                }) else null,
                onFoster = if (canFoster) ({ onPiglets?.invoke(true, true) }) else null,
                onAbortion = onAbortion?.takeIf { !died && !lockedFace && !row.confirmedAbortion &&
                    (row.abortionBlocksRecording || editable && draft.empty && state?.value?.finish == null) },
                onGeneric = { action ->
                    if (!genericBusy && onGeneric != null) {
                        genericBusy = true
                        genericFailed = false
                        scope.launch {
                            try { genericFailed = !onGeneric(action) }
                            catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
                            catch (_: Exception) { genericFailed = true }
                            finally { genericBusy = false }
                        }
                    }
                })
        }
    when (level) {
        "disposition" -> {
            FarrowingSowDispositionSheet(row, place, dispositionKind, disposition, batchSerial,
                onBack = { level = "actions" }, onClose = onClose,
                onSave = if (canRemove && model != null && batchId != null) ({ reason, note ->
                    if (row.pig.result?.ledgerRead != null && model.hasLedgerApi) {
                        model.enqueueLedgerAction(row, "OUTCOME",
                            if (dispositionKind == FarrowingSowDispositionKind.NOT_IN_PIG) "NOT_IN_PIG" else "LEFT_BATCH",
                            listOfNotNull(reason.name, note?.takeIf { it.isNotBlank() }).joinToString(" · "))
                    } else {
                        locallyDisposed = model.saveSowDisposition(row, batchId, dispositionKind, reason, note)
                        withdrawnDisposition = null
                    }
                    level = "count"
                    onRemovalSaved()
                    locallyDisposed
                }) else null, onWithdraw = { saved ->
                    requireNotNull(model).withdrawSowDisposition(saved)
                    withdrawnDisposition = saved.queueId
                    locallyDisposed = null
                })
        }
        "note" -> {
            if (model != null) SentriPageRoute(true, { level = "actions" }, windowed = true) {
                FarrowingSowNotePage(row, model, living || row.confirmedAbortion) { level = "actions" }
            }
        }
        "finish" -> {
            FarrowingFinishSheet(code, preview, draft, state?.value?.finish ?: FarrowingFinishDraft(),
                loaded = finishEditable && !finishBusy, saving = state?.saving == true, failed = state?.failed == true,
                sourceChanged = changed, onChange = { finishFailed = false; model?.editFinish(row.pig.id, it, baseline) },
                onBack = { level = "count" }, onClose = onClose, place = place, outstandingWork = outstandingWork,
                localOnly = row.pig.result?.ledgerRead == null, allowEmpty = row.pig.result?.ledgerRead != null, committing = finishBusy, commitFailed = finishFailed,
                onCommit = if (model?.canSaveVisit == true) ({
                    if (!finishBusy) {
                        finishBusy = true
                        finishFailed = false
                        scope.launch {
                            try {
                                locallyFinished = model.saveFinish(row)
                                level = "count"
                            } catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
                            catch (_: Exception) { finishFailed = true }
                            finally { finishBusy = false }
                        }
                    }
                }) else null)
        }
        "death" -> {
            FarrowingDeathSheet(draft, localLitter, editable, state?.saving == false && !state.failed,
                model?.visitPhotos(row.pig.id, state?.value?.photos).orEmpty(), model?.canAttachMortalityPhotos == true,
                { level = "count" },
                onSowDeath = if (editable && model?.canRecordSowDeath == true) ({ cause, details, photos ->
                    locallyReported = model.saveSowDeath(row, cause, details, photos)
                    level = "count"
                }) else null, knownAlive = localLitter?.alive?.toLong() ?: row.livePiglets) { deaths, photos ->
                model?.editVisitDeaths(row.pig.id, baseline, deaths, photos)
                level = "count"
            }
        }
        "record-dead" -> {
            FarrowingDeathSheet(draft, localLitter, canRecordAfterFinish, state?.saving == false && !state.failed,
                model?.visitPhotos(row.pig.id, state?.value?.photos).orEmpty(), model?.canAttachMortalityPhotos == true,
                onBack = { level = "count" },
                onSowDeath = if (canRecordAfterFinish && !died && !row.confirmedAbortion && model?.canRecordSowDeath == true) ({ cause, details, photos ->
                    locallyReported = model.saveSowDeath(row, cause, details, photos)
                    level = "count"
                }) else null,
                knownAlive = row.remainingPiglets ?: localLitter?.alive?.toLong() ?: row.livePiglets,
                onKeep = { deaths, photos ->
                    if (canRecordAfterFinish) model?.editVisitDeaths(row.pig.id, baseline, deaths, photos, afterFinish = true)
                }) { deaths, photos ->
                model?.editVisitDeaths(row.pig.id, baseline, deaths, photos, afterFinish = true)
                model?.saveVisit(row.pig.id, baseline, lockedRow = row)
                level = "count"
            }
        }
    }
}

@Composable internal fun FarrowingRecordIdentity(code: String, place: String, onProfile: (() -> Unit)? = null) {
    val c = SentriTheme.colors
    Row(Modifier.fillMaxWidth().padding(horizontal = 36.dp), horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically) {
        Row(Modifier.background(c.well, RoundedCornerShape(24.dp))
            .then(if (onProfile != null) Modifier.clickable(onClick = onProfile) else Modifier)
            .padding(horizontal = 10.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            SentriIcon("tag", null, Modifier.size(18.dp), c.ink)
            Text(code, fontFamily = SentriType.mono, fontSize = 14.sp, color = c.ink)
        }
        if (place.isNotBlank()) Text(place, fontSize = 12.sp, color = c.inkSecondary,
            maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
    }
}

@Composable internal fun FarrowingDetailsHeading(label: String, color: androidx.compose.ui.graphics.Color = SentriTheme.colors.inkSecondary,
    draftLabel: String? = null) {
    val c = SentriTheme.colors
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(label, fontSize = 13.sp, color = color)
            if (draftLabel != null) Text("· $draftLabel", fontSize = 13.sp, color = c.amber)
        }
        Text(stringResource(R.string.fr_details), fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = c.ink)
        SentriIcon("chevron", null, Modifier.size(16.dp), c.ink)
    }
}

@Composable private fun VisitChip(icon: String, label: String, fill: androidx.compose.ui.graphics.Color, ink: androidx.compose.ui.graphics.Color) {
    Row(Modifier.background(fill, RoundedCornerShape(10.dp)).padding(horizontal = 8.dp, vertical = 3.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        SentriIcon(icon, null, Modifier.size(13.dp), ink)
        Text(label, fontSize = 11.sp, color = ink)
    }
}

@Composable private fun FarrowingCountKey(icon: String, label: String?, description: String, onClick: () -> Unit,
    modifier: Modifier = Modifier, enabled: Boolean = true, primary: Boolean = false, stackIcon: Boolean = false) {
    val c = SentriTheme.colors
    val ink = if (primary) c.paper else if (icon == "death") c.red else c.ink
    Surface(onClick = onClick, enabled = enabled,
        modifier = modifier.height(64.dp).semantics { contentDescription = description; role = Role.Button },
        shape = RoundedCornerShape(16.dp), color = if (primary) c.green else c.paper,
        border = if (primary) null else BorderStroke(1.dp, c.controlBorder)) {
        if (stackIcon) Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            SentriIcon(icon, null, Modifier.size(21.dp), ink)
            if (label != null) Text(label, fontSize = 13.sp, color = c.ink)
        } else Row(horizontalArrangement = Arrangement.spacedBy(7.dp, Alignment.CenterHorizontally), verticalAlignment = Alignment.CenterVertically) {
            SentriIcon(icon, null, Modifier.size(22.dp), ink)
            if (label != null) Text(label, fontSize = 16.sp, fontWeight = FontWeight.SemiBold, color = ink, maxLines = 1)
        }
    }
}
