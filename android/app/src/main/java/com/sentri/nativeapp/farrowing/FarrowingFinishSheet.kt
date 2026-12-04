package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun FarrowingFinishSheet(code: String, litter: FarrowingLitterTotals?, visit: FarrowingVisitDraft,
    draft: FarrowingFinishDraft, loaded: Boolean, saving: Boolean, failed: Boolean, sourceChanged: Boolean,
    onChange: (FarrowingFinishDraft) -> Unit, onBack: () -> Unit,
    onCommit: (() -> Unit)? = null, onClose: () -> Unit = onBack, place: String = "", outstandingWork: Int? = 0,
    localOnly: Boolean = false, committing: Boolean = false, commitFailed: Boolean = false, allowEmpty: Boolean = false) {
    val c = SentriTheme.colors
    val keyboard = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
    val focus = androidx.compose.ui.platform.LocalFocusManager.current
    val ready = loaded && !saving && !failed && !committing && !sourceChanged && visit.empty && outstandingWork == 0 && litter != null &&
        !litter.finished && (allowEmpty || litter.born > 0) && draft.details(litter.alive) != null && onCommit != null
    val reason = when {
        sourceChanged -> R.string.fr_source_changed
        !visit.empty -> R.string.fr_finish_blocked
        outstandingWork == null -> R.string.fr_end_queue_unavailable
        outstandingWork > 0 -> R.string.fr_finish_pending_work
        failed -> R.string.fr_draft_error
        litter == null -> R.string.fr_alive_unavailable
        else -> R.string.fr_save_unavailable
    }
    SentriSheet(stringResource(R.string.fr_finish), stringResource(R.string.fr_back), stringResource(R.string.home_close), onBack, onClose = onClose, avoidIme = true,
        centeredTitle = true, compactHeader = true, leadingClose = true, dismissEnabled = !committing,
        headerAction = if (draft != FarrowingFinishDraft()) ({
            TextButton({ onChange(FarrowingFinishDraft()) }, enabled = !saving) { Text(stringResource(R.string.fr_clear), color = c.ink) }
        }) else null,
        footerContent = { back -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            SentriButton(stringResource(R.string.fr_back), back, Modifier.width(88.dp).height(56.dp).testTag("farrowing-finish-back"), primary = false,
                enabled = !committing, leadingIcon = "back", contentPadding = PaddingValues(horizontal = 10.dp), maxLines = 1)
            val caption = R.string.fr_hold_finish
            SentriHoldButton(stringResource(R.string.fr_finish), stringResource(caption),
                { onCommit?.invoke() }, Modifier.weight(1f).height(56.dp).testTag("farrowing-finish-hold"), enabled = ready,
                singleLine = true, guardKey = listOf(code, litter, visit, draft, sourceChanged, outstandingWork))
        } }) {
        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            SentriPanel { Row(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                listOf(R.string.fr_born to litter?.born, R.string.fr_alive_now to litter?.alive, R.string.fr_dead_total to litter?.deaths?.total).forEach { (label, count) ->
                    Column { Text(stringResource(label), fontSize = 12.sp, color = c.muted); Text(count?.toString() ?: "—", fontSize = 24.sp, fontFamily = SentriType.mono) }
                }
            } }
            if (!ready && reason !in setOf(R.string.fr_end_queue_unavailable, R.string.fr_finish_pending_work, R.string.fr_save_unavailable))
                Text(stringResource(reason), fontSize = 12.sp, color = c.amber)
            if (commitFailed) Text(stringResource(R.string.fr_finish_local_failed), fontSize = 12.sp, color = c.red)
            Text(stringResource(R.string.fr_piglet_condition), fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            SentriPanel { Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                val alive = litter?.alive
                SentriStepper(stringResource(R.string.fr_weak), draft.weak, 0,
                    maxOf(draft.weak, (alive ?: 0) - draft.deformed), { onChange(draft.copy(weak = it)) }, enabled = loaded && !sourceChanged && alive != null)
                SentriStepper(stringResource(R.string.fr_deformed), draft.deformed, 0,
                    maxOf(draft.deformed, (alive ?: 0) - draft.weak), { onChange(draft.copy(deformed = it)) }, enabled = loaded && !sourceChanged && alive != null)
                androidx.compose.material3.HorizontalDivider(color = c.rule)
                Row(Modifier.fillMaxWidth().heightIn(min = 56.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                    Text(stringResource(R.string.fr_assisted), Modifier.weight(1f), fontSize = 16.sp, color = c.ink)
                    Row(Modifier.width(156.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(false to R.string.fr_no, true to R.string.fr_yes).forEach { (value, label) ->
                        androidx.compose.material3.Surface(onClick = { onChange(draft.copy(assisted = value)) },
                            enabled = loaded && !sourceChanged, shape = androidx.compose.foundation.shape.RoundedCornerShape(12.dp),
                            color = c.paper, border = androidx.compose.foundation.BorderStroke(if (draft.assisted == value) 2.dp else 1.dp,
                                if (draft.assisted == value) c.ink else c.controlBorder),
                            modifier = Modifier.weight(1f).height(48.dp)) {
                            Box(contentAlignment = androidx.compose.ui.Alignment.Center) {
                                Text(stringResource(label), fontSize = 14.sp, color = c.ink)
                            }
                        }
                    }
                    }
                }
                androidx.compose.material3.HorizontalDivider(color = c.rule)
                Row(Modifier.fillMaxWidth(), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    FlowRow(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(stringResource(R.string.fr_litter_weight), fontSize = 16.sp, color = c.ink)
                        Text(stringResource(R.string.sentri_field_optional), Modifier,
                            fontSize = 12.sp, color = c.muted)
                    }
                    SentriField(draft.weightText, { onChange(draft.copy(weightText = it.take(32))) }, stringResource(R.string.fr_litter_weight),
                        modifier = Modifier.width(156.dp).testTag("farrowing-finish-weight"), unit = "kg", showLabel = false,
                        placeholder = "—", trailingText = "kg", textStyle = androidx.compose.ui.text.TextStyle(
                            fontFamily = SentriType.mono, fontSize = 21.sp, color = c.ink),
                        enabled = loaded && !sourceChanged, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal,
                            imeAction = androidx.compose.ui.text.input.ImeAction.Done),
                        keyboardActions = androidx.compose.foundation.text.KeyboardActions(onDone = { keyboard?.hide(); focus.clearFocus() }),
                        error = if (draft.weightText.isNotBlank() && draft.details(alive ?: Int.MAX_VALUE) == null)
                            stringResource(R.string.fr_weight_invalid) else null)
                }
            } }
        }
    }
}
