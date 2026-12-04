package com.sentri.nativeapp.inspection

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.*

internal data class InspectionFilterDraft(val stage: String? = null, val condition: String? = null, val care: String? = null)

internal fun conditionFilterOptions(pigs: List<PigProfile>, chinese: Boolean): List<Pair<String, String>> {
    fun name(cn: String, en: String) = (if (chinese) cn.ifBlank { en } else en.ifBlank { cn })
    return pigs.flatMap { pig ->
        if (pig.conditions != null) return@flatMap activeConditions(pig).orEmpty().map { it.referenceKey() to it.label(chinese) }
        pig.health?.diseases.orEmpty().mapNotNull { d -> d.detail?.let { "d:${d.id}" to name(it.nameCn, it.nameEn) } } +
            pig.health?.symptoms.orEmpty().mapNotNull { s -> s.detail?.let { "s:${s.id}" to name(it.nameCn, it.nameEn) } }
    }.filter { it.second.isNotBlank() }.distinctBy { it.first }.sortedBy { it.second }
}

internal fun inspectionFilterCareLabel(code: String) = when (code) {
    "none" -> R.string.inspection_verify_none
    "monitor" -> R.string.inspection_verify_monitor
    "treat" -> R.string.inspection_verify_treat
    else -> R.string.inspection_filter_hospital
}

