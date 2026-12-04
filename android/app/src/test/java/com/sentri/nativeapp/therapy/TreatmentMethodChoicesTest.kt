package com.sentri.nativeapp.therapy

import org.junit.Assert.*
import org.junit.Test

class TreatmentMethodChoicesTest {
    private val im = TherapyTreatment("im", "注射", "Injection", "肌肉注射", "Intramuscular injection")
    private val sc = im.copy(id = "sc", detailChinese = "皮下注射", detailEnglish = "Subcutaneous injection")
    @Test fun repeatedParentLabelsBecomeOneGroupWithoutLosingDifferentRoutes() {
        val oral = TherapyTreatment("water", "口服", "Oral", "饮水", "Drinking water")
        val groups = treatmentMethodGroups(listOf(im, sc, oral))
        assertEquals(2, groups.size)
        assertEquals(listOf("im", "sc"), groups.first().choices.map { it.method.id })
        assertEquals("Subcutaneous injection", sc.methodLabel(false, detail = true))
        assertEquals("注射", sc.methodLabel(true))
    }
    @Test fun actualDuplicateDetailsCollapseAndRetainTheAlreadySelectedServerId() {
        val alias = im.copy(id = "same", chinese = " 注射 ", english = "injection", detailEnglish = "Intramuscular  injection")
        val choice = treatmentMethodGroups(listOf(im, alias)).single().choices.single()
        assertEquals(setOf("im", "same"), choice.sourceIds)
        assertEquals("same", choice.selectedId("same"))
        assertEquals("im", choice.selectedId(null))
    }
    @Test fun translationFallbackAndNoDetailKeepTheActualMethodName() {
        assertEquals("Injection", im.copy(chinese = "", detailChinese = "", detailEnglish = "").methodLabel(true, detail = true))
        assertTrue(treatmentMethodGroups(emptyList()).isEmpty())
    }
}
