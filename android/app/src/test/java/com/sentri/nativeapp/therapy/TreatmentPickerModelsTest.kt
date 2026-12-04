package com.sentri.nativeapp.therapy

import org.junit.Assert.*
import org.junit.Test

class TreatmentPickerModelsTest {
    @Test fun `only exact unambiguous directory names receive a design category`() {
        assertEquals("antibiotics", treatmentMedicineCategory(TherapyMedication("m", "f", "阿莫西林", "Amoxicillin")))
        assertEquals("other", treatmentMedicineCategory(TherapyMedication("m", "f", "未知药", "Unknown")))
        assertEquals("other", treatmentMedicineCategory(TherapyMedication("m", "f", "阿莫西林", "Oxytocin")))
    }
    @Test fun `method options are route vocabulary rather than legacy procedure details`() {
        assertEquals(listOf("Injection", "Oral", "Topical", "In feed", "In water"), treatmentMethodOptions.map { it.code })
    }
    @Test fun `starting catalogue fills all seven categories and real identity wins without fabricated IDs`() {
        val options = treatmentMedicineOptions(emptyList())
        assertEquals(58, options.size)
        assertEquals(treatmentMedicineCategories.map { it.id }.toSet(), options.map { it.category }.toSet())
        assertTrue(options.all { it.backendId == null })
        val merged = treatmentMedicineOptions(listOf(TherapyMedication("real-amox", "f", "阿莫西林", "Amoxicillin")))
        val amox = merged.filter { it.english == "Amoxicillin" }
        assertEquals(1, amox.size)
        assertEquals("design:amoxicillin", amox.single().id)
        assertEquals("real-amox", amox.single().backendId)
        assertTrue(merged.first { it.english == "Meloxicam" }.backendId == null)
    }

}