@Composable
internal fun InspectionFilterSheet(draft: InspectionFilterDraft, onDraftChange: (InspectionFilterDraft) -> Unit,
    roster: CachedResult<UnitPigProfileRoster>?, loading: Boolean, failed: Boolean, lens: InspectionLens,
    batch: String?, onRetry: () -> Unit, onDismiss: () -> Unit, onApply: (InspectionFilterDraft) -> Unit) {
    val c = SentriTheme.colors
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val pigs = roster?.value?.pigs.orEmpty()
    val stages = pigs.mapNotNull { it.breederProductionStatus }.distinct().filter { inspectionStageLabelId(it) != null }
        .sorted().map { it to stringResource(requireNotNull(inspectionStageLabelId(it))) }
    val conditions = conditionFilterOptions(pigs, chinese)
    val cares = listOf("none", "monitor", "treat", "hospital").map { it to stringResource(inspectionFilterCareLabel(it)) }
    var picker by remember { mutableStateOf<String?>(null) }
    var search by remember { mutableStateOf("") }
    val stageTitle = stringResource(R.string.inspection_filter_stage)
    val conditionTitle = stringResource(R.string.inspection_filter_condition)
    val careTitle = stringResource(R.string.inspection_filter_care)
    val allStages = stringResource(R.string.inspection_filter_all_stages)
    val anyCondition = stringResource(R.string.inspection_filter_any_condition)
    val anyCare = stringResource(R.string.inspection_filter_any_care)
    val missingValue = stringResource(R.string.inspection_filter_selection_changed)
    val stageValue = if (draft.stage == null) allStages else stages.firstOrNull { it.first == draft.stage }?.second ?: missingValue
    val conditionValue = if (draft.condition == null) anyCondition else conditions.firstOrNull { it.first == draft.condition }?.second ?: missingValue
    val careValue = cares.firstOrNull { it.first == draft.care }?.second ?: anyCare
    val selectionChanged = roster != null && (draft.stage != null && stages.none { it.first == draft.stage } ||
        draft.condition != null && conditions.none { it.first == draft.condition })
    val count = if (roster == null || lens == InspectionLens.FEED || draft.care != null && pigs.any { it.conditions == null }) null else pigs.count {
        matchesWalkFilters(it, draft.stage, draft.condition, batch) && (lens != InspectionLens.HEALTH || hasRecordedCondition(it)) &&
            (draft.care == null || activeConditions(it).orEmpty().any { c -> conditionCareCode(c.care) == draft.care })
    }
    val openPicker: (String) -> Unit = { search = ""; picker = it }
    if (picker == null) SentriSheet(stringResource(R.string.inspection_filter_open),
        stringResource(R.string.home_back), stringResource(R.string.home_close), onDismiss,
        headerAction = {
            if (draft != InspectionFilterDraft()) Box(Modifier.heightIn(min = 48.dp)
                .clickable(role = Role.Button) { onDraftChange(InspectionFilterDraft()) }
                .padding(horizontal = 8.dp).testTag("filter-reset"), contentAlignment = Alignment.Center) {
                Text(stringResource(R.string.inspection_filter_reset), fontFamily = SentriType.sans, fontSize = 13.sp)
            }
        }, footerContent = { back ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.home_back), back, Modifier.weight(1f), primary = false, leadingIcon = "back")
                SentriButton(if (count == null) stringResource(R.string.inspection_filter_show)
                    else stringResource(if (count == 1) R.string.inspection_filter_show_one else R.string.inspection_filter_show_count, count), { onApply(draft) },
                    Modifier.weight(1f).testTag("filter-apply"), enabled = roster != null && !loading && !failed && !selectionChanged)
            }
        }) {
        Column(Modifier.testTag("filter-fields"), verticalArrangement = Arrangement.spacedBy(18.dp)) {
            if (loading) Text(stringResource(R.string.inspection_filter_loading), fontSize = 12.sp, color = c.muted)
            if (failed || roster == null && !loading) {
                Text(stringResource(R.string.inspection_filter_failed), fontSize = 12.sp, color = c.muted)
                SentriButton(stringResource(R.string.inspection_filter_retry), onRetry, primary = false)
            }
            if (roster?.source == DataSource.CACHE) Text(stringResource(R.string.inspection_filter_offline), fontSize = 11.sp, color = c.muted)
            SentriPickerField(stageTitle, stageValue, { openPicker("stage") }, Modifier.testTag("filter-stage"))
            SentriPickerField(conditionTitle, conditionValue, { openPicker("condition") }, Modifier.testTag("filter-condition"))
            SentriPickerField(careTitle, careValue, { openPicker("care") }, Modifier.testTag("filter-care"))
            if (selectionChanged) Text(missingValue, fontFamily = SentriType.sans, fontSize = 11.sp, color = c.red)
            if (draft.care != null && pigs.any { it.conditions == null }) Text(stringResource(R.string.inspection_filter_care_data_pending),
                fontFamily = SentriType.sans, fontSize = 11.sp, color = c.muted)
        }
    } else {
        val field = picker!!
        val title = when (field) { "stage" -> stageTitle; "condition" -> conditionTitle; else -> careTitle }
        val any = when (field) { "stage" -> allStages; "condition" -> anyCondition; else -> anyCare }
        val selected = when (field) { "stage" -> draft.stage; "condition" -> draft.condition; else -> draft.care }
        val options = when (field) { "stage" -> stages; "condition" -> conditions; else -> cares }
        val rows = listOf(null to any) + options
        SentriSheet(title, stringResource(R.string.home_back), stringResource(R.string.home_close), { picker = null },
            headerAction = {}) {
            Column {
                if (options.size > 8) {
                    SentriField(search, { search = it }, stringResource(R.string.inspection_filter_search),
                        Modifier.testTag("filter-search"))
                    Spacer(Modifier.height(12.dp))
                }
                val filtered = rows.filter { search.isBlank() || it.second.contains(search.trim(), ignoreCase = true) }
                if (filtered.isEmpty()) Text(stringResource(R.string.inspection_filter_no_options), fontSize = 12.sp, color = c.muted)
                filtered.forEach { (value, label) ->
                    Row(Modifier.fillMaxWidth().heightIn(min = 56.dp)
                        .background(if (value == selected) c.well else c.paper)
                        .semantics { this.selected = value == selected }
                        .clickable(role = Role.RadioButton) {
                            onDraftChange(when (field) { "stage" -> draft.copy(stage = value)
                                "condition" -> draft.copy(condition = value); else -> draft.copy(care = value) })
                            picker = null
                        }.padding(horizontal = 12.dp, vertical = 12.dp).testTag("filter-choice-${value ?: "any"}"),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(label, Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 14.sp,
                            fontWeight = if (value == selected) FontWeight.SemiBold else FontWeight.Normal, color = c.ink)
                        if (value == selected) SentriIcon("check", null, Modifier.size(18.dp), c.ink)
                    }
                    HorizontalDivider(color = c.rule)
                }
            }
        }
    }
}
