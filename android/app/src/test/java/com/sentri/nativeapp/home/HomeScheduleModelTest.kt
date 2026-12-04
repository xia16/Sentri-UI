package com.sentri.nativeapp.home

import org.junit.Assert.*
import org.junit.Test
import java.util.*

class HomeScheduleModelTest {
    private fun at(year: Int, month: Int, day: Int) = Calendar.getInstance(TimeZone.getTimeZone("Asia/Shanghai")).apply {
        clear(); set(year, month - 1, day, 12, 0)
    }.timeInMillis
    @Test fun `week is farm local Monday through Sunday with ISO paging`() {
        val week = scheduleWeek(at(2021, 7, 8), "Asia/Shanghai", 0, Locale.ENGLISH)
        assertEquals("5 – 11 Jul", week.label)
        assertEquals(27, week.weekNumber)
        assertEquals(26, week.previousWeek)
        assertEquals(28, week.nextWeek)
        assertEquals(3, week.days.indexOfFirst { it.today })
        assertEquals("2021-07-05", week.days.first().key)
        val year = scheduleWeek(at(2021, 1, 1), "Asia/Shanghai", 0, Locale.ENGLISH)
        assertEquals(53, year.weekNumber)
        assertEquals(1, year.nextWeek)
    }
    @Test fun `full batch SN and only three known count styles are retained`() {
        val week = scheduleWeek(at(2021, 7, 8), "Asia/Shanghai", 0, Locale.ENGLISH)
        val row = HomeCardDisplay("production:28", "production", "Farrowing", "Batch 000028", 2, "2 pigs",
            "2021-07-07T00:00:00+08:00", days = 6, scheduleLabel = "000028",
            daily = mapOf("2021-07-07" to (4 to 1), "2021-07-08" to (1 to 2), "2021-07-09" to (0 to 5)))
        val cells = prepareScheduleBoard(listOf(row), week, "production", "Asia/Shanghai").lines.mapNotNull { it.row }.single()
        assertEquals("000028", cells.label)
        assertEquals(listOf("", "", "d4", "o2", "p5", "", ""), cells.cells)
        assertEquals("1.2k", scheduleCompact("1234"))
    }
    @Test fun `unknown days stay blank even for an overdue production plan`() {
        val week = scheduleWeek(at(2021, 7, 8), "Asia/Shanghai", 0, Locale.ENGLISH)
        val row = HomeCardDisplay("p:27", "production", "Processing", "Batch 000027", 4, "4 litters",
            "2021-07-01T00:00:00+08:00", 2, scheduleLabel = "000027",
            scheduleCells = mapOf("2021-07-05" to "v–", "2021-07-06" to "n", "2021-07-08" to "u", "2021-07-09" to "e4"))
        val cells = prepareScheduleBoard(listOf(row), week, "production", "Asia/Shanghai").lines.mapNotNull { it.row }.single().cells
        assertTrue(cells.all { it.isEmpty() })
    }
    @Test fun `known zero is shown missing and invalid counts stay empty and filters stay separate`() {
        val week = scheduleWeek(at(2021, 7, 8), "Asia/Shanghai", 0, Locale.ENGLISH)
        val row = HomeCardDisplay("production:1", "production", "Pregnancy", "Batch 1", 3, "3 pigs",
            "2021-07-01T00:00:00+08:00", 2,
            daily = mapOf("2021-07-05" to (0 to 0), "2021-07-06" to (-1 to -1), "2021-07-08" to (0 to 0), "2021-07-09" to (0 to 0)))
        val other = row.copy(key = "vaccination:1", category = "vaccination")
        val board = prepareScheduleBoard(listOf(row, other), week, "production", "Asia/Shanghai")
        assertEquals(listOf("production:1"), board.lines.mapNotNull { it.row?.card?.key })
        assertEquals(listOf("d0", "", "", "o0", "p0", "", ""), board.lines.mapNotNull { it.row }.single().cells)
    }
}
