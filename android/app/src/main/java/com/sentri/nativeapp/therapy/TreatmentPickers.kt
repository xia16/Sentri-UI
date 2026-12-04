package com.sentri.nativeapp.therapy

import androidx.compose.foundation.clickable
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.DataSource

@Composable internal fun TreatmentChoiceSheet(title: String, options: List<Triple<String, String, String?>>, selected: String?,
    onDismiss: () -> Unit, onPick: (String) -> Unit) {
    var pending by remember { mutableStateOf<String?>(null) }
    var dismiss by remember { mutableStateOf<(() -> Unit)?>(null) }
    SentriSheet(title, stringResource(R.string.home_back), stringResource(R.string.home_close),
        onDismiss = { pending?.let(onPick) ?: onDismiss() }, onClose = onDismiss,
        centeredTitle = true, footerContent = { close ->
            SideEffect { dismiss = close }
            SentriButton(stringResource(R.string.home_back), close, Modifier.fillMaxWidth(), leadingIcon = "back")
        }) {
        SentriPanel(Modifier.fillMaxWidth()) { Column { options.forEach { (value, name, detail) ->
            SentriRow(name, detail, null, { pending = value; dismiss?.invoke() }, selected = selected == value)
        } } }
    }
}

/** Independent groups match the design; unconnected starting-list entries never acquire server IDs. */
@Composable internal fun TreatmentMedicinePicker(directory: MedicineDirectoryState?, selected: String?, recentIds: List<String>,
    onRetry: () -> Unit, onDismiss: () -> Unit, onPick: (TreatmentMedicineOption) -> Unit,
    catalogue: MedicineCataloguePreview? = null, backendOnly: Boolean = false) {
    val zh = LocalConfiguration.current.locales[0].language == "zh"
    var category by remember { mutableStateOf<String?>(null) }
    var query by remember { mutableStateOf("") }
    var pending by remember { mutableStateOf<TreatmentMedicineOption?>(null) }
    var dismiss by remember { mutableStateOf<(() -> Unit)?>(null) }
    val fallback = remember { MedicineCataloguePreview() }
    val preview = catalogue ?: directory?.preview ?: fallback
    // Live capture shares this picker without importing design-only or locally added preview IDs.
    val medicines = if (backendOnly) directory?.medications?.value.orEmpty().map {
        TreatmentMedicineOption(it.id, it.chinese, it.english, treatmentMedicineCategory(it), it.id)
    } else preview.options(directory?.medications?.value.orEmpty())
    var adding by remember { mutableStateOf(false) }
    var addName by remember { mutableStateOf("") }
    var addCategory by remember { mutableStateOf<String?>(null) }
    var categoryPicker by remember { mutableStateOf(false) }
    val classified = remember(medicines) { medicines.groupBy { it.category } }
    val matches = remember(medicines, query, category) { if (query.isBlank()) classified[category].orEmpty()
        else medicines.filter { it.english.contains(query.trim(), true) || it.chinese.contains(query.trim(), true) } }
    val recent = remember(medicines, recentIds) { recentIds.mapNotNull { id -> medicines.firstOrNull { it.id == id } }.take(3) }
    val current = treatmentMedicineCategories.firstOrNull { it.id == category }
    val title = if (query.isBlank() && current != null) stringResource(current.title) else stringResource(R.string.treatment_picker_medicines)
    fun name(medicine: TreatmentMedicineOption) = if (zh) medicine.chinese.ifBlank { medicine.english } else medicine.english.ifBlank { medicine.chinese }
    SentriSheet(if (adding) stringResource(R.string.med_add) else title, stringResource(R.string.home_back), stringResource(R.string.home_close),
        onDismiss = { pending?.let(onPick) ?: onDismiss() }, onClose = onDismiss,
        centeredTitle = true, leadingClose = true, avoidIme = true, pickerPresentation = true, scrollBody = false,
        footerContent = { close ->
            SideEffect { dismiss = close }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back), {
                if (adding) adding = false else if (category != null) { category = null; query = "" } else close()
            }, Modifier.weight(1f), primary = false, leadingIcon = "back")
            if (adding) SentriButton(stringResource(R.string.med_add_commit), {
                pending = preview.add(addName, addCategory!!, directory?.medications?.value.orEmpty()); close()
            }, Modifier.weight(1f), enabled = addName.isNotBlank() && addCategory != null && medicines.none { it.chinese.equals(addName.trim(), true) || it.english.equals(addName.trim(), true) })
            }
        }) {
        Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (adding) {
                CataloguePreviewLabel()
                SentriField(addName, { addName = it.take(80) }, stringResource(R.string.med_name), Modifier.fillMaxWidth())
                SentriPickerField(stringResource(R.string.med_category),
                    treatmentMedicineCategories.firstOrNull { it.id == addCategory }?.let { stringResource(it.rowTitle) }
                        ?: stringResource(R.string.treatment_draft_select), { categoryPicker = true })
            } else {
            MedicineSearch(query, { query = it.take(80) })
            if (directory?.loading == true) Text(stringResource(R.string.treatment_draft_loading), color = SentriTheme.colors.muted)
            if (directory?.medications?.source == DataSource.CACHE) Text(stringResource(R.string.treatment_draft_old_catalog),
                color = SentriTheme.colors.muted, fontSize = 12.sp, fontFamily = SentriType.sans)
            if (directory?.medicationsFailed == true || directory?.medications == null && directory?.loading != true)
                SentriButton(stringResource(R.string.treatment_draft_retry), onRetry, primary = false)
            if (category == null && query.isBlank()) LazyColumn(Modifier.fillMaxWidth().weight(1f)) {
                if (recent.isNotEmpty()) {
                    item(key = "recent-title") { PickerCaption(stringResource(R.string.treatment_picker_recent), "clock") }
                    item(key = "recent-group") {
                        SentriPanel(Modifier.fillMaxWidth().testTag("treatment-recent-group")) {
                            Column { recent.forEachIndexed { index, medicine ->
                                if (index > 0) MedicineRule()
                                MedicinePickRow(name(medicine), null, selected == medicine.id) { pending = medicine; dismiss?.invoke() }
                            } }
                        }
                        Spacer(Modifier.height(16.dp))
                    }
                }
                item(key = "categories-title") { PickerCaption(stringResource(R.string.treatment_picker_categories), "grid") }
                item(key = "categories-group") {
                    SentriPanel(Modifier.fillMaxWidth().testTag("treatment-categories-group")) {
                        Column { treatmentMedicineCategories.forEachIndexed { index, item ->
                            if (index > 0) MedicineRule()
                            SentriRow(stringResource(item.rowTitle), stringResource(item.examples), medicineCategoryIcon(item.id), { category = item.id })
                        } }
                    }
                }
            } else SentriPanel(Modifier.fillMaxWidth().weight(1f, fill = false)) {
                LazyColumn {
                    items(matches, key = { it.id }) { medicine ->
                        val meta = if (query.isNotBlank()) treatmentMedicineCategories.first { it.id == medicine.category } else null
                        MedicinePickRow(name(medicine), meta?.let { stringResource(it.rowTitle) }, medicine.id == selected) {
                            pending = medicine; dismiss?.invoke()
                        }
                        MedicineRule()
                    }
                    if (matches.isEmpty()) item {
                        if (query.isNotBlank() && !backendOnly) SentriRow(stringResource(R.string.med_add_named, query.trim()), null, "plus", {
                            addName = query.trim(); addCategory = category; adding = true
                        }) else Text(stringResource(R.string.treatment_draft_no_medicine), Modifier.padding(16.dp),
                            fontFamily = SentriType.sans, fontSize = 13.sp, color = SentriTheme.colors.muted)
                    }
                }
            }
            }
        }
    }
    if (categoryPicker) TreatmentChoiceSheet(stringResource(R.string.med_category),
        treatmentMedicineCategories.map { Triple(it.id, stringResource(it.rowTitle), null) }, addCategory,
        onDismiss = { categoryPicker = false }, onPick = { addCategory = it; categoryPicker = false })
}

