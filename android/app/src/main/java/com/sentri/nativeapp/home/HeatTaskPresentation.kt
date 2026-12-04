package com.sentri.nativeapp.home

import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.inspection.RecordDay

internal fun heatExpectedDays(pig: EstrusPig, now: Long, timezone: String?): Int? {
    val today = RecordDay.parse(homeDay(now, timezone)).value
    fun day(at: String?, offset: Int) = homeMillis(at)?.let { RecordDay.parse(homeDay(it, timezone)).value + offset }
    return listOfNotNull(day(pig.lastEstrusAt, 21), day(pig.lastLactationAt, 5)).minOrNull()?.let { (it - today).toInt() }
}
internal fun heatInHeat(pig: EstrusPig) = pig.isInEstrus == true || pig.checkStatus == EstrusStatus.IN_ESTRUS
internal fun heatMatches(pig: EstrusPig, lens: String, filter: String, query: String, now: Long, zone: String?): Boolean {
    val expected = if (filter in setOf("due", "future", "unknown")) heatExpectedDays(pig, now, zone) else null
    return heatMatchesWithForecast(pig, lens, filter, query, expected)
}
internal fun heatMatchesWithForecast(pig: EstrusPig, lens: String, filter: String, query: String, expected: Int?): Boolean {
    if (pig.disabled || (lens == "waiting" && heatInHeat(pig)) || (lens == "heat" && !heatInHeat(pig))) return false
    if (query.isNotBlank() && listOfNotNull(pig.earTag, pig.earNotch).none { it.contains(query, ignoreCase = true) }) return false
    return when (filter) {
        "signs" -> pig.checkStatus == EstrusStatus.SIGNS_OF_ESTRUS && !heatInHeat(pig)
        "due" -> expected != null && expected <= 0 && !heatInHeat(pig)
        "future" -> expected != null && expected > 0 && !heatInHeat(pig)
        "unknown" -> expected == null && !heatInHeat(pig)
        else -> true
    }
}

internal data class HeatRowFacts(val expected: Int?, val stamp: String?)
internal fun prepareHeatFacts(pigs: List<EstrusPig>, now: Long, zone: String?, locale: java.util.Locale): Map<String, HeatRowFacts> {
    val stamp = java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT, java.text.DateFormat.SHORT, locale)
    stamp.timeZone = com.sentri.nativeapp.network.FarmTimezone.zone(zone) ?: java.util.TimeZone.getDefault()
    return pigs.associate { pig ->
        val recordedAt = if (pig.isInEstrus == true) homeMillis(pig.estrusAt) ?: homeMillis(pig.checkAt) else homeMillis(pig.checkAt)
        pig.id to HeatRowFacts(heatExpectedDays(pig, now, zone), recordedAt?.let { stamp.format(java.util.Date(it)) })
    }
}
