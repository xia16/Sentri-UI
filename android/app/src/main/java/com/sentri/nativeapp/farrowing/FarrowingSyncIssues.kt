package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.HomeSavedWork
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.offline.QueuedCommand
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

internal data class FarrowingSyncIssue(val command: QueuedCommand, val code: String?, val single: Boolean) {
    val canRebase get() = single && command.record.status == CommandStatus.CONFLICTED && code == "FARROWING_VERSION_CHANGED" &&
        (command.input as? FarrowingVisitInput)?.let { !it.afterFinish && it.counts.deaths.diedAfterBirth == 0 } == true
    val canDiscard get() = single && code != "FARROWING_OPERATION_CONFLICT" &&
        command.record.status in setOf(CommandStatus.FAILED, CommandStatus.CONFLICTED)
    val reason get() = when (code) {
        "FARROWING_VERSION_CHANGED" -> R.string.fr_sync_version_changed
        "FARROWING_OPERATION_CONFLICT" -> R.string.fr_sync_operation_conflict
        "FARROWING_INSUFFICIENT" -> R.string.fr_sync_insufficient
        "FARROWING_PHOTO_UNAVAILABLE" -> R.string.fr_mortality_photo_missing
        "FARROWING_PHOTO_REJECTED", "FARROWING_PHOTO_UPLOAD" -> R.string.fr_sync_photo_failed
        "FARROWING_SOW_DEATH_REJECTED" -> R.string.fr_sync_sow_death_rejected
        "FARROWING_NOTE_REJECTED" -> R.string.fr_note_save_failed
        else -> if (command.record.status == CommandStatus.UNCERTAIN) R.string.fr_sync_uncertain else R.string.fr_sync_rejected
    }
}

internal data class FarrowingRetryPreview(val issue: FarrowingSyncIssue, val version: Int,
    val bornAlive: Int, val bornDead: Int, val addedAlive: Int, val addedDead: Int)

@Composable internal fun FarrowingSavedWorkSheet(savedWork: HomeSavedWork?, model: FarrowingTaskViewModel?,
    sows: List<FarrowingRoomRow>, queueRevision: Int?, onClose: () -> Unit) {
    var issues by remember { mutableStateOf<List<FarrowingSyncIssue>>(emptyList()) }
    var preview by remember { mutableStateOf<FarrowingRetryPreview?>(null) }
    var discard by remember { mutableStateOf<FarrowingSyncIssue?>(null) }
    var busy by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val c = SentriTheme.colors
    LaunchedEffect(savedWork, queueRevision) {
        try { issues = model?.readSyncIssues().orEmpty() }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { failed = true }
    }
    fun act(block: suspend () -> Unit) {
        if (busy) return
        busy = true
        failed = false
        scope.launch {
            try { block(); issues = model?.readSyncIssues().orEmpty() }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { failed = true; preview = null; discard = null }
            finally { busy = false }
        }
    }
    SentriSheet(stringResource(R.string.home_saved_work), stringResource(R.string.fr_back),
        stringResource(R.string.home_close), onClose, dismissEnabled = !busy) {
        if (savedWork != null) SentriPanel { Column {
            SentriRow(stringResource(R.string.connected_saved_waiting, savedWork.waiting), null, "upload", null)
            SentriRow(stringResource(R.string.connected_saved_uploading, savedWork.uploading), null, "refresh", null)
            SentriRow(stringResource(R.string.connected_saved_attention, savedWork.attention), null, "alert", null)
            if (savedWork.farrowingWaiting > 0) SentriRow(stringResource(R.string.fr_pending_summary, savedWork.farrowingWaiting), null, "clock", null)
        } }
        if (failed) Text(stringResource(R.string.fr_sync_review_failed), fontSize = 13.sp, color = c.red)
        if (issues.isNotEmpty()) SentriPanel { Column {
            issues.forEachIndexed { index, issue ->
                if (index > 0) HorizontalDivider(Modifier.padding(horizontal = 14.dp), color = c.rule)
                Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    val pigs = issue.command.input.targetPigIds.map { id -> sows.firstOrNull { it.pig.id == id }?.let { farrowingCode(it) } ?: id }
                    val title = when (val input = issue.command.input) {
                        is FarrowingVisitInput -> if (input.afterFinish) R.string.fr_record_dead else R.string.fr_sync_record_visit
                        is FarrowingFinishInput -> R.string.fr_finish
                        is FarrowingSowDeathInput -> R.string.fr_sow_death_record
                        is FarrowingSowNoteInput -> R.string.fr_note_updated
                        is FarrowingPigletDisposition -> R.string.fr_piglets
                        else -> R.string.fr_actions
                    }
                    Text(listOf(stringResource(title), pigs.joinToString(", ")).filter(String::isNotBlank).joinToString(" · "),
                        fontSize = 14.sp, color = c.ink)
                    Text(stringResource(issue.reason), fontSize = 13.sp, color = c.muted)
                    if (model != null && (issue.canRebase || issue.canDiscard)) Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (issue.canRebase) SentriButton(stringResource(R.string.fr_sync_review),
                            { act { preview = model.reviewSyncIssue(issue) } }, Modifier.weight(1f), enabled = !busy)
                        if (issue.canDiscard) SentriButton(stringResource(R.string.fr_sync_discard), { discard = issue },
                            Modifier.weight(1f), primary = false, enabled = !busy)
                    }
                }
            }
        } }
        if (issues.any { it.command.record.status == CommandStatus.UNCERTAIN } && model != null) {
            SentriButton(stringResource(R.string.fr_sync_check_receipt), { act { model.checkSyncReceipts() } },
                Modifier.fillMaxWidth(), primary = false, enabled = !busy)
        }
    }
    preview?.let { item ->
        SentriSheet(stringResource(R.string.fr_sync_review), stringResource(R.string.fr_back), stringResource(R.string.home_close),
            { preview = null }, dismissEnabled = !busy) {
            SentriPanel { Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(stringResource(R.string.fr_sync_review_counts, item.bornAlive, item.bornDead), color = c.ink)
                Text(stringResource(R.string.fr_sync_review_delta, item.addedAlive, item.addedDead), color = c.muted)
            } }
            SentriButton(stringResource(R.string.fr_sync_submit_again), { act { model?.applySyncReview(item); preview = null } },
                Modifier.fillMaxWidth(), enabled = !busy)
        }
    }
    discard?.let { issue ->
        SentriSheet(stringResource(R.string.fr_sync_discard), stringResource(R.string.fr_back), stringResource(R.string.home_close),
            { discard = null }, dismissEnabled = !busy) {
            Text(stringResource(R.string.fr_sync_discard_confirm), color = c.muted)
            SentriButton(stringResource(R.string.fr_sync_discard), { act { model?.discardSyncIssue(issue); discard = null } },
                Modifier.fillMaxWidth(), enabled = !busy, destructive = true)
        }
    }
}
