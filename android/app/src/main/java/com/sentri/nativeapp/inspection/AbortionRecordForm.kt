package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.PigProfile
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun AbortionRecordForm(pig: PigProfile, callbacks: AbortionRecordCallbacks,
    initialContext: AbortionRecordContext? = null, showSyncStatus: Boolean = true, allowSave: (AbortionRecordContext) -> Boolean = { true },
    extraContext: Int? = null, blockedReason: Int = R.string.arecord_changed) {
    val scope = rememberCoroutineScope()
    var facts by remember(pig.id) { mutableStateOf<AbortionRecordContext?>(null) }
    var cause by remember(pig.id) { mutableStateOf<AbortionCause?>(null) }
    var note by remember(pig.id) { mutableStateOf("") }
    var showNote by remember(pig.id) { mutableStateOf(false) }
    var picking by remember { mutableStateOf(false) }
    var result by remember(pig.id) { mutableStateOf<AbortionRecordResult?>(null) }
    var loading by remember { mutableStateOf(true) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf(false) }
    var recovering by remember { mutableStateOf(false) }
    var recoverError by remember { mutableStateOf(false) }
    var reload by remember { mutableIntStateOf(0) }
    LaunchedEffect(pig.id, reload) {
        loading = true; error = false
        try {
            val saved = callbacks.load(pig.id, null)
            val current = initialContext?.takeIf { reload == 0 } ?: callbacks.context(pig.id)
            facts = current
            val newCycle=saved?.status==CommandStatus.SYNCED && current.eligible && current.pig.lastMatingAt?.let{
                com.sentri.nativeapp.network.TimestampInstant.seconds(it)>com.sentri.nativeapp.network.TimestampInstant.seconds(saved.input.abortionAt)
            }==true
            result=saved.takeUnless{newCycle}
            if(newCycle){cause=null;note="";showNote=false}
            result?.let { cause = it.input.cause; note = it.input.note; showNote = note.isNotBlank() }
        } catch(cancelled: CancellationException) { throw cancelled }
        catch(_: Exception) { error = true }
        finally { loading = false }
    }
    LaunchedEffect(pig.id){while(true){
        kotlinx.coroutines.delay(3000)
        if(!busy)result?.takeIf{it.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN)}?.let{saved->
            try{callbacks.load(pig.id,saved.operationId)?.let{result=it}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep original record. */}
        }
    }}
    val editable = !loading && !busy && result == null
    val requiredNote = cause == AbortionCause.OTHER
    val canSave = editable && facts?.let { it.eligible && it.exitReady && allowSave(it) } == true &&
        cause != null && (!requiredNote || note.isNotBlank())
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        SentriPanel { SentriRow(pig.earTag?.takeIf(String::isNotBlank) ?: pig.earNotch ?: stringResource(R.string.inspection_no_tag),
            facts?.productionBatch?.let { stringResource(R.string.connected_batch, it.serial) }, "tag", null) }
        if(loading) Text(stringResource(R.string.inspection_loading), color = SentriTheme.colors.muted)
        SentriPanel { SentriRow(stringResource(R.string.arecord_cause), cause?.let { stringResource(abortionCauseLabel(it)) }
            ?: stringResource(R.string.arecord_choose_cause), null, if(editable) ({ picking = true }) else null,
            Modifier.testTag("abortion-cause")) }
        if(requiredNote || showNote) SentriField(note, { note = it.take(500) }, stringResource(if(requiredNote) R.string.arecord_required_note else R.string.arecord_note),
            Modifier.testTag("abortion-note"), singleLine = false, minLines = 2, enabled = editable, optional = !requiredNote)
        else if(cause != null) SentriOptionalAction(stringResource(R.string.arecord_note), { showNote = true }, enabled = editable)
        facts?.takeIf{result?.status!=CommandStatus.SYNCED}?.let { current ->
            Text(current.productionBatch?.let { stringResource(R.string.arecord_leaves_batch, it.serial) }
                ?: stringResource(R.string.arecord_empty), color = SentriTheme.colors.muted)
            extraContext?.let { Text(stringResource(it), color = SentriTheme.colors.muted) }
            if((!current.eligible || !allowSave(current)) && result == null) Text(stringResource(blockedReason), color = SentriTheme.colors.amber)
            else if(!current.exitReady && result == null) Text(stringResource(R.string.arecord_exit_unavailable), color = SentriTheme.colors.amber)
        }
        if (showSyncStatus) result?.let { saved -> Text(stringResource(when(saved.status) {
            CommandStatus.QUEUED -> R.string.arecord_queued
            CommandStatus.SYNCED -> R.string.arecord_event_synced
            CommandStatus.IN_FLIGHT -> R.string.hrecord_syncing
            CommandStatus.UNCERTAIN -> R.string.arecord_uncertain
            CommandStatus.FAILED, CommandStatus.CONFLICTED -> R.string.hrecord_review
            CommandStatus.CANCELLED -> R.string.hrecord_cancelled
        }), color = SentriTheme.colors.muted) }
        if(error) {
            Text(stringResource(R.string.arecord_error), color = SentriTheme.colors.red)
            SentriButton(stringResource(R.string.hrecord_retry), { reload++ }, primary = false, enabled = !loading && !busy)
        }
        if(showSyncStatus && result?.status in setOf(CommandStatus.QUEUED, CommandStatus.FAILED, CommandStatus.CONFLICTED))
            SentriButton(stringResource(R.string.pq_recover), { recovering = true; recoverError = false }, primary = false, enabled = !busy)
        SentriButton(stringResource(R.string.arecord_save), {
            val snapshot = facts; val selected = cause
            if(snapshot != null && selected != null && canSave) { busy = true; error = false; scope.launch {
                try { result = callbacks.save(snapshot, AbortionRecordDraft(selected, note)) }
                catch(cancelled: CancellationException) { throw cancelled }
                catch(_: Exception) { error = true }
                finally { busy = false }
            } }
        }, Modifier.fillMaxWidth().testTag("production-abortion-save"), enabled = canSave)
    }
    if(picking) SentriSheet(stringResource(R.string.arecord_choose_cause), stringResource(R.string.home_back), stringResource(R.string.home_close), { picking = false }) {
        SentriPanel { Column { AbortionCause.entries.forEach { item ->
            SentriRow(stringResource(abortionCauseLabel(item)), if(item == AbortionCause.OTHER) stringResource(R.string.arecord_note_needed) else null,
                null, { if(cause == AbortionCause.OTHER && item != AbortionCause.OTHER) { note = ""; showNote = false }; cause = item; picking = false }, Modifier.testTag("abortion-cause-${item.name}"), selected = item == cause)
        } } }
    }
    if(recovering) SentriSheet(stringResource(R.string.pq_recover), stringResource(R.string.home_back), stringResource(R.string.home_close), { if(!busy) recovering = false }, footerContent = { close ->
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back), close, Modifier.weight(1f), primary = false, enabled = !busy)
            SentriButton(stringResource(R.string.pq_cancel_record), {
                val saved = result
                if(saved != null && !busy) { busy = true; scope.launch {
                    try { callbacks.cancel(pig.id, saved.operationId); result = null; recovering = false; reload++ }
                    catch(cancelled: CancellationException) { throw cancelled }
                    catch(_: Exception) { recoverError = true }
                    finally { busy = false }
                } }
            }, Modifier.weight(1f), enabled = !busy)
        }
    }) {
        Text(stringResource(R.string.hrecord_cancel_warning))
        if(recoverError) Text(stringResource(R.string.hrecord_cancel_error), color = SentriTheme.colors.red)
    }
}
internal fun abortionCauseLabel(cause: AbortionCause) = when(cause) {
    AbortionCause.VIRAL_INFECTION -> R.string.arecord_viral
    AbortionCause.BACTERIAL_INFECTION -> R.string.arecord_bacterial
    AbortionCause.MIXED_INFECTION -> R.string.arecord_mixed
    AbortionCause.STRESS_RESPONSE -> R.string.arecord_stress
    AbortionCause.FEED_ISSUE -> R.string.arecord_feed
    AbortionCause.OTHER -> R.string.arecord_other
}
