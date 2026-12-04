package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.home.HomeUnitPenRoster

internal fun verifyActionLabel(action: InspectionVerifyAction): Int = when (action) {
    InspectionVerifyAction.CONDITION -> R.string.inspection_action_condition
    InspectionVerifyAction.TREAT -> R.string.treatment_draft_title
    InspectionVerifyAction.RESOLVE -> R.string.inspection_action_resolve
    InspectionVerifyAction.CARE -> R.string.inspection_action_care
    InspectionVerifyAction.NOTE -> R.string.inspection_action_note
    InspectionVerifyAction.TRANSFER -> R.string.inspection_action_transfer
    InspectionVerifyAction.MEASURE -> R.string.inspection_action_measure
    InspectionVerifyAction.FEED -> R.string.inspection_action_feed
    InspectionVerifyAction.BODY -> R.string.inspection_verify_body
    InspectionVerifyAction.WEIGHT -> R.string.inspection_verify_weight
    InspectionVerifyAction.BACKFAT -> R.string.inspection_verify_backfat
    InspectionVerifyAction.TEMPERATURE -> R.string.inspection_verify_temperature
}
private fun careLabel(code: String?): Int = when (code) {
    "none" -> R.string.inspection_verify_none
    "monitor" -> R.string.inspection_verify_monitor
    "treat" -> R.string.inspection_verify_treat
    "hospital" -> R.string.inspection_verify_hospital
    else -> R.string.inspection_verify_no_care
}
private fun feedLabel(code: String?): Int = when (code) {
    "hold" -> R.string.inspection_verify_hold
    "stop" -> R.string.inspection_verify_stop
    "resume" -> R.string.inspection_verify_resume
    "keep" -> R.string.feed_adjust_plan_unchanged
    else -> R.string.inspection_verify_adjust
}
internal fun verificationPig(pig: PigProfile, chinese: Boolean): VerifyPig {
    fun label(cn: String, en: String) = if (chinese) cn.ifBlank { en } else en.ifBlank { cn }
    return VerifyPig(pig.id, pig.earTag?.takeIf(String::isNotBlank) ?: pig.earNotch?.takeIf(String::isNotBlank) ?: pig.id,
        pig.health?.diseases.orEmpty().mapNotNull { d -> d.detail?.let {
            VerifyFinding("d:${d.id}", label(it.nameCn, it.nameEn)) } } +
        pig.health?.symptoms.orEmpty().mapNotNull { s -> s.detail?.let {
            VerifyFinding("s:${s.id}", label(it.nameCn, it.nameEn)) } }, note = pig.remark.orEmpty(), active = pig.lifecycle == "ACTIVE",
        healthKnown = pig.health != null && pig.health.diseases.all { it.detail != null } && pig.health.symptoms.all { it.detail != null })
}

@Composable
internal fun VerificationActionMenu(onAction: (InspectionVerifyAction) -> Unit, pigs: List<VerifyPig>, serverConditions: Boolean = false) {
    val availability = findingActionAvailability(pigs)
    val reason = when (availability) {
        FindingActionAvailability.AVAILABLE -> null
        FindingActionAvailability.UNKNOWN -> R.string.inspection_care_unknown
        FindingActionAvailability.INACTIVE -> R.string.inspection_care_inactive
        FindingActionAvailability.NO_FINDINGS -> R.string.inspection_care_none
        FindingActionAvailability.NO_COMMON -> R.string.inspection_care_no_common
    }
    val actions = listOf(InspectionVerifyAction.CONDITION, InspectionVerifyAction.TREAT) +
        listOf(InspectionVerifyAction.RESOLVE, InspectionVerifyAction.CARE, InspectionVerifyAction.TRANSFER,
            InspectionVerifyAction.NOTE, InspectionVerifyAction.MEASURE, InspectionVerifyAction.FEED)
    SentriActionGrid(actions.map { action ->
        val face = when (action) {
            InspectionVerifyAction.CONDITION -> R.string.inspection_verify_tile_condition to "condition"
            InspectionVerifyAction.TREAT -> R.string.inspection_verify_tile_treat to "treat"
            InspectionVerifyAction.RESOLVE -> R.string.inspection_verify_tile_resolve to "check"
            InspectionVerifyAction.CARE -> R.string.inspection_verify_tile_care to "alert"
            InspectionVerifyAction.TRANSFER -> R.string.inspection_verify_tile_transfer to "transfer"
            InspectionVerifyAction.NOTE -> R.string.inspection_verify_tile_note to "note"
            InspectionVerifyAction.MEASURE -> R.string.inspection_verify_tile_measure to "measure"
            else -> R.string.inspection_verify_tile_feed to "feed"
        }
        SentriActionTile("verify-action-${action.name}", stringResource(face.first), face.second,
            stringResource(verifyActionLabel(action)), { onAction(action) },
            enabled = action !in setOf(InspectionVerifyAction.CARE, InspectionVerifyAction.RESOLVE) || reason == null || serverConditions)
    }, Modifier.testTag("actions-everyday"))
    reason?.takeUnless { serverConditions }?.let { Text(stringResource(it), fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted) }
}

