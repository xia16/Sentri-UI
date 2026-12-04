package com.sentri.nativeapp.therapy

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

@Composable internal fun medicineName(item: TreatmentMedicineOption): String =
    if (LocalConfiguration.current.locales[0].language == "zh") item.chinese.ifBlank { item.english }
    else item.english.ifBlank { item.chinese }

@Composable internal fun CataloguePreviewLabel() {
    Text(stringResource(R.string.med_preview), fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted)
}

@Composable internal fun MedicineBrandPicker(preview: MedicineCataloguePreview, medicineId: String,
    selected: String?, onDismiss: () -> Unit, onPick: (String?) -> Unit) {
    var query by remember { mutableStateOf("") }
    var adding by remember { mutableStateOf<MedicineBrandPreview?>(null) }
    var days by remember { mutableStateOf("") }
    var pending by remember { mutableStateOf<String?>(null) }
    var picked by remember { mutableStateOf(false) }
    var closeSheet by remember { mutableStateOf<(() -> Unit)?>(null) }
    val all = preview.brands(medicineId)
    val filtered = all.filter { it.name.contains(query.trim(), true) }
    SentriSheet(stringResource(if (adding == null) R.string.med_brand else R.string.med_details),
        stringResource(R.string.home_back), stringResource(R.string.home_close),
        onDismiss = { if (picked) onPick(pending) else onDismiss() }, onClose = onDismiss,
        centeredTitle = true, leadingClose = true, pickerPresentation = true, scrollBody = false, avoidIme = true,
        footerContent = { close ->
            SideEffect { closeSheet = close }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SentriButton(stringResource(if (adding != null) R.string.med_skip else R.string.home_back), {
                    if (adding != null) { pending = adding!!.id; picked = true }; close()
                }, Modifier.weight(1f), primary = false, leadingIcon = if (adding == null) "back" else null)
                if (adding != null) SentriButton(stringResource(R.string.med_save), {
                    preview.saveBrand(adding!!.id, adding!!.name, days); pending = adding!!.id; picked = true; close()
                }, Modifier.weight(1f), enabled = MedicineCataloguePreview.validDays(days))
            }
        }) {
        Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            CataloguePreviewLabel()
            if (adding != null) {
                Text(adding!!.name, color = SentriTheme.colors.ink, fontFamily = SentriType.sans)
                SentriField(days, { days = it }, stringResource(R.string.med_days), Modifier.fillMaxWidth())
                Text(stringResource(R.string.med_days_inherit), color = SentriTheme.colors.muted, fontSize = 12.sp)
            } else {
                MedicineSearch(query, { query = it.take(80) })
                if (selected != null) SentriRow(stringResource(R.string.med_clear), null, null,
                    { pending = null; picked = true; closeSheet?.invoke() })
                if (query.isNotBlank() && filtered.isEmpty()) SentriPanel(Modifier.fillMaxWidth()) {
                    SentriRow(stringResource(R.string.med_add_named, query.trim()), null, "plus", {
                        adding = preview.addBrand(medicineId, query.trim())
                    })
                } else if (all.isEmpty()) Text(stringResource(R.string.med_no_brands), color = SentriTheme.colors.muted, fontSize = 13.sp)
                else LazyColumn(Modifier.weight(1f, fill = false)) {
                    if (query.isBlank() && all.size > 3) {
                        item { PickerCaption(stringResource(R.string.treatment_picker_recent), "clock") }
                        item { SentriPanel { Column { all.take(3).forEach { brand ->
                            MedicinePickRow(brand.name, null, selected == brand.id) { pending = brand.id; picked = true; closeSheet?.invoke() }
                        } } } }
                        item { PickerCaption(stringResource(R.string.med_other_brands), "tag") }
                        items(all.drop(3).sortedBy { it.name }, key = { it.id }) { brand ->
                            MedicinePickRow(brand.name, null, selected == brand.id) { pending = brand.id; picked = true; closeSheet?.invoke() }
                        }
                    } else item { SentriPanel { Column { filtered.forEachIndexed { i, brand ->
                        if (i > 0) MedicineRule()
                        MedicinePickRow(brand.name, null, selected == brand.id) { pending = brand.id; picked = true; closeSheet?.invoke() }
                    } } } }
                }
            }
        }
    }
}

