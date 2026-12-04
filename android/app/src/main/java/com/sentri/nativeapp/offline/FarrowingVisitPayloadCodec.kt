package com.sentri.nativeapp.offline

import com.sentri.nativeapp.farrowing.*
import org.json.JSONObject

internal object FarrowingVisitPayloadCodec {
    fun encode(input: FarrowingVisitInput) = JSONObject().put("task", input.taskId).put("pig", input.pigId)
        .put("baseline", input.baseline ?: JSONObject.NULL).put("bornAlive", input.counts.bornAlive)
        .put("deaths", JSONObject().apply {
            FarrowingDeathCause.entries.forEach { put(it.name, input.counts.deaths.value(it)) }
        })
        .apply {
            input.photos?.let { put("photos", it.encode()) }
            input.replacesVisit?.let { put("replacesVisit", it) }
            if (input.afterFinish) put("afterFinish", true)
            input.expectedVersion?.let { put("version", it) }
        }

    fun decode(input: JSONObject): FarrowingVisitInput {
        val fields = setOf("task", "pig", "baseline", "bornAlive", "deaths")
        val actual = input.keys().asSequence().toSet()
        require(actual.containsAll(fields) && (actual - fields).all { it in setOf("photos", "replacesVisit", "afterFinish", "version") })
        val deaths = input.getJSONObject("deaths")
        require(deaths.keys().asSequence().toSet() == FarrowingDeathCause.entries.map { it.name }.toSet())
        val counts = FarrowingDeathCause.entries.fold(FarrowingDeaths()) { acc, cause ->
            acc.with(cause, readCount(deaths, cause.name))
        }
        return FarrowingVisitInput(input.get("task") as String, input.get("pig") as String,
            if (input.isNull("baseline")) null else input.get("baseline") as String,
            FarrowingVisitDraft(readCount(input, "bornAlive"), counts),
            if (input.has("photos")) MortalityPhotoSet.decode(input.getJSONObject("photos")) else null,
            if (input.has("replacesVisit")) input.get("replacesVisit") as String else null,
            if (input.has("afterFinish")) input.get("afterFinish") as Boolean else false,
            if (input.has("version")) readCount(input, "version") else null)
    }

    private fun readCount(json: JSONObject, name: String): Int {
        val raw = json.get(name)
        require(raw is Int || raw is Long)
        return (raw as Number).toLong().also { require(it in 0..Int.MAX_VALUE.toLong()) }.toInt()
    }
}
