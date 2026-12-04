package com.sentri.nativeapp.therapy

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.util.UUID

internal data class CatalogueEdit(val name: String?, val withdrawal: Int?)
data class MedicineBrandPreview(val id: String, val medicineId: String, val name: String, val withdrawal: Int?)

/** Scoped to the directory lease. These edits never enter the real medicine registry or treatment queue. */
class MedicineCataloguePreview {
    private var added by mutableStateOf(emptyList<TreatmentMedicineOption>())
    private var edits by mutableStateOf(emptyMap<String, CatalogueEdit>())
    private var removed by mutableStateOf(emptySet<String>())
    private var brandRows by mutableStateOf(emptyList<MedicineBrandPreview>())
    internal fun options(real: List<TherapyMedication>) = (treatmentMedicineOptions(real) + added)
        .filter { it.id !in removed }.map { item -> edits[item.id]?.let { edit ->
            item.copy(chinese = edit.name ?: item.chinese, english = edit.name ?: item.english, backendId = null)
        } ?: item }
    internal fun add(name: String, category: String, real: List<TherapyMedication>): TreatmentMedicineOption {
        require(name.trim().isNotEmpty() && name.trim().length <= 80 && treatmentMedicineCategories.any { it.id == category })
        options(real).firstOrNull { it.chinese.equals(name.trim(), true) || it.english.equals(name.trim(), true) }?.let { return it }
        return TreatmentMedicineOption("local:${UUID.randomUUID()}", name.trim(), name.trim(), category).also { added = added + it }
    }
    internal fun save(item: TreatmentMedicineOption, name: String, withdrawal: String) {
        require(validDays(withdrawal) && name.trim().isNotEmpty() && name.trim().length <= 80)
        edits = edits + (item.id to CatalogueEdit(if (item.id.startsWith("design:")) null else name.trim(), withdrawal.toIntOrNull()))
    }
    internal fun days(id: String): Int? = edits[id]?.withdrawal
    internal fun delete(item: TreatmentMedicineOption) {
        require(!item.id.startsWith("design:"))
        removed = removed + item.id
        brandRows = brandRows.filterNot { it.medicineId == item.id }
    }
    fun brands(medicineId: String) = brandRows.filter { it.medicineId == medicineId }
    fun addBrand(medicineId: String, name: String): MedicineBrandPreview {
        require(name.trim().isNotEmpty() && name.trim().length <= 80)
        brands(medicineId).firstOrNull { it.name.equals(name.trim(), true) }?.let { return it }
        return MedicineBrandPreview("local-brand:${UUID.randomUUID()}", medicineId, name.trim(), null)
            .also { brandRows = listOf(it) + brandRows }
    }
    fun saveBrand(id: String, name: String, withdrawal: String) {
        require(validDays(withdrawal) && name.trim().isNotEmpty() && name.trim().length <= 80)
        require(brandRows.any { it.id == id })
        brandRows = brandRows.map { if (it.id == id) it.copy(name = name.trim(), withdrawal = withdrawal.toIntOrNull()) else it }
    }
    fun deleteBrand(id: String) { brandRows = brandRows.filterNot { it.id == id } }
    companion object {
        fun validDays(value: String) = value.isBlank() || value.toIntOrNull()?.let { it >= 0 } == true
    }
}
