package com.sentri.nativeapp.farrowing

import java.math.BigDecimal

/** Editing state, including incomplete decimal input; never a confirmed Finish receipt. */
data class FarrowingFinishDraft(val weak: Int = 0, val deformed: Int = 0,
    val assisted: Boolean = false, val weightText: String = "") {
    init { require(weak >= 0 && deformed >= 0 && weightText.length <= 32) }
    fun details(alive: Int?): FarrowingFinishDetails? {
        if (alive == null || alive < 0 || weak.toLong() + deformed > alive) return null
        val text = weightText.trim().replace(',', '.')
        val weight = if (text.isEmpty()) null else {
            if (!Regex("(?:[0-9]+(?:\\.[0-9]?)?|\\.[0-9])").matches(text)) return null
            text.toBigDecimalOrNull() ?: return null
        }
        return runCatching { FarrowingFinishDetails(weak, deformed, assisted, weight) }.getOrNull()
    }
}
