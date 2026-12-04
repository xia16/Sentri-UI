package com.sentri.nativeapp.inspection

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.network.TimestampInstant

internal fun healthCareLabel(care: ConditionCare): Int = when(care) {
    ConditionCare.NO_ACTION_NEEDED -> R.string.inspection_verify_none
    ConditionCare.MONITOR -> R.string.inspection_verify_monitor
    ConditionCare.TREAT_IN_PLACE -> R.string.inspection_verify_treat
    ConditionCare.MOVE_TO_HOSPITAL_PEN -> R.string.inspection_filter_hospital
}
internal fun healthStatusLabel(status: ConditionStatus): Int = when(status) {
    ConditionStatus.ACTIVE -> R.string.hu_active
    ConditionStatus.RECOVERED -> R.string.inspection_verify_recover
    ConditionStatus.ENTERED_IN_ERROR -> R.string.inspection_verify_correction
}
internal fun healthTaskStatusLabel(status: String): Int = when (status) {
    "InProgress" -> R.string.hu_task_pending
    "Done", "Completed" -> R.string.hu_task_done
    "Skipped" -> R.string.hu_task_skipped
    "Terminated" -> R.string.hu_task_terminated
    else -> R.string.hu_task_unknown
}
internal fun healthDisplayTime(value: String): String = penEventTime(value)?.let {
    java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM, java.text.DateFormat.SHORT).format(java.util.Date(it))
} ?: value
@Composable internal fun HealthHint(text: String) {
    Text(text, fontFamily = SentriType.sans, fontSize = 12.sp, lineHeight = 18.sp, color = SentriTheme.colors.muted)
}

@Composable internal fun HealthSavedFeedback(title: String, detail: String) {
    SentriToast(title, detail, Modifier.testTag("health-saved-feedback"), icon = "check")
}

/** Full-page capture or a short single-pig drawer, matching the prototype's presentation decision. */
@Composable internal fun HealthSurface(title: String, page: Boolean, onBack: () -> Unit,
    footer: (@Composable (() -> Unit) -> Unit)?, dock: (@Composable () -> Unit)? = null,
    subject: String? = null, subjectHeader: (@Composable () -> Unit)? = null, backEnabled: Boolean = true, content: @Composable ColumnScope.() -> Unit) {
    val c = SentriTheme.colors
    if (page) {
        val motion = remember { MutableTransitionState(false).apply { targetState = true } }
        var closing by remember { mutableStateOf(false) }
        val leave = { closing = true; motion.targetState = false }
        LaunchedEffect(motion.isIdle, motion.currentState, closing) {
            if (closing && motion.isIdle && !motion.currentState) onBack()
        }
        BackHandler(enabled = backEnabled, onBack = leave)
        SentriPageWindow(motion, onBack = leave.takeIf { backEnabled }) { SentriPageLayer(motion) {
            Column(Modifier.fillMaxSize().background(c.background).imePadding().testTag("health-page")
                .then(if(!backEnabled)Modifier.clearAndSetSemantics{}else Modifier)) {
                Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    SentriIconButton("back", stringResource(R.string.home_back), leave)
                    Text(title, Modifier.weight(1f).padding(start = 12.dp), fontFamily = SentriType.sans, fontSize = 20.sp,
                        fontWeight = FontWeight.Medium, color = c.ink)
                }
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 18.dp, vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(18.dp), content = content)
                if (dock != null) Column(Modifier.fillMaxWidth().background(c.paper).padding(horizontal = 18.dp, vertical = 8.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)) { dock() }
                if (footer != null) Column(Modifier.fillMaxWidth().background(c.paper).padding(horizontal = 18.dp, vertical = 14.dp)) { footer(leave) }
            }
        }
    } } else SentriSheet(title, stringResource(R.string.home_back), stringResource(R.string.home_close), onBack,
        avoidIme = true, centeredTitle = true, dismissEnabled = true,
        compactHeader = subjectHeader != null, headerContent = subjectHeader ?: subject?.let { { Text(it, Modifier.fillMaxWidth(), textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            fontFamily = SentriType.mono, fontSize = 12.sp, color = c.muted) } },
        footerContent = footer) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp), content = content)
    }
}

