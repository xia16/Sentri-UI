package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.production.FarrowingPigletType
import java.math.BigDecimal

/** Presentation facts. A null is unrecorded, not zero. A future task receipt supplies frozen facts. */
internal data class FarrowingTaskPerformance(
    val litters: Int,
    val bornAlive: Long?, val born: Long?, val aliveNow: Long?,
    val stillborn: Long?, val mummified: Long?,
    val afterBirthCauses: Map<FarrowingDeathCause, Long>? = null,
    val assisted: Int? = null, val weightPerLitterKg: BigDecimal? = null,
    val target: BigDecimal? = null,
) {
    init {
        require(litters >= 0)
        require(listOfNotNull(bornAlive, born, aliveNow, stillborn, mummified).all { it >= 0 })
        require(afterBirthCauses?.all { !it.key.bornDead && it.value >= 0 } != false)
        require(assisted == null || assisted in 0..litters)
        require(weightPerLitterKg?.signum() != -1 && target?.signum() != -1)
    }
    val bornDead get() = stillborn?.let { s -> mummified?.let { s + it } }
    val diedAfterBirth get() = afterBirthCauses?.values?.sum()
    val balanced get() = born != null && aliveNow != null && diedAfterBirth != null && bornDead != null &&
        aliveNow + diedAfterBirth!! + bornDead!! == born
}

/** Legacy reads prove birth facts only, not current inventory, assistance or a closing snapshot. */
internal fun farrowingTaskPerformance(rows: List<FarrowingRoomRow>): FarrowingTaskPerformance {
    val finished = rows.filter { it.finishedLitter }
    fun sumKnown(values: List<Int?>): Long? = if (finished.isNotEmpty() && values.all { it != null })
        values.sumOf { it!!.toLong() } else null
    val bornAlive = sumKnown(finished.map { it.recordedBornAlive })
    val bornDead = sumKnown(finished.map { it.recordedBornDead })
    fun birthCause(type: FarrowingPigletType): Long? {
        if (bornDead == null) return null
        return finished.map { row ->
            val result = row.pig.result ?: return null
            result.ledger?.let { return@map (if (type == FarrowingPigletType.STILLBORN) it.stillborn else it.mummified).toLong() }
            val counts = result.counts
            if (counts.distinctBy { it.type }.size != counts.size) return null
            val s = counts.filter { it.type in setOf(FarrowingPigletType.STILLBORN, FarrowingPigletType.MUMMY) }.sumOf { it.count.toLong() }
            if (s != row.recordedBornDead?.toLong()) return null
            counts.singleOrNull { it.type == type }?.count?.toLong() ?: 0L
        }.sum()
    }
    return FarrowingTaskPerformance(finished.size, bornAlive,
        bornAlive?.let { a -> bornDead?.let { a + it } }, null,
        birthCause(FarrowingPigletType.STILLBORN), birthCause(FarrowingPigletType.MUMMY))
}

/** Mutually exclusive closure outcomes. Missing server classification is preserved explicitly. */
internal data class FarrowingTaskOutcomes(
    val finished: Int, val sowDeaths: Int,
    val removedAtEnd: Int? = null, val removedEarlier: Int? = null,
    val aborted: Int? = null, val notInPig: Int? = null,
    val unclassifiedLeft: Int = 0, val unclassified: Int = 0,
) {
    init { require(listOfNotNull(finished, sowDeaths, removedAtEnd, removedEarlier, aborted, notInPig,
        unclassifiedLeft, unclassified).all { it >= 0 }) }
    val total get() = listOfNotNull(finished, sowDeaths, removedAtEnd, removedEarlier, aborted, notInPig,
        unclassifiedLeft, unclassified).sum()
}

internal fun farrowingTaskOutcomes(projection: FarrowingTaskProjection): FarrowingTaskOutcomes {
    val deaths = projection.rows.count { it.sowDied }
    val abortions = projection.rows.count { !it.sowDied && it.confirmedAbortion }
    return FarrowingTaskOutcomes(
        finished = projection.rows.count { !it.sowDied && it.status == FarrowingRoomStatus.DONE },
        sowDeaths = deaths, aborted = abortions,
        removedEarlier = projection.rows.count { it.removedFromBatch }.takeIf { it > 0 },
        unclassifiedLeft = projection.rows.count { !it.sowDied && it.status == FarrowingRoomStatus.LEFT && !it.confirmedAbortion && !it.removedFromBatch },
        unclassified = projection.rows.count { !it.sowDied && it.status in setOf(FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.AWAITING, FarrowingRoomStatus.UNKNOWN) })
}

/** Read-only receipt input: never synthesized from a task's operator or persisted by a screenshot. */
internal data class FarrowingTaskReceiptFacts(val early: Boolean, val endedBy: String?,
    val performance: FarrowingTaskPerformance, val outcomes: FarrowingTaskOutcomes)

internal enum class FarrowingDeathTiming { BEFORE, DURING, AFTER, UNKNOWN }
internal data class FarrowingTaskDeathFacts(val timing: FarrowingDeathTiming, val born: Long?,
    val alive: Long?, val deaths: Long?, val includedInMetrics: Boolean)

internal fun farrowingTaskDeathFacts(row: FarrowingRoomRow): FarrowingTaskDeathFacts {
    val died = com.sentri.nativeapp.home.homeMillis(row.pig.exitAt)
    val first = com.sentri.nativeapp.home.homeMillis(row.pig.result?.firstAt)
    val timing = when {
        row.finishedLitter -> FarrowingDeathTiming.AFTER
        first != null && died != null && first <= died -> FarrowingDeathTiming.DURING
        first != null && died != null && first > died -> FarrowingDeathTiming.BEFORE
        else -> FarrowingDeathTiming.UNKNOWN
    }
    return FarrowingTaskDeathFacts(timing,
        row.recordedBornAlive?.let { a -> row.recordedBornDead?.let { a.toLong() + it } }, null, null, row.finishedLitter)
}
