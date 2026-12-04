package com.sentri.nativeapp.therapy

import org.junit.Assert.*
import org.junit.Test

class MedicineCataloguePreviewTest {
    @Test fun additionsAreSharedLocallyAndCannotBecomeBackendIdentities() {
        val preview = MedicineCataloguePreview()
        val item = preview.add("New medicine", "antibiotics", emptyList())
        assertNull(item.backendId)
        assertEquals(item.id, preview.add(" new MEDICINE ", "pain", emptyList()).id)
        assertTrue(preview.options(emptyList()).any { it.id == item.id })
        assertFalse(MedicineCataloguePreview().options(emptyList()).any { it.id == item.id })
        val brand = preview.addBrand(item.id, "Brand A")
        preview.saveBrand(brand.id, "Brand A", "0")
        assertEquals(0, preview.brands(item.id).single().withdrawal)
        preview.delete(item)
        assertTrue(preview.brands(item.id).isEmpty())
        assertFalse(preview.options(emptyList()).any { it.id == item.id })
    }
    @Test fun catalogueNamesAreProtectedAndEditedBackendEntriesRemainPreviews() {
        val preview = MedicineCataloguePreview()
        val real = listOf(TherapyMedication("real", "farm", "自建药", "Farm medicine"))
        val seed = preview.options(real).first { it.id == "design:amoxicillin" }
        try { preview.delete(seed); fail("Starting medicines cannot be deleted") } catch (_: IllegalArgumentException) { }
        preview.save(seed, "Changed", "")
        assertEquals("Amoxicillin", preview.options(real).first { it.id == seed.id }.english)
        val farm = preview.options(real).first { it.id == "real" }
        preview.save(farm, "Renamed", "3")
        assertNull(preview.options(real).first { it.id == "real" }.backendId)
        assertEquals("Farm medicine", real.single().english)
        assertFalse(MedicineCataloguePreview.validDays("-1"))
        assertFalse(MedicineCataloguePreview.validDays("2.5"))
    }
    @Test fun switchingMedicinesClearsBrandButSameMedicineRetainsIt() {
        val draft = TreatmentDraft(listOf("pig"), medicineId = "a", brandId = "brand")
        assertNull(draft.chooseMedicine("b").brandId)
        assertEquals("brand", draft.chooseMedicine("a").brandId)
    }
}