@Composable internal fun HealthChoice(title: String, options: List<Pair<String, String>>, selected: String?,
    onBack: () -> Unit, onPick: (String) -> Unit) {
    SentriSheet(title, stringResource(R.string.home_back), stringResource(R.string.home_close), onBack,
        centeredTitle = true, footerContent = { back -> SentriButton(stringResource(R.string.home_back),back,Modifier.fillMaxWidth(),primary=false,leadingIcon="back") }) {
        SentriPanel(Modifier.fillMaxWidth()) { Column { options.forEach { (id, name) ->
            SentriRow(name, null, null, { onPick(id) }, selected = selected == id)
        } } }
    }
}

@Composable internal fun HealthCommit(label: String, enabled: Boolean, busy: Boolean, page: Boolean,
    onBack: () -> Unit, onSave: () -> Unit) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        if (!page) SentriButton(stringResource(R.string.home_back), onBack, Modifier.width(112.dp),primary=false,leadingIcon="back",enabled=!busy)
        SentriButton(if(busy) stringResource(R.string.hu_saving) else label,onSave,Modifier.weight(1f).testTag("health-save"),enabled=enabled&&!busy)
    }
}

@Composable internal fun HealthNote(draft: InspectionHealthDraft, inline: Boolean, limit: Int = 500) {
    if (!inline) Box(Modifier.widthIn(max = 176.dp).testTag("health-note-action")) {
        SentriOptionalAction(stringResource(R.string.inspection_verify_note), { draft.noteOpen = true },
            value = draft.note, onClear = { draft.note = ""; draft.noteEdited = true })
    } else Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(stringResource(R.string.inspection_verify_note), fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.ink)
            Text(stringResource(R.string.sentri_field_optional), fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted)
        }
        SentriField(draft.note, { draft.note = it.take(limit); draft.noteEdited = true }, stringResource(R.string.inspection_verify_note),
            Modifier.testTag("health-note"), singleLine = false, minLines = 1, maxLines = 5, showLabel = false,
            hint = if (limit == 200 && draft.note.length >= 160) stringResource(R.string.treatment_draft_note_count, draft.note.length) else null)
    }
}

/** The editor owns an uncommitted copy. Back, scrim and system Back discard it. */
@Composable internal fun HealthNoteEditor(draft: InspectionHealthDraft, onBack: () -> Unit) {
    var value by remember(draft) { mutableStateOf(draft.note) }
    var applying by remember { mutableStateOf(false) }
    SentriSheet(stringResource(R.string.inspection_verify_note), stringResource(R.string.home_back),
        stringResource(R.string.home_close), {
            if (applying) { draft.note = value.trim(); draft.noteEdited = true }
            onBack()
        }, onClose = onBack, centeredTitle = true, avoidIme = true,
        footerContent = { dismiss ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                SentriButton(stringResource(R.string.home_back), dismiss, Modifier.width(112.dp), primary = false, leadingIcon = "back")
                SentriButton(stringResource(R.string.ir_done), { applying = true; dismiss() },
                    Modifier.weight(1f).testTag("health-note-done"), enabled = value.trim() != draft.note.trim())
            }
        }) {
        SentriField(value, { value = it.take(500) }, stringResource(R.string.inspection_verify_note),
            Modifier.testTag("health-note"), singleLine = false, minLines = 3, maxLines = 5, showLabel = false)
    }
}