@Composable
internal fun InspectionVerificationForm(action: InspectionVerifyAction, pigs: List<PigProfile>,
    session: InspectionVerification, catalog: HealthReferenceCatalog?, catalogLoading: Boolean,
    onCatalog: () -> Unit, pens: HomeUnitPenRoster?, onPens: () -> Unit,
    onDismiss: () -> Unit, onAction: (InspectionVerifyAction) -> Unit,
    onSave: (VerifyInput) -> Unit, saving: Boolean = false, saveFailed: Boolean = false,
    persistMeasurements: Boolean = false, onClose: (() -> Unit)? = null,
    saveReady: Boolean = true, saveFailureLabel: Int = R.string.inspection_measure_save_failed,
    saveNoticeLabel: Int? = null, showSaveCount: Boolean = false, showNoteDuration: Boolean = true,
    sharedPigNote: Boolean = false, batchPigNote: Boolean = false) {
    val fromMeasureMenu = remember { action == InspectionVerifyAction.MEASURE }
    val measureChildren = setOf(InspectionVerifyAction.BODY, InspectionVerifyAction.WEIGHT,
        InspectionVerifyAction.BACKFAT, InspectionVerifyAction.TEMPERATURE)
    if (action == InspectionVerifyAction.MEASURE || fromMeasureMenu && action in measureChildren) {
        SentriSheet(stringResource(verifyActionLabel(InspectionVerifyAction.MEASURE)),
            stringResource(R.string.home_back), stringResource(R.string.home_close), onDismiss,
            onClose = onClose ?: onDismiss) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                measureChildren.forEach { item ->
                    val unsupported = persistMeasurements && item == InspectionVerifyAction.BODY
                    SentriRow(stringResource(verifyActionLabel(item)),
                        if (unsupported) stringResource(R.string.inspection_measure_body_pending) else null,
                        "health", if (unsupported || saving) null else ({ onAction(item) }))
                }
            }
        }
        if (action == InspectionVerifyAction.MEASURE) return
    }
    val subjects = pigs.map { session.pigs.getValue(it.id) }
    val findingAction = action in setOf(InspectionVerifyAction.CARE, InspectionVerifyAction.RESOLVE)
    fun eligible(p: PigProfile) = (action == InspectionVerifyAction.NOTE && !sharedPigNote || p.lifecycle == "ACTIVE") &&
        (action != InspectionVerifyAction.BACKFAT || backfatEligible(p))
    var included by remember(action, pigs.map(PigProfile::id)) { mutableStateOf(
        (if (findingAction) pigs else pigs.filter(::eligible)).map(PigProfile::id).let { if (action == InspectionVerifyAction.TEMPERATURE) it.take(1) else it }.toSet()) }
    var chosen by remember(action) { mutableStateOf(emptyList<VerifyFinding>()) }
    var finding by remember(action) { mutableStateOf<String?>(null) }
    var care by remember(action) { mutableStateOf<String?>(null) }
    var outcome by remember(action) { mutableStateOf<String?>(null) }
    val currentNote = if (action == InspectionVerifyAction.NOTE && sharedPigNote && !batchPigNote)
        pigs.singleOrNull()?.remark.orEmpty() else ""
    var note by remember(action, pigs.map(PigProfile::id)) { mutableStateOf(currentNote.take(500)) }
    var noteDays by remember(action) { mutableIntStateOf(7) }
    var noteExpanded by remember(action) { mutableStateOf(false) }
    var choosingConditions by remember(action) { mutableStateOf(false) }
    var readings by remember(action) { mutableStateOf(emptyMap<String, String>()) }
    var destination by remember(action) { mutableStateOf<String?>(null) }
    var customDestination by remember(action) { mutableStateOf("") }
    var body by remember(action) { mutableStateOf<String?>(null) }
    val bodyName = if (body == "thin") stringResource(R.string.inspection_verify_thin) else stringResource(R.string.inspection_verify_over)
    val input = VerifyInput(action, subjects.filter { it.id in included }.map(VerifyPig::id),
        findings = chosen, findingKey = finding, care = care, note = note, outcome = outcome, noteDays = noteDays,
        readings = readings, destination = customDestination.trim().ifBlank { destination },
        body = body?.let { VerifyFinding("body:$it", bodyName) })
    val validInput = if (action == InspectionVerifyAction.NOTE && sharedPigNote)
        input.pigIds.isNotEmpty() && (batchPigNote || input.note.trim() != currentNote)
    else session.valid(input)
    val careSubjects = subjects.filter { it.id in included }
    val activeFindings = if (findingAction) commonOpenFindings(careSubjects)
        else careSubjects.flatMap(VerifyPig::findings).distinctBy(VerifyFinding::key)
    LaunchedEffect(action, activeFindings, included) {
        if (findingAction) {
            val next = activeFindings.firstOrNull { it.key == finding }
                ?: activeFindings.singleOrNull()
            if (finding != next?.key) outcome = null
            finding = next?.key
            if (action == InspectionVerifyAction.CARE) care = next?.care?.takeIf { it in InspectionVerification.careCodes }
        }
    }
    LaunchedEffect(action) {
        if (action == InspectionVerifyAction.CONDITION && catalog == null) onCatalog()
        if (action == InspectionVerifyAction.TRANSFER && pens == null) onPens()
    }
    key(action) { SentriSheet(stringResource(verifyActionLabel(action)), stringResource(R.string.home_back),
        stringResource(R.string.home_close),
        { if (fromMeasureMenu && action in measureChildren) onAction(InspectionVerifyAction.MEASURE) else onDismiss() },
        dismissEnabled = !saving, onClose = onClose ?: onDismiss) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (action == InspectionVerifyAction.MEASURE) {
                listOf(InspectionVerifyAction.BODY, InspectionVerifyAction.WEIGHT,
                    InspectionVerifyAction.BACKFAT, InspectionVerifyAction.TEMPERATURE).forEach { item ->
                    val unsupported = persistMeasurements && item == InspectionVerifyAction.BODY
                    SentriRow(stringResource(verifyActionLabel(item)), if (unsupported) stringResource(R.string.inspection_measure_body_pending) else null,
                        "health", if (unsupported || saving) null else ({ onAction(item) }))
                }
            } else {
                Text(if (findingAction) stringResource(R.string.inspection_care_selected, pigs.size)
                    else stringResource(R.string.inspection_verify_choose_pigs), fontFamily = SentriType.sans)
                SentriPanel(Modifier.fillMaxWidth()) {
                    Column { pigs.forEach { p ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            if (!findingAction) Checkbox(p.id in included, { checked -> included = when {
                                action == InspectionVerifyAction.TEMPERATURE -> if (checked) setOf(p.id) else emptySet()
                                checked -> included + p.id
                                else -> included - p.id
                            } }, enabled = eligible(p) && !findingAction && !saving)
                            val known = subjects.first { it.id == p.id }
                            Column(Modifier.weight(1f).padding(vertical = 8.dp)) {
                                Text(known.label, fontFamily = SentriType.mono, fontSize = 14.sp)
                                if (action == InspectionVerifyAction.CARE && finding != null)
                                    VerifyText(stringResource(R.string.inspection_care_current,
                                        stringResource(careLabel(known.findings.firstOrNull { it.key == finding }?.care))))
                                if (!eligible(p)) VerifyText(stringResource(if (p.lifecycle != "ACTIVE")
                                    R.string.inspection_verify_inactive else R.string.inspection_verify_not_backfat))
                                else if (action in setOf(InspectionVerifyAction.CARE,
                                        InspectionVerifyAction.RESOLVE) && finding != null && known.findings.none { it.key == finding })
                                    VerifyText(stringResource(R.string.inspection_verify_no_match))
                            }
                        }
                    } }
                }
                when (action) {
                    InspectionVerifyAction.CONDITION -> {
                        SentriPickerField(stringResource(R.string.inspection_conditions_picker_title),
                            chosen.joinToString(" · ") { it.name }.ifBlank { stringResource(R.string.inspection_conditions_picker_empty) },
                            { choosingConditions = true }, Modifier.testTag("verify-conditions-open"))
                        VerifyCare(care) { care = it }
                    }
                    InspectionVerifyAction.CARE, InspectionVerifyAction.RESOLVE -> {
                        if (activeFindings.isEmpty()) {
                            VerifyText(stringResource(if (findingAction && subjects.size > 1)
                                R.string.inspection_care_no_common else R.string.inspection_verify_no_findings))
                            SentriButton(stringResource(R.string.inspection_action_condition), { onAction(InspectionVerifyAction.CONDITION) })
                        } else {
                            Text(stringResource(R.string.inspection_verify_finding), fontFamily = SentriType.sans)
                            SentriPanel(Modifier.fillMaxWidth()) { Column { activeFindings.forEach { item ->
                                SentriRow(item.name, stringResource(careLabel(item.care)), null,
                                    { if (finding != item.key) outcome = null; finding = item.key; care = item.care?.takeIf { it in InspectionVerification.careCodes } }, selected = finding == item.key)
                            } } }
                            if (action == InspectionVerifyAction.RESOLVE) {
                                VerifyChoice(stringResource(R.string.inspection_verify_recover), outcome == "recover") { outcome = "recover" }
                                VerifyChoice(stringResource(R.string.inspection_verify_correction), outcome == "correction") { outcome = "correction" }
                            } else {
                                if (finding != null && careSubjects.map { p -> p.findings.firstOrNull { it.key == finding }?.care }.distinct().size > 1)
                                    VerifyText(stringResource(R.string.inspection_care_mixed))
                                VerifyCare(care) { care = it }
                            }
                        }
                    }
                    InspectionVerifyAction.TRANSFER -> {
                        if (pens == null) SentriButton(stringResource(R.string.inspection_retry), onPens, primary = false)
                        val options = pens?.registeredPens?.map { it.code } ?: pens?.pens?.map { it.code }.orEmpty()
                        SentriPanel(Modifier.fillMaxWidth()) { Column { options.filterNotNull().distinct().forEach { code ->
                            val current = pigs.filter { it.id in included }.any { it.location?.penLocation == code }
                            SentriRow(code, if (current) stringResource(R.string.inspection_verify_current_pen) else null,
                                null, if (current) null else ({ destination = code; customDestination = "" }), selected = destination == code)
                        } } }
                        SentriField(customDestination, { customDestination = it.take(160) },
                            stringResource(R.string.inspection_verify_destination_custom))
                    }
                    InspectionVerifyAction.WEIGHT, InspectionVerifyAction.BACKFAT, InspectionVerifyAction.TEMPERATURE -> {
                        subjects.filter { it.id in included }.forEach { p ->
                            val value = readings[p.id].orEmpty()
                            SentriField(value, { readings = readings + (p.id to it) }, p.label,
                                Modifier.testTag("verify-reading-${p.id}"), enabled = !saving, unit = if (action == InspectionVerifyAction.WEIGHT) "kg"
                                else if (action == InspectionVerifyAction.BACKFAT) "mm" else "°C",
                                error = if (value.isNotBlank() && value.toBigDecimalOrNull()?.signum() != 1)
                                    stringResource(R.string.inspection_verify_positive) else null,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal))
                            val recorded = p.readings[action] ?: pigs.first { it.id == p.id }.let { source ->
                                if (action == InspectionVerifyAction.WEIGHT) source.weight?.toPlainString()
                                else if (action == InspectionVerifyAction.TEMPERATURE) source.health?.temperature?.toPlainString() else null }
                            VerifyText(stringResource(R.string.inspection_verify_measure_source,
                                recorded ?: stringResource(R.string.inspection_verify_blank)))
                        }
                    }
                    InspectionVerifyAction.BODY -> {
                        VerifyChoice(stringResource(R.string.inspection_verify_thin), body == "thin") { body = "thin" }
                        VerifyChoice(stringResource(R.string.inspection_verify_over), body == "over") { body = "over" }
                        VerifyCare(care) { care = it }
                    }
                    else -> Unit
                }
                val allowsNote = !persistMeasurements || action in measurementActions
                if (action != InspectionVerifyAction.NOTE && allowsNote) SentriOptionalAction(stringResource(R.string.inspection_verify_note),
                    { noteExpanded = !noteExpanded }, value = note,
                    onClear = { note = ""; noteExpanded = false }, enabled = !saving)
                if (action == InspectionVerifyAction.NOTE || noteExpanded) SentriField(note, { note = it.take(500) },
                    stringResource(R.string.inspection_verify_note), modifier = Modifier.testTag("verify-note"),
                    singleLine = false, minLines = if (action == InspectionVerifyAction.NOTE) 5 else 2, maxLines = 12, optional = action != InspectionVerifyAction.NOTE, enabled = !saving)
                if (action == InspectionVerifyAction.NOTE && showNoteDuration) SentriPanel { Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                    Text(stringResource(R.string.inspection_note_show_days), Modifier.weight(1f))
                    SentriButton("−", { noteDays-- }, primary = false, enabled = noteDays > 1)
                    Text(stringResource(R.string.inspection_note_days_value, noteDays), Modifier.padding(horizontal = 8.dp))
                    SentriButton("+", { noteDays++ }, primary = false, enabled = noteDays < 60)
                } }
                SentriButton(if (showSaveCount) stringResource(if (input.pigIds.size == 1) R.string.fr_batch_save_one else R.string.fr_batch_save_pigs,
                    input.pigIds.size) else if (action == InspectionVerifyAction.CARE) stringResource(R.string.inspection_care_save_count,
                    if (care in InspectionVerification.careCodes) session.careChangeCount(input.pigIds, finding, care, note) else 0) else stringResource(R.string.inspection_verify_save), { onSave(input) },
                    Modifier.fillMaxWidth().testTag("verify-save"), enabled = !saving && saveReady && validInput)
                saveNoticeLabel?.let { Text(stringResource(it), color = SentriTheme.colors.muted, fontSize = 13.sp) }
                if (saveFailed) Text(stringResource(saveFailureLabel), color = SentriTheme.colors.red)
            }
        }
    } }
    if (choosingConditions) InspectionConditionsPicker(chosen, catalog, catalogLoading, onCatalog,
        onDismiss = { choosingConditions = false }, onApply = { chosen = it; choosingConditions = false })
}

