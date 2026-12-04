package com.sentri.nativeapp.inspection

import android.app.DatePickerDialog
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import java.math.BigDecimal
import java.math.RoundingMode
import java.util.Calendar
import java.util.Locale

internal fun feedBlockLabel(block: FeedBlock) = when (block) {
    FeedBlock.INACTIVE -> R.string.feed_adjust_inactive
    FeedBlock.AD_LIB -> R.string.feed_adjust_ad_lib
    FeedBlock.NO_PLAN -> R.string.feed_adjust_no_plan
}
internal fun feedKg(value: BigDecimal?) = value?.setScale(2, RoundingMode.HALF_UP)?.toPlainString() ?: "—"
private fun feedModeLabel(mode: FeedEditMode) = when (mode) {
    FeedEditMode.HOLD -> R.string.feed_adjust_hold
    FeedEditMode.STOP -> R.string.feed_adjust_stop
    else -> R.string.feed_adjust_follow
}
private fun percentLabel(value: BigDecimal) = (if (value.signum() > 0) "+" else "") + value.stripTrailingZeros().toPlainString()

/** Same subjects and feeding semantics as feed-plan.editor; all allowances are labelled samples. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun FeedAdjustmentPage(pigs: List<FeedPig>, draft: FeedEditDraft,
    onDraftChange: (FeedEditDraft) -> Unit, onDismiss: () -> Unit, onSave: () -> Unit, onClose: () -> Unit = onDismiss,
    showSampleBadge: Boolean = true) {
    var expanded by remember { mutableStateOf(true) }
    var modePicker by remember { mutableStateOf(false) }
    var optional by remember { mutableStateOf<String?>(null) }
    var optionalDrafts by remember { mutableStateOf(emptyMap<String, String>()) }
    val colors = SentriTheme.colors
    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    val eligible = pigs.filter { it.block == null }
    val displayMode = draft.displayMode(pigs)
    val disabledPercent = displayMode in setOf(FeedEditMode.HOLD, FeedEditMode.STOP)
    val mixed = draft.mode == FeedEditMode.KEEP && draft.mixed(pigs)
    if (modePicker) {
        SentriSheet(stringResource(R.string.feed_adjust_feeding_mode), stringResource(R.string.home_back),
            stringResource(R.string.home_close), { modePicker = false }, onClose = onClose) {
            Column { listOf(FeedEditMode.ADJUST, FeedEditMode.HOLD, FeedEditMode.STOP).forEach { mode ->
                SentriRow(stringResource(feedModeLabel(mode)), null, null, {
                    onDraftChange(draft.chooseMode(mode)); modePicker = false
                }, selected = displayMode == mode || displayMode == FeedEditMode.RESET && mode == FeedEditMode.ADJUST)
            } }
        }
    }
    optional?.let { field ->
        FeedOptionalSheet(field, optionalDrafts[field] ?: if (field == "date") draft.until else draft.note,
            onChange = { value -> optionalDrafts = optionalDrafts + (field to value) },
            original = if (field == "date") draft.until else draft.note,
            onDismiss = { optional = null }, onClose = { optional = null }, onCommit = { value ->
                onDraftChange(if (field == "date") draft.copy(until = value) else draft.copy(note = value))
                optionalDrafts = optionalDrafts - field; optional = null
            })
    }
    FeedPageFrame(stringResource(R.string.inspection_action_feed), eligible.size,
        modalOpen = modePicker || optional != null,
        onBack = onDismiss, onSave = { focus.clearFocus(); keyboard?.hide(); onSave() },
        saveEnabled = draft.valid(pigs)) {
        Column(Modifier.fillMaxSize()) {
            Box(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 18.dp, vertical = 10.dp)) {
                Surface(Modifier.fillMaxWidth().testTag("feed-pig-card"), color = colors.paper,
                    shape = RoundedCornerShape(16.dp), border = BorderStroke(1.dp, colors.line)) {
                    Column {
                        Row(Modifier.fillMaxWidth().background(colors.surface).padding(horizontal = 14.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically) {
                            Text(stringResource(R.string.feed_adjust_pigs), fontFamily = SentriType.sans,
                                fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                            if (showSampleBadge) Text(stringResource(R.string.feed_adjust_sample_badge), Modifier.padding(start = 6.dp),
                                fontFamily = SentriType.sans, fontSize = 10.sp, color = colors.muted)
                            Spacer(Modifier.weight(1f))
                            Text(stringResource(R.string.feed_adjust_daily), fontFamily = SentriType.sans,
                                fontSize = 10.sp, color = colors.muted)
                        }
                        HorizontalDivider(color = colors.rule)
                        LazyColumn(Modifier.weight(1f, fill = false).testTag("feed-pigs")) {
                            items(pigs, key = FeedPig::id) { pig -> FeedPigPreview(pig, draft) }
                        }
                    }
                }
            }
            if (eligible.isEmpty()) {
                Text(stringResource(R.string.feed_adjust_none_available), Modifier.padding(vertical = 16.dp),
                    fontFamily = SentriType.sans, fontSize = 14.sp, color = colors.ink)
            } else {
                HorizontalDivider(color = colors.line)
                Surface(color = colors.paper) {
                    Column(Modifier.padding(horizontal = 18.dp, vertical = 4.dp)) {
                        val toggleLabel = stringResource(if (expanded) R.string.feed_adjust_collapse else R.string.feed_adjust_expand)
                        Surface(onClick = { expanded = !expanded }, color = colors.paper,
                            modifier = Modifier.fillMaxWidth().heightIn(min = 44.dp)
                                .testTag("feed-adjustment-toggle").semantics { contentDescription = toggleLabel }) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(stringResource(R.string.feed_adjust_adjustment), Modifier.weight(1f),
                                    fontFamily = SentriType.sans, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                                if (!expanded) Text(if (mixed) stringResource(R.string.feed_adjust_mixed)
                                    else stringResource(feedModeLabel(displayMode)), fontSize = 12.sp, color = colors.muted)
                                SentriIcon("chevron", null, Modifier.size(18.dp).rotate(if (expanded) -90f else 90f), colors.muted)
                            }
                        }
                        AnimatedVisibility(expanded) {
                            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(Modifier.fillMaxWidth().heightIn(min = 32.dp), verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Text(stringResource(R.string.feed_adjust_feeding_mode), Modifier.weight(1f),
                                        fontFamily = SentriType.sans, fontSize = 12.sp, lineHeight = 18.sp)
                                    Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically) {
                                        Text(stringResource(R.string.feed_adjust_percent), Modifier.weight(1f),
                                            fontFamily = SentriType.sans, fontSize = 12.sp, lineHeight = 18.sp)
                                        Box(Modifier.widthIn(min = 44.dp).heightIn(min = 32.dp).testTag("feed-reset")
                                            .clickable { onDraftChange(draft.setPercent("0")) }, contentAlignment = Alignment.CenterEnd) {
                                            Text(stringResource(R.string.feed_adjust_clear_short), fontFamily = SentriType.sans, fontSize = 12.sp)
                                        }
                                    }
                                }
                                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Surface(onClick = { modePicker = true }, modifier = Modifier.weight(1f).heightIn(min = 48.dp).testTag("feed-mode"),
                                        color = colors.paper, border = BorderStroke(1.dp, colors.controlBorder), shape = RoundedCornerShape(12.dp)) {
                                        Row(Modifier.padding(horizontal = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                                            Text(stringResource(feedModeLabel(displayMode)), Modifier.weight(1f), fontFamily = SentriType.sans,
                                                fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            SentriIcon("chevron", null, Modifier.size(16.dp), colors.muted)
                                        }
                                    }
                                    Box(Modifier.weight(1f)) {
                                        SentriField(if (disabledPercent) "" else draft.percent, { onDraftChange(draft.setPercent(it)) },
                                            stringResource(R.string.feed_adjust_percent), Modifier.testTag("feed-percent"),
                                            enabled = !disabledPercent, showLabel = false, showSupportingText = false,
                                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                            textStyle = TextStyle(fontFamily = SentriType.mono, fontSize = 16.sp, color = colors.ink))
                                        if (mixed && !disabledPercent && draft.percent.isBlank()) Text(stringResource(R.string.feed_adjust_mixed),
                                            Modifier.align(Alignment.CenterStart).padding(start = 12.dp),
                                            fontFamily = SentriType.sans, fontSize = 14.sp, color = colors.muted)
                                    }
                                }
                                Slider(value = (draft.percent.toFloatOrNull()?.takeIf { it.isFinite() } ?: 0f).coerceIn(-50f, 50f),
                                    onValueChange = { onDraftChange(draft.setPercent((kotlin.math.round(it / 5f).toInt() * 5).toString())) },
                                    enabled = !disabledPercent, valueRange = -50f..50f, steps = 0,
                                    thumb = { Box(Modifier.size(16.dp).background(if (disabledPercent) colors.disabledInk else colors.rowIconInk, CircleShape)) },
                                    track = { slider -> Canvas(Modifier.fillMaxWidth().height(4.dp)) {
                                        val fraction = ((slider.value + 50f) / 100f).coerceIn(0f, 1f)
                                        drawLine(colors.disabledBorder, Offset(0f, size.height / 2), Offset(size.width, size.height / 2), strokeWidth = size.height, cap = StrokeCap.Round)
                                        drawLine(if (disabledPercent) colors.disabledInk else colors.rowIconInk, Offset(0f, size.height / 2),
                                            Offset(size.width * fraction, size.height / 2), strokeWidth = size.height, cap = StrokeCap.Round)
                                    } }, modifier = Modifier.fillMaxWidth().height(32.dp).testTag("feed-slider"))
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    listOf("−50%", "0", "+50%").forEach { Text(it, fontFamily = SentriType.mono, fontSize = 10.sp, color = colors.muted) }
                                }
                                val hint = when {
                                    displayMode == FeedEditMode.HOLD -> R.string.feed_adjust_held_hint
                                    displayMode == FeedEditMode.STOP -> R.string.feed_adjust_stopped_hint
                                    mixed -> R.string.feed_adjust_mixed_hint
                                    draft.mode == FeedEditMode.ADJUST && draft.percent.toBigDecimalOrNull()?.let {
                                        it >= (-50).toBigDecimal() && it <= 50.toBigDecimal() } != true -> R.string.feed_adjust_percent_error
                                    else -> R.string.feed_adjust_percent_hint
                                }
                                Text(stringResource(hint), fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)
                                Row(Modifier.fillMaxWidth().padding(bottom = 6.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    SentriOptionalAction(stringResource(R.string.feed_adjust_end), { optional = "date" },
                                        Modifier.weight(1f).testTag("feed-date"), value = draft.until,
                                        onClear = { optionalDrafts = optionalDrafts - "date"; onDraftChange(draft.copy(until = "")) })
                                    SentriOptionalAction(stringResource(R.string.feed_adjust_add_note), { optional = "note" },
                                        Modifier.weight(1f).testTag("feed-note"), value = draft.note,
                                        onClear = { optionalDrafts = optionalDrafts - "note"; onDraftChange(draft.copy(note = "")) })
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable private fun FeedPageFrame(title: String, eligible: Int, onBack: () -> Unit,
    onSave: () -> Unit, saveEnabled: Boolean, modalOpen: Boolean = false, content: @Composable () -> Unit) {
    val visible = remember { MutableTransitionState(false) }
    var exit by remember { mutableStateOf<String?>(null) }
    val latestBack by rememberUpdatedState(onBack)
    val latestSave by rememberUpdatedState(onSave)
    val colors = SentriTheme.colors
    val saveDescription = stringResource(R.string.feed_adjust_save, eligible)
    val goBack = { if (exit == null) { exit = "back"; visible.targetState = false }; Unit }
    BackHandler(enabled = !modalOpen, onBack = goBack)
    LaunchedEffect(Unit) { visible.targetState = true }
    LaunchedEffect(exit, visible.isIdle, visible.currentState) {
        if (exit != null && visible.isIdle && !visible.currentState) {
            if (exit == "save") latestSave() else latestBack()
        }
    }
    SentriPageWindow(visible, onBack = goBack.takeUnless { modalOpen }) { SentriPageLayer(visible, modifier = Modifier.fillMaxSize().testTag("feed-page")
        .then(if (modalOpen) Modifier.clearAndSetSemantics {} else Modifier)) {
        Surface(Modifier.fillMaxSize(), color = colors.background) {
            Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding()) {
                Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    SentriIconButton("back", stringResource(R.string.home_back), goBack)
                    Column(Modifier.padding(start = 12.dp)) {
                        Text(title, fontFamily = SentriType.sans, fontSize = 18.sp, lineHeight = 26.sp, fontWeight = FontWeight.Medium)
                    }
                }
                Column(Modifier.weight(1f)) { content() }
                HorizontalDivider(color = colors.line)
                SentriButton(stringResource(R.string.feed_adjust_apply), {
                    if (exit == null) { exit = "save"; visible.targetState = false }
                }, Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 12.dp).testTag("feed-save").semantics { contentDescription = saveDescription },
                    enabled = saveEnabled && exit == null)
            }
        }
    } }
}

@Composable private fun FeedPigPreview(pig: FeedPig, draft: FeedEditDraft) {
    val colors = SentriTheme.colors
    val proposed = draft.proposed(pig)
    val delta = proposed?.let { next -> pig.amount?.let { next - it } }
    val state = when { pig.stopped -> stringResource(R.string.feed_adjust_no_feed)
        pig.held != null -> stringResource(R.string.feed_adjust_hold)
        else -> null }
    Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(pig.label, Modifier.weight(1f), fontFamily = SentriType.mono, fontSize = 14.sp,
                fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (pig.block == null) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(feedCompactKg(pig.amount), fontFamily = SentriType.mono, fontSize = 14.sp, color = colors.muted)
                Text("→", fontSize = 13.sp, color = colors.muted)
                Text(feedCompactKg(proposed), fontFamily = SentriType.mono, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            }
        }
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(stringResource(if (pig.adLib) R.string.feed_adjust_grower_plan else R.string.feed_adjust_gestation_plan),
                    fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (state != null && pig.block == null && draft.mode == FeedEditMode.KEEP)
                    Text(state, fontFamily = SentriType.sans, fontSize = 10.sp, color = colors.muted)
            }
            if (pig.block != null) Text(stringResource(feedBlockLabel(pig.block!!)), Modifier.widthIn(max = 168.dp),
                fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)
            else if (delta != null && delta.signum() != 0) Surface(color = if (delta.signum() > 0) colors.greenWash else colors.well,
                shape = RoundedCornerShape(4.dp)) {
                Text(stringResource(R.string.feed_adjust_delta, (if (delta.signum() > 0) "+" else "") + feedCompactKg(delta)),
                    Modifier.padding(horizontal = 5.dp, vertical = 2.dp), fontFamily = SentriType.sans, fontSize = 10.sp, color = colors.rowIconInk)
            } else Text(if (delta == null) "—" else stringResource(R.string.feed_adjust_unchanged),
                fontFamily = SentriType.sans, fontSize = 10.sp, color = colors.muted)
        }
    }
    HorizontalDivider(color = colors.rule)
}

private fun feedCompactKg(value: BigDecimal?) = value?.setScale(2, RoundingMode.HALF_UP)?.stripTrailingZeros()?.toPlainString() ?: "—"

@Composable private fun FeedOptionalSheet(field: String, value: String, onChange: (String) -> Unit,
    original: String, onDismiss: () -> Unit, onClose: () -> Unit, onCommit: (String) -> Unit) {
    val date = field == "date"
    val context = LocalContext.current
    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    var dateDialog by remember { mutableStateOf<DatePickerDialog?>(null) }
    DisposableEffect(Unit) { onDispose { dateDialog?.dismiss() } }
    SentriSheet(stringResource(if (date) R.string.feed_adjust_date_title else R.string.feed_adjust_note_title),
        stringResource(R.string.home_back), stringResource(R.string.home_close), onDismiss, onClose = onClose, avoidIme = true,
        footerContent = { back -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SentriButton(stringResource(R.string.home_back), back, Modifier.weight(1f), primary = false, leadingIcon = "back")
            SentriButton(stringResource(R.string.feed_adjust_apply), { focus.clearFocus(); keyboard?.hide(); onCommit(value.trim()) }, Modifier.weight(1f),
                enabled = value.trim() != original.trim() && (!date || value.isBlank() || validVerificationUntil(value)))
        } }) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (date) {
                SentriRow(stringResource(R.string.feed_adjust_end), value.ifBlank { stringResource(R.string.feed_adjust_choose_date) },
                    "clock", {
                        val calendar = Calendar.getInstance()
                        val today = (calendar.clone() as Calendar).apply { set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
                        if (value.isNotBlank() && validVerificationUntil(value, "0001-01-01")) {
                            val parts = value.split('-').map(String::toInt)
                            calendar.set(parts[0], parts[1] - 1, parts[2])
                        }
                        dateDialog = DatePickerDialog(context, { _, y, m, d -> onChange(String.format(Locale.ROOT, "%04d-%02d-%02d", y, m + 1, d)) },
                            calendar.get(Calendar.YEAR), calendar.get(Calendar.MONTH), calendar.get(Calendar.DAY_OF_MONTH))
                            .apply { datePicker.minDate = today.timeInMillis; show() }
                    })
                if (value.isNotBlank()) SentriButton(stringResource(R.string.feed_adjust_clear_date), { onChange("") }, primary = false)
            } else {
                SentriField(value, { onChange(it.take(500)) }, stringResource(R.string.feed_adjust_note_title),
                    Modifier.testTag("feed-note-input"), singleLine = false, minLines = 3, maxLines = 5, optional = true)
                if (value.isNotBlank()) SentriButton(stringResource(R.string.feed_adjust_clear_note), { onChange("") }, primary = false)
            }
        }
    }
}
