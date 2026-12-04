package com.sentri.nativeapp.network

import org.junit.Assert.*
import org.junit.Test
import java.math.BigDecimal
import java.util.concurrent.Executors

class TimestampReuseTest {
    @Test fun reusedParsersRemainStrictAfterInvalidInputAndAcrossThreads() {
        val workers = Executors.newFixedThreadPool(4)
        try {
            val calls = (1..8).map { workers.submit {
                repeat(20) { iteration ->
                    for (invalid in listOf("2025-02-29T00:00:00Z", "2024-02-30T00:00:00Z", "2024-01-01T25:00:00Z")) {
                        try { TimestampAdapter.validate(invalid); fail("Invalid date accepted") }
                        catch (_: IllegalArgumentException) { }
                    }
                    val fresh = "${2100 + iteration}-01-01T00:00:00Z"
                    assertEquals(fresh, TimestampAdapter.validate(fresh))
                    assertEquals("2024-02-29T00:00:00.123456789+08:00", TimestampAdapter.validate("2024-02-29T00:00:00.123456789+08:00"))
                    val local = TimestampInstant.seconds("2024-02-29T00:00:00.123456789+08:00")
                    val utc = TimestampInstant.seconds("2024-02-28T16:00:00.123456789Z")
                    assertEquals(0, local.compareTo(utc))
                    assertEquals(0, local.remainder(BigDecimal.ONE).compareTo(BigDecimal("0.123456789")))
                }
            } }
            calls.forEach { it.get() }
        } finally { workers.shutdownNow() }
    }
}
