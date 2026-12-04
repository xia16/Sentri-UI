package com.sentri.nativeapp.inspection

import java.util.TimeZone
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class RecordDayCalculationTest {
    @Test fun localDaysRespectTimezoneMidnightAndDstWithoutCalendarAllocation() {
        val original = TimeZone.getDefault()
        try {
            TimeZone.setDefault(TimeZone.getTimeZone("Asia/Shanghai"))
            assertEquals(RecordDay.of(1970, 1, 1), RecordDay.fromMillis(-1))
            assertEquals(RecordDay.of(1970, 1, 2), RecordDay.fromMillis(16 * 3_600_000L))
            TimeZone.setDefault(TimeZone.getTimeZone("America/New_York"))
            assertEquals(RecordDay.of(1969, 12, 31), RecordDay.fromMillis(0))
            // Spring-forward and fall-back still belong to their actual local day.
            val format = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'").apply { timeZone = TimeZone.getTimeZone("UTC") }
            for (instant in listOf("2026-03-08T06:59:59Z", "2026-03-08T07:00:00Z"))
                assertEquals(RecordDay.of(2026, 3, 8), RecordDay.fromMillis(format.parse(instant)!!.time))
            for (instant in listOf("2026-11-01T05:59:59Z", "2026-11-01T06:00:00Z"))
                assertEquals(RecordDay.of(2026, 11, 1), RecordDay.fromMillis(format.parse(instant)!!.time))
        } finally { TimeZone.setDefault(original) }
    }

    @Test fun memoRetainsStrictDateValidation() {
        repeat(2) {
            assertEquals(RecordDay.of(2024, 2, 29), RecordDay.parse("2024-02-29"))
            assertThrows(IllegalArgumentException::class.java) { RecordDay.parse("2025-02-29") }
            assertThrows(IllegalArgumentException::class.java) { RecordDay.parse("2026-1-01") }
        }
    }
}