@Composable internal fun HealthPigPreviews(pigs: List<PigProfile>, snapshot: HealthSnapshot, draft: InspectionHealthDraft, chinese: Boolean) {
    SentriPanel(Modifier.fillMaxWidth().testTag("health-pig-previews")) { Column {
        Text(stringResource(R.string.hu_pigs), Modifier.padding(14.dp), fontFamily=SentriType.sans, fontWeight=FontWeight.Medium)
        pigs.forEach { pig ->
            val workspace = snapshot.pigs.firstOrNull { it.pigId==pig.id }
            val serverActive = workspace?.lifecycle == "ACTIVE"
            val conditions = workspace?.conditions.orEmpty().filter { it.status==ConditionStatus.ACTIVE }
            val match = conditions.firstOrNull { it.referenceKey()==draft.target }
            val changed = healthChangedFindings(snapshot,draft).any { it.pigId==pig.id }
            HorizontalDivider(color=SentriTheme.colors.line)
            Row(Modifier.fillMaxWidth().padding(end=12.dp),verticalAlignment=Alignment.CenterVertically) {
                Checkbox(pig.id !in draft.excluded && serverActive,{ checked -> draft.excluded=if(checked) draft.excluded-pig.id else draft.excluded+pig.id },
                    Modifier.testTag("health-include-${pig.id}"),enabled=serverActive,colors=CheckboxDefaults.colors(checkedColor=androidx.compose.ui.graphics.Color(0xFF258048)))
                Column(Modifier.weight(1f).padding(vertical=10.dp)) {
                    Text(healthPigLabel(pig),fontFamily=SentriType.mono,fontSize=14.sp,fontWeight=FontWeight.SemiBold)
                    HealthHint(inspectionRosterDetail(pig))
                }
                val meta = when {
                    !serverActive -> stringResource(R.string.inspection_verify_inactive)
                    pig.id in draft.excluded -> stringResource(R.string.hu_excluded)
                    draft.target==null -> conditions.joinToString(", ") { it.label(chinese) }.ifBlank { stringResource(R.string.hu_nothing_open) }
                    match==null -> stringResource(R.string.hu_no_matching_condition)
                    !changed -> stringResource(R.string.hu_unchanged)
                    else -> ""
                }
                if(meta.isNotEmpty()) Text(meta,Modifier.widthIn(max=145.dp),fontSize=11.sp,fontFamily=SentriType.sans,
                    color=SentriTheme.colors.muted,maxLines=2,overflow=TextOverflow.Ellipsis)
            }
        }
    } }
}

@Composable internal fun HealthConditionDetail(condition: PigCondition) {
    val c=SentriTheme.colors
    val icon=when(condition.care) { ConditionCare.MONITOR->"monitor"; ConditionCare.TREAT_IN_PLACE->"treat"; ConditionCare.MOVE_TO_HOSPITAL_PEN->"hospital"; else->"note" }
    Row(horizontalArrangement=Arrangement.spacedBy(12.dp),verticalAlignment=Alignment.CenterVertically) {
        Box(Modifier.size(36.dp).background(if(condition.care==ConditionCare.MOVE_TO_HOSPITAL_PEN)c.redWash else c.amberWash,RoundedCornerShape(10.dp)),contentAlignment=Alignment.Center) {
            SentriIcon(icon,null,Modifier.size(20.dp),c.ink)
        }
        Column { Text(stringResource(healthCareLabel(condition.care)),fontFamily=SentriType.sans,fontSize=14.sp)
            val days=healthDay(condition.startedAt)
            if(days!=null) HealthHint(stringResource(R.string.hu_day,days.toInt()))
        }
    }
    if(!condition.note.isNullOrBlank()) Text(condition.note,fontFamily=SentriType.sans,fontSize=13.sp)
    if(condition.status != ConditionStatus.ACTIVE) HealthHint(stringResource(healthStatusLabel(condition.status)))
    val recorded = penEventTime(condition.startedAt)?.let { java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM, java.text.DateFormat.SHORT).format(java.util.Date(it)) } ?: condition.startedAt
    HealthHint(stringResource(R.string.hu_recorded,listOfNotNull(recorded,condition.recordedBy?.takeIf(String::isNotBlank)).joinToString(" · ")))
    if(condition.status != ConditionStatus.ACTIVE) {
        condition.closedAt?.let { time ->
            val closed = penEventTime(time)?.let { java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM, java.text.DateFormat.SHORT).format(java.util.Date(it)) } ?: time
            HealthHint(stringResource(R.string.hu_closed_at,listOfNotNull(closed,condition.closedBy?.takeIf(String::isNotBlank)).joinToString(" · ")))
        }
        condition.closureNote?.takeIf(String::isNotBlank)?.let { HealthHint(stringResource(R.string.hu_closure_note,it)) }
    }
}