@Composable private fun VerifyCare(value: String?, onChange: (String) -> Unit) {
    Text(stringResource(R.string.inspection_verify_care), fontFamily = SentriType.sans)
    if (value == null) VerifyText(stringResource(R.string.inspection_verify_care_choose))
    listOf("none", "monitor", "treat", "hospital").forEach { code -> VerifyChoice(stringResource(careLabel(code)), value == code) { onChange(code) } }
}
@Composable private fun VerifyChoice(label: String, selected: Boolean, onClick: () -> Unit) {
    SentriRow(label, null, null, onClick, selected = selected)
}
@Composable private fun VerifyText(text: String) {
    Text(text, fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted)
}

@Composable
internal fun InspectionVerificationRecords(records: List<VerifyRecord>, onDismiss: () -> Unit) {
    SentriSheet(stringResource(R.string.inspection_verify_history), stringResource(R.string.home_back),
        stringResource(R.string.home_close), onDismiss) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (records.isEmpty()) VerifyText(stringResource(R.string.inspection_verify_empty_history))
            records.forEach { record -> SentriPanel(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(stringResource(R.string.inspection_verify_record_title, record.number), fontFamily = SentriType.sans)
                    Text(stringResource(verifyActionLabel(record.input.action)), fontFamily = SentriType.sans)
                    VerifyText(stringResource(R.string.inspection_verify_changed, record.changedPigIds.size, record.unchangedPigIds.size))
                    val f = record.input
                    if (f.findings.isNotEmpty()) Text(f.findings.joinToString { it.name }, fontFamily = SentriType.sans)
                    record.findingName?.let { Text(it) }
                    f.care?.let { Text(stringResource(careLabel(it)), fontFamily = SentriType.sans) }
                    f.outcome?.let { Text(stringResource(if (it == "recover") R.string.inspection_verify_recover else R.string.inspection_verify_correction)) }
                    f.destination?.let { Text(it) }
                    f.feedMode?.let { Text(stringResource(feedLabel(it)) + if (it == "adjust") " · ${f.percent}%" else "") }
                    f.until.takeIf(String::isNotBlank)?.let { Text(it) }
                    f.body?.let { Text(it.name) }
                    f.treatment?.let { treatment -> VerifyText(listOfNotNull(f.treatmentLabel, f.methodLabel, treatment.unit).joinToString(" · ")) }
                    f.note.takeIf(String::isNotBlank)?.let { Text(it) }
                    record.feedChanges.forEach { change ->
                        VerifyText(record.labels.getValue(change.pigId) + " · " + (change.block?.let { stringResource(feedBlockLabel(it)) }
                            ?: (feedKg(change.before) + " → " + feedKg(change.after) + " kg/day")))
                    }
                    record.labels.forEach { (id, label) ->
                        val value = f.readings[id] ?: f.treatment?.doseFor(id)
                        VerifyText(label + (value?.let { " · $it" } ?: "") + " · " + stringResource(
                            if (id in record.changedPigIds) R.string.inspection_verify_updated else R.string.inspection_verify_unchanged))
                    }
                }
            } }
        }
    }
}
