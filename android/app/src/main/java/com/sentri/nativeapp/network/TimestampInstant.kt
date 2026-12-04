package com.sentri.nativeapp.network

import java.math.BigDecimal
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

/** Only exact, successfully parsed timestamps are retained; offsets/precision remain part of the key. */
internal class TimestampValueMemo<T>(private val capacity: Int) {
    private val values = LinkedHashMap<String, T>(capacity, .75f, true)
    @Synchronized fun get(value: String): T? = values[value]
    @Synchronized fun remember(value: String, parsed: T) {
        if (value.length > 80) return // Long fractional inputs keep full support without occupying the memo.
        values[value] = parsed
        if (values.size > capacity) values.remove(values.keys.first())
    }
}

/** Compare offset timestamps at arbitrary fractional precision while retaining their original text. */
object TimestampInstant {
    private val values = TimestampValueMemo<BigDecimal>(512)
    private val pattern = Regex("^(\\d{4}-\\d{2}-\\d{2})[T ](\\d{2}:\\d{2}:\\d{2})(?:\\.(\\d+))?(Z|[+-]\\d{2}:?\\d{2})$")
    private val formatters = object : ThreadLocal<SimpleDateFormat>() {
        override fun initialValue() = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.ROOT).apply {
            isLenient = false; timeZone = TimeZone.getTimeZone("UTC")
        }
    }
    fun seconds(value: String): BigDecimal {
        values.get(value)?.let { return it }
        return parseSeconds(value).also { values.remember(value, it) }
    }
    private fun parseSeconds(value: String): BigDecimal {
        TimestampAdapter.validate(value)
        val match = requireNotNull(pattern.matchEntire(value))
        val base = "${match.groupValues[1]}T${match.groupValues[2]}"
        val formatter = requireNotNull(formatters.get())
        val whole = BigDecimal.valueOf(requireNotNull(formatter.parse(base)).time).movePointLeft(3)
        val fraction = match.groupValues[3].let { if (it.isEmpty()) BigDecimal.ZERO else BigDecimal("0.$it") }
        val zone = match.groupValues[4]
        if (zone == "Z") return whole + fraction
        val digits = zone.substring(1).replace(":", "")
        val offset = BigDecimal(digits.take(2).toInt() * 3600 + digits.takeLast(2).toInt() * 60)
        return whole + fraction + if (zone[0] == '+') -offset else offset
    }
}