@Composable internal fun MedicineEditSheet(item: TreatmentMedicineOption, preview: MedicineCataloguePreview, medicines: List<TreatmentMedicineOption>, onDismiss: () -> Unit) {
    var brand by remember(item.id) { mutableStateOf<MedicineBrandPreview?>(null) }
    var confirming by remember { mutableStateOf(false) }
    var addingBrand by remember { mutableStateOf(false) }
    var name by remember(item.id, brand?.id) { mutableStateOf(brand?.name ?: item.chinese) }
    val display = medicineName(item)
    LaunchedEffect(item.id, brand?.id) { name = brand?.name ?: display }
    var days by remember(item.id, brand?.id) { mutableStateOf((brand?.withdrawal ?: if (brand == null) preview.days(item.id) else null)?.toString().orEmpty()) }
    val starting = brand == null && item.id.startsWith("design:")
    val duplicate = if (brand != null) preview.brands(item.id).any { it.id != brand!!.id && it.name.equals(name.trim(), true) } else !starting && medicines.any { it.id != item.id && (it.chinese.equals(name.trim(), true) || it.english.equals(name.trim(), true)) }
    SentriSheet(if (confirming) stringResource(R.string.med_delete_title) else brand?.name ?: display,
        stringResource(R.string.home_back), stringResource(R.string.home_close),
        onDismiss = onDismiss, onClose = onDismiss, centeredTitle = true, leadingClose = true,
        pickerPresentation = true, footerContent = { close ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SentriButton(stringResource(R.string.home_back), {
                    if (confirming) confirming = false else if (brand != null) brand = null else close()
                }, Modifier.weight(1f), primary = false, leadingIcon = "back")
                SentriButton(stringResource(if (confirming) R.string.med_delete else R.string.med_save), {
                    if (confirming) {
                        if (brand != null) { preview.deleteBrand(brand!!.id); brand = null; confirming = false }
                        else { preview.delete(item); close() }
                    } else {
                        if (brand != null) { preview.saveBrand(brand!!.id, name, days); brand = null }
                        else { preview.save(item, name, days); close() }
                    }
                }, Modifier.weight(1f), enabled = confirming || (name.isNotBlank() && !duplicate && MedicineCataloguePreview.validDays(days)))
            }
        }) {
        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            CataloguePreviewLabel()
            if (confirming) Text(stringResource(R.string.med_delete_body), color = SentriTheme.colors.ink)
            else {
                if (!starting) SentriField(name, { name = it.take(80) }, stringResource(R.string.med_name), Modifier.fillMaxWidth())
                if (duplicate) Text(stringResource(R.string.med_duplicate), color = SentriTheme.colors.muted)
                SentriField(days, { days = it }, stringResource(R.string.med_days), Modifier.fillMaxWidth())
                if (brand != null) Text(stringResource(R.string.med_days_inherit), fontSize = 12.sp, color = SentriTheme.colors.muted)
                if (brand == null) {
                    PickerCaption(stringResource(R.string.med_brand), "tag")
                    val brands = preview.brands(item.id)
                    if (brands.isNotEmpty()) SentriPanel { Column { brands.forEach { b ->
                        SentriRow(b.name, null, null, { brand = b })
                    } } }
                    else Text(stringResource(R.string.med_no_brands), color = SentriTheme.colors.muted, fontSize = 13.sp)
                    SentriRow(stringResource(R.string.med_add_brand), null, "plus", { addingBrand = true })
                }
                if (!starting) SentriPanel { SentriRow(stringResource(R.string.med_delete), null, null, { confirming = true }) }
            }
        }
    }
    if (addingBrand) MedicineBrandPicker(preview, item.id, null,
        { addingBrand = false }, { id -> addingBrand = false; brand = preview.brands(item.id).firstOrNull { it.id == id } })

}