@Composable internal fun MedicinePickRow(name: String, detail: String?, selected: Boolean, onPick: () -> Unit) {
    Row(Modifier.fillMaxWidth().heightIn(min = 52.dp).clickable(onClick = onPick).padding(14.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(name, fontFamily = SentriType.sans, fontSize = 14.sp, color = SentriTheme.colors.ink)
            detail?.let { Text(it, fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted) }
        }
        if (selected) SentriIcon("check", null, Modifier.size(16.dp), SentriTheme.colors.green)
    }
}
@Composable internal fun PickerCaption(text: String, icon: String) {
    Row(Modifier.padding(bottom = 8.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        SentriIcon(icon, null, Modifier.size(14.dp), SentriTheme.colors.muted)
        Text(text, fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted)
    }
}
@Composable internal fun MedicineRule() {
    Box(Modifier.fillMaxWidth().height(1.dp).background(SentriTheme.colors.rule))
}
@Composable internal fun MedicineSearch(value: String, onChange: (String) -> Unit) {
    val c = SentriTheme.colors
    val hint = stringResource(R.string.treatment_draft_search_medicine)
    androidx.compose.foundation.text.BasicTextField(value, onChange,
        Modifier.fillMaxWidth().testTag("treatment-medicine-search").semantics { contentDescription = hint },
        singleLine = true, textStyle = androidx.compose.ui.text.TextStyle(fontFamily = SentriType.sans, fontSize = 14.sp, color = c.ink),
        cursorBrush = androidx.compose.ui.graphics.SolidColor(c.ink), decorationBox = { input ->
            Row(Modifier.fillMaxWidth().heightIn(min = 48.dp).background(c.paper, androidx.compose.foundation.shape.RoundedCornerShape(12.dp))
                .border(1.dp, c.controlBorder, androidx.compose.foundation.shape.RoundedCornerShape(12.dp)).padding(12.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SentriIcon("search", null, Modifier.size(16.dp), c.muted)
                Box(Modifier.weight(1f)) { if (value.isEmpty()) Text(hint, fontFamily = SentriType.sans, fontSize = 14.sp, color = c.muted); input() }
            }
        })
}
