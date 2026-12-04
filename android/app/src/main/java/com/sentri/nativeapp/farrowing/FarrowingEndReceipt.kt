package com.sentri.nativeapp.farrowing

import org.json.JSONObject

internal data class FarrowingEndReceipt(val at: String, val facts: FarrowingTaskReceiptFacts, val operatorId: String? = null)

internal fun readFarrowingEndReceipt(receipt: JSONObject): FarrowingEndReceipt {
    fun ids(key: String): Set<String> = receipt.getJSONArray(key).let { rows -> (0 until rows.length()).map(rows::getString).toSet() }
    val sowDeaths = ids("sow_deaths")
    val finished = ids("finished")
    val removed = ids("removed_not_farrowed") - sowDeaths - finished
    val outcomeRecords = receipt.optJSONArray("outcomes")?.objects().orEmpty()
    // Index by sow using the immutable result embedded in the EXIT operation. No pig is counted twice.
    val other = outcomeRecords.filterNot { it.optBoolean("is_reversed") }.mapNotNull { row ->
        val result = row.optJSONObject("result") ?: return@mapNotNull null
        val sow = result.auditText("pig_id") ?: return@mapNotNull null
        result.auditText("outcome")?.let { sow to it }
    }.toMap().filterKeys { it !in sowDeaths && it !in finished && it !in removed }
    val classified = setOf("LEFT_BATCH", "ABORTED", "NOT_IN_PIG", "REMOVED_NOT_FARROWED")
    val groups = receipt.optJSONArray("groups")?.objects().orEmpty()
    val birthGroups = groups.filter { it.auditText("pig_id") in finished && it.optLong("born_count", -1L) > 0 }
    val litters = receipt.getInt("birth_litter_count")
    val fullBirthGroups = birthGroups.takeIf { litters > 0 && it.size == litters }
    fun sumKnown(key: String): Long? = fullBirthGroups?.takeIf { rows -> rows.all { it.optLong(key, -1) >= 0 } }
        ?.sumOf { it.getLong(key) }
    val afterBirthCauses = fullBirthGroups?.map { it.optJSONObject("death_counts") }?.takeIf { it.all { map -> map != null } }
        ?.let { deaths ->
            mapOf(FarrowingDeathCause.CRUSHED to "crushed", FarrowingDeathCause.SCOURS to "scours",
                FarrowingDeathCause.STARVED to "starve_out", FarrowingDeathCause.PUT_DOWN to "put_down", FarrowingDeathCause.OTHER to "other")
                .mapValues { (_, key) -> deaths.sumOf { it!!.optLong(key) } }
        }
    val assisted = fullBirthGroups?.takeIf { rows -> rows.all { it.opt("assisted") is Boolean } }?.count { it.getBoolean("assisted") }
    return FarrowingEndReceipt(receipt.getString("ended_at"), FarrowingTaskReceiptFacts(removed.isNotEmpty(),
        null, FarrowingTaskPerformance(litters, receipt.getLong("born_alive_count").takeIf { litters > 0 }, sumKnown("born_count"),
            sumKnown("alive_piglet_count"), sumKnown("stillborn_count"), sumKnown("mummified_count"), afterBirthCauses, assisted,
            weightPerLitterKg = receipt.auditText("average_litter_weight_kg")?.toBigDecimal()),
        FarrowingTaskOutcomes(finished = (finished - sowDeaths).size, sowDeaths = sowDeaths.size,
            removedAtEnd = removed.size, removedEarlier = other.values.count { it == "LEFT_BATCH" || it == "REMOVED_NOT_FARROWED" },
            aborted = other.values.count { it == "ABORTED" }, notInPig = other.values.count { it == "NOT_IN_PIG" },
            unclassifiedLeft = other.values.count { it !in classified })), receipt.auditText("operator_id"))
}
