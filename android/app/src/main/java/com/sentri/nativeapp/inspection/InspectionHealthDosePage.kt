package com.sentri.nativeapp.inspection

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.devices.AndroidScannerInput
import com.sentri.nativeapp.devices.ScannerKeyboard
import com.sentri.nativeapp.pigs.PigProfile

/** Treat's live dose editor. Removal changes this draft's targets, never the pig or an existing Task. */
@Composable internal fun HealthDosePage(pigs: List<PigProfile>, draft: InspectionHealthDraft, onBack: () -> Unit) {
    var query by remember { mutableStateOf("") }
    var removing by remember { mutableStateOf(false) }
    val colors = SentriTheme.colors
    val included = pigs.filter { it.id !in draft.excluded }
    val visible = included.filter { query.isBlank() || listOfNotNull(it.earTag, it.earNotch, it.id)
        .any { value -> value.contains(query.trim(), true) } }
    val context = LocalContext.current
    var scanner by remember { mutableStateOf<AndroidScannerInput?>(null) }
    var devices by remember { mutableStateOf<List<ScannerKeyboard>>(emptyList()) }
    var chooseDevice by remember { mutableStateOf(false) }
    var noScanner by remember { mutableStateOf(false) }
    val scanFocus = remember { FocusRequester() }
    val fieldFocus = remember(pigs.map { it.id }) { pigs.associate { it.id to FocusRequester() } }
    var scannedId by remember { mutableStateOf<String?>(null) }
    val receive by rememberUpdatedState<(String) -> Unit>({ code ->
        query = code
        scannedId = included.singleOrNull { pig -> listOfNotNull(pig.earTag, pig.earNotch, pig.id)
            .any { it.equals(code, true) } }?.id
    })
    DisposableEffect(context) {
        val input = AndroidScannerInput(context, onDevices = { devices = it }, onResult = { receive(it) },
            onDisconnect = { noScanner = true })
        scanner = input
        onDispose { input.close(); scanner = null }
    }
    LaunchedEffect(scannedId, removing) {
        if (!removing) scannedId?.let { fieldFocus[it]?.requestFocus() }
        scannedId = null
    }
    LaunchedEffect(included.size) { if (included.size < 2) removing = false }
    fun startScan(id: Int) {
        scanner?.start(id); chooseDevice = false; noScanner = false; scanFocus.requestFocus()
    }
    HealthSurface(stringResource(R.string.treatment_draft_per_pig), true, onBack, footer = null) {
        Column(Modifier.focusRequester(scanFocus).onPreviewKeyEvent { scanner?.dispatch(it.nativeKeyEvent) == true }.focusable()) {
            val searchLabel = stringResource(R.string.treatment_draft_search_pigs)
            BasicTextField(query, { query = it }, Modifier.fillMaxWidth().semantics { contentDescription = searchLabel },
                singleLine = true, textStyle = TextStyle(fontFamily = SentriType.sans, fontSize = 14.sp, color = colors.ink),
                decorationBox = { input ->
                    val shape = RoundedCornerShape(SentriDimens.controlRadius)
                    Row(Modifier.fillMaxWidth().heightIn(min = 48.dp).background(colors.paper, shape)
                        .border(1.dp, colors.controlBorder, shape).padding(start = 12.dp),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        SentriIcon("search", null, Modifier.size(18.dp), colors.muted)
                        Box(Modifier.weight(1f)) {
                            if (query.isEmpty()) Text(searchLabel, fontFamily = SentriType.sans, fontSize = 14.sp, color = colors.muted)
                            input()
                        }
                        SentriIconButton("scan", stringResource(R.string.inspection_scan_button), {
                            when (devices.size) { 0 -> noScanner = true; 1 -> startScan(devices.single().id); else -> chooseDevice = true }
                        }, bordered = false)
                    }
                })
            if (noScanner) HealthHint(stringResource(R.string.inspection_scan_no_reader))
            if (chooseDevice) devices.forEach { device -> SentriRow(device.name, null, "scan", { startScan(device.id) }) }
        }
        Column {
            if (included.size > 1) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                TextButton({ removing = !removing }, Modifier.testTag("health-dose-remove-mode"),
                    colors = ButtonDefaults.textButtonColors(contentColor = colors.ink)) {
                    Text(stringResource(if (removing) R.string.ir_done else R.string.treatment_draft_remove_pigs),
                        fontFamily = SentriType.sans, fontSize = 12.sp)
                }
            }
            if (visible.isEmpty()) HealthHint(stringResource(R.string.treatment_draft_no_matching_pigs))
            else Surface(Modifier.fillMaxWidth(), color = colors.paper, shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, colors.line)) { Column {
                visible.forEachIndexed { index, pig ->
                    if (index > 0) HorizontalDivider(color = colors.line, thickness = .5.dp)
                    val own = draft.ownDoses[pig.id]
                    val adjusted = own != null && healthDoseAdjusted(own, draft.dose)
                    Row(Modifier.fillMaxWidth().heightIn(min = 68.dp).padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(healthPigLabel(pig), Modifier.weight(1f, fill = false), fontFamily = SentriType.mono, fontSize = 14.sp,
                                    fontWeight = FontWeight.SemiBold, color = colors.ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                if (adjusted) Text(stringResource(R.string.hu_dose_adjusted), fontFamily = SentriType.sans,
                                    fontSize = 11.sp, color = colors.muted)
                            }
                            Text(inspectionRosterDetail(pig), fontFamily = SentriType.sans, fontSize = 12.sp,
                                color = colors.muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        if (removing) SentriIconButton("close", stringResource(R.string.hu_remove_pig, healthPigLabel(pig)), {
                            draft.excluded = draft.excluded + pig.id
                            draft.ownDoses = draft.ownDoses - pig.id
                            if (included.size <= 2) removing = false
                        }, Modifier.testTag("health-dose-remove-${pig.id}"), bordered = false)
                        else HealthPigDoseField(own ?: draft.dose, { value ->
                            draft.ownDoses = if (value.isBlank() || !healthDoseAdjusted(value, draft.dose)) draft.ownDoses - pig.id
                                else draft.ownDoses + (pig.id to value)
                        }, draft.unit, adjusted, fieldFocus.getValue(pig.id), pig.id)
                    }
                }
            } }
        }
    }
}

internal fun healthDoseAdjusted(value: String, shared: String): Boolean {
    val amount = value.toBigDecimalOrNull()
    val common = shared.toBigDecimalOrNull()
    return if (amount != null && common != null) amount.compareTo(common) != 0 else value != shared
}

@Composable private fun HealthPigDoseField(value: String, onChange: (String) -> Unit, unit: String,
    adjusted: Boolean, focus: FocusRequester, pigId: String) {
    val colors = SentriTheme.colors
    val shape = RoundedCornerShape(SentriDimens.controlRadius)
    val label = stringResource(R.string.treatment_draft_dose) + " · " + unit
    BasicTextField(value, onChange, Modifier.width(112.dp).focusRequester(focus).testTag("health-own-dose-$pigId")
        .semantics { contentDescription = label }, singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        textStyle = TextStyle(fontFamily = SentriType.mono, fontSize = 14.sp, textAlign = TextAlign.End,
            color = if (adjusted) colors.ink else colors.muted,
            fontWeight = if (adjusted) FontWeight.SemiBold else FontWeight.Normal),
        decorationBox = { input ->
            Row(Modifier.fillMaxWidth().heightIn(min = 48.dp).background(colors.paper, shape)
                .border(1.dp, colors.controlBorder, shape).padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Box(Modifier.weight(1f)) { input() }
                if (unit.isNotBlank()) Text(unit, fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)
            }
        })
}
