package com.sentri.nativeapp.home

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.ProductionTaskStatus

@Composable internal fun HeatTaskEndSheet(taskId: String, model: HomeEstrusDetailViewModel?, onBack: () -> Unit, onClose: () -> Unit) {
    val state = model?.ending?.collectAsStateWithLifecycle()?.value ?: HeatEndUi(error = true)
    LaunchedEffect(taskId) { model?.reviewEnding() }
    SentriSheet(stringResource(R.string.ht_end_review), stringResource(R.string.home_back), stringResource(R.string.home_close),
        onBack, onClose = onClose) {
        HeatTaskEndContent(state, { model?.reviewEnding() }, { model?.endTask(it) })
    }
}


@Composable internal fun HeatTaskEndContent(state: HeatEndUi, onReview: () -> Unit, onEnd: (HeatEndReview) -> Unit) {
    val review = state.review
    var accepted by remember(review) { mutableStateOf(false) }
    when {
        state.loading || state.busy -> SentriInlineLoading(stringResource(if (state.busy) R.string.ht_ending else R.string.ht_end_checking))
        state.result?.status == CommandStatus.SYNCED || review?.previous?.status == CommandStatus.SYNCED -> {
            Text(stringResource(R.string.ht_task_ended), color = SentriTheme.colors.green)
            (state.result ?: review?.previous)?.removedCount?.let { count ->
                Text(stringResource(R.string.ht_removed_count, count))
            }
        }
        state.result != null -> {
            Text(stringResource(if (state.result.status == CommandStatus.UNCERTAIN) R.string.ht_end_uncertain else R.string.ht_end_not_sent), color = SentriTheme.colors.amber)
            SentriButton(stringResource(R.string.ht_recheck), onReview, Modifier.fillMaxWidth(), primary = false)
        }
        state.error -> {
            Text(stringResource(R.string.ht_end_check_failed), color = SentriTheme.colors.red)
            SentriButton(stringResource(R.string.ht_recheck), onReview, Modifier.fillMaxWidth(), primary = false)
        }
        review != null -> {
            Text(stringResource(R.string.ht_end_counts, review.members.size - review.remaining.size, review.remaining.size))
            if (review.metadata.status == ProductionTaskStatus.COMPLETED) Text(stringResource(R.string.ht_task_ended))
            else {
                if (review.pending > 0) Text(stringResource(R.string.ht_end_blocked, review.pending), color = SentriTheme.colors.amber)
                if (review.previous?.status == CommandStatus.UNCERTAIN) Text(stringResource(R.string.ht_end_uncertain), color = SentriTheme.colors.amber)
                if (review.metadata.status.name !in heatEndStatuses) Text(stringResource(R.string.ht_end_not_running), color = SentriTheme.colors.muted)
                Row {
                    Checkbox(accepted, { accepted = it }, enabled = review.ready)
                    Text(stringResource(if (review.remaining.isEmpty()) R.string.ht_end_ack_empty else R.string.ht_end_ack, review.remaining.size), Modifier.padding(top = 12.dp))
                }
                SentriButton(stringResource(R.string.ht_end_task), { onEnd(review) }, Modifier.fillMaxWidth(),
                    enabled = accepted && review.ready, destructive = true)
                SentriButton(stringResource(R.string.ht_recheck), onReview, Modifier.fillMaxWidth(), primary = false)
            }
        }
    }
}
