package com.sentri.nativeapp.home

import com.sentri.nativeapp.pigs.FarmUnit
import org.junit.Assert.*
import org.junit.Test

class HomeTransferRouteLabelTest {
    private val from = FarmUnit("u7", "farm", "七单元", "Unit 7", "Z-A-7", "AnimalHousing",
        "section-a", "A", "妊娠舍", "Gestation", "Z", "生产区", "Production zone")
    private val to = from.copy(id = "u6", nameCn = "六单元", nameEn = "Unit 6", locationCode = "Z-B-6",
        sectionId = "section-b", sectionCode = "B", sectionNameCn = "分娩舍", sectionNameEn = "Farrowing")

    @Test fun `route resolves cross section identities without losing SN or location context`() {
        assertEquals("Gestation · Unit 7", homeTransferRouteLabel(listOf("Z-A-7"), listOf(from, to), false))
        assertEquals("Farrowing · Unit 6", homeTransferRouteLabel(listOf("Z-B-6"), listOf(from, to), false))
        assertEquals("分娩舍 · 六单元", homeTransferRouteLabel(listOf("Z-B-6"), listOf(from, to), true))
    }

    @Test fun `missing or ambiguous units retain their original codes and empty routes stay unknown`() {
        assertEquals("Z-C-8", homeTransferRouteLabel(listOf("Z-C-8", "Z-C-8"), listOf(from), false))
        assertEquals("Z-A-7", homeTransferRouteLabel(listOf("Z-A-7"), listOf(from, from.copy(id = "duplicate")), false))
        assertNull(homeTransferRouteLabel(emptyList(), listOf(from), false))
    }
}
