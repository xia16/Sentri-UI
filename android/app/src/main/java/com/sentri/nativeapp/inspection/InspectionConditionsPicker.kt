package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

private data class ConditionOption(val finding: VerifyFinding, val group: String, val alias: String = "")
private data class ConditionFolder(val kind: Int, val name: String)

/** A draft selection above the retained form. Only Done applies it; dismiss cancels it. */
@Composable
internal fun InspectionConditionsPicker(initial: List<VerifyFinding>, catalog: HealthReferenceCatalog?,
    catalogLoading: Boolean, onCatalog: () -> Unit, onDismiss: () -> Unit,
    onApply: (List<VerifyFinding>) -> Unit) {
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    var chosen by remember { mutableStateOf(initial) }
    var query by remember { mutableStateOf("") }
    var custom by remember { mutableStateOf("") }
    var folder by remember { mutableStateOf<ConditionFolder?>(null) }
    var apply by remember { mutableStateOf(false) }
    fun localized(cn: String, en: String) = if (chinese) cn.ifBlank { en } else en.ifBlank { cn }
    val sections = remember(catalog, chinese) { listOf(
        R.string.inspection_catalog_diseases to catalog?.diseases.orEmpty().map {
            ConditionOption(VerifyFinding("d:${it.id}", localized(it.nameCn, it.nameEn)),
                localized(it.categoryCn, it.categoryEn), localized(it.abbrCn, it.abbrEn))
        },
        R.string.inspection_catalog_symptoms to catalog?.symptoms.orEmpty().map {
            ConditionOption(VerifyFinding("s:${it.id}", localized(it.nameCn, it.nameEn)), localized(it.partCn, it.partEn))
        }
    ) }
    val search = query.trim()
    val selectedKeys = remember(chosen) { chosen.mapTo(hashSetOf()) { it.key } }
    val active = folder
    fun toggle(item: VerifyFinding) {
        chosen = if (item.key in selectedKeys) chosen.filterNot { it.key == item.key } else chosen + item
    }
    SentriSheet(if (active != null && search.isEmpty()) active.name else stringResource(R.string.inspection_conditions_picker_title), stringResource(R.string.home_back),
        stringResource(R.string.home_close), onDismiss = { if (apply) onApply(chosen) else onDismiss() },
        avoidIme = true, pickerPresentation = true, scrollBody = false, leadingClose = true, centeredTitle = true,
        footerContent = { dismiss -> Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriButton(stringResource(R.string.home_back), {
                if (folder != null) { folder = null; query = "" } else dismiss()
            }, Modifier.weight(1f), primary = false, leadingIcon = "back")
            SentriButton(stringResource(R.string.inspection_conditions_picker_done, chosen.size),
                { apply = true; dismiss() }, Modifier.weight(2f).testTag("verify-conditions-done"))
        } }) {
        Column(Modifier.fillMaxSize().testTag("verify-conditions-picker"), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriField(query, { query = it }, stringResource(R.string.inspection_verify_condition_search))
            if (catalogLoading) Text(stringResource(R.string.inspection_loading))
            if (catalog == null && !catalogLoading) SentriButton(stringResource(R.string.inspection_verify_catalog_retry), onCatalog, primary = false)
            key(active) {
                LazyColumn(Modifier.fillMaxWidth().weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (active == null && search.isEmpty()) {
                        sections.filter { it.second.isNotEmpty() }.forEach { (kind, options) ->
                            item(key = kind) {
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    SentriSectionHeading(stringResource(kind))
                                    SentriPanel { Column {
                                        options.groupBy { it.group }.entries.forEachIndexed { index, (group, entries) ->
                                            if (index > 0) HorizontalDivider(color = SentriTheme.colors.rule)
                                            if (group.isBlank()) entries.forEach { option ->
                                                val item = option.finding
                                                SentriRow(item.name, null, null, { toggle(item) }, selected = item.key in selectedKeys, multiSelect = true)
                                            } else SentriRow(group, null, null, { folder = ConditionFolder(kind, group) },
                                                selectedCount = entries.count { it.finding.key in selectedKeys })
                                        }
                                    } }
                                }
                            }
                        }
                    } else {
                        val results = if (search.isNotEmpty()) sections.flatMap { it.second }.filter { option ->
                            option.finding.name.contains(search, true) || option.group.contains(search, true) || option.alias.contains(search, true)
                        } else sections.firstOrNull { it.first == active?.kind }?.second.orEmpty().filter { it.group == active?.name }
                        items(results, key = { it.finding.key }) { option ->
                            val item = option.finding
                            SentriPanel { SentriRow(item.name, option.group.takeIf { search.isNotEmpty() }, null, { toggle(item) },
                                selected = item.key in selectedKeys, multiSelect = true) }
                        }
                    }
                    if (active == null || search.isNotEmpty()) items(chosen.filter { it.key.startsWith("custom:") && it.name.contains(search, true) }, key = { it.key }) { item ->
                        SentriPanel { SentriRow(item.name, null, null, { toggle(item) }, selected = true, multiSelect = true) }
                    }
                }
            }
            SentriField(custom, { custom = it.take(80) }, stringResource(R.string.inspection_verify_custom), Modifier.testTag("verify-custom-condition"))
            SentriButton(stringResource(R.string.inspection_verify_add_custom), {
                val item = VerifyFinding("custom:${custom.trim().lowercase()}", custom.trim())
                if (chosen.none { it.key == item.key }) chosen = chosen + item
                custom = ""
            }, primary = false, enabled = custom.isNotBlank())
        }
    }
}
