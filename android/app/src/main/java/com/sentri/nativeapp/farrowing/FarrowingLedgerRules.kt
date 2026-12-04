package com.sentri.nativeapp.farrowing

import java.math.BigDecimal

/** Product ledger arithmetic. These values are not an upload receipt or a legacy command. */
enum class FarrowingDeathCause(val bornDead: Boolean) {
    STILLBORN(true), MUMMIFIED(true), CRUSHED(false), SCOURS(false), STARVED(false), PUT_DOWN(false), OTHER(false),
}

data class FarrowingDeaths(
    val stillborn: Int = 0, val mummified: Int = 0, val crushed: Int = 0,
    val scours: Int = 0, val starved: Int = 0, val putDown: Int = 0, val other: Int = 0,
) {
    init { require(values.all { it >= 0 }); total }
    private val values get() = listOf(stillborn, mummified, crushed, scours, starved, putDown, other)
    val bornDead get() = count(stillborn.toLong() + mummified)
    val diedAfterBirth get() = count(crushed.toLong() + scours + starved + putDown + other)
    val total get() = count(bornDead.toLong() + diedAfterBirth)
    operator fun plus(other: FarrowingDeaths) = FarrowingDeaths(
        count(stillborn.toLong() + other.stillborn), count(mummified.toLong() + other.mummified),
        count(crushed.toLong() + other.crushed), count(scours.toLong() + other.scours),
        count(starved.toLong() + other.starved), count(putDown.toLong() + other.putDown), count(this.other.toLong() + other.other))
    fun value(cause: FarrowingDeathCause) = when (cause) {
        FarrowingDeathCause.STILLBORN -> stillborn; FarrowingDeathCause.MUMMIFIED -> mummified
        FarrowingDeathCause.CRUSHED -> crushed; FarrowingDeathCause.SCOURS -> scours
        FarrowingDeathCause.STARVED -> starved; FarrowingDeathCause.PUT_DOWN -> putDown; FarrowingDeathCause.OTHER -> other
    }
    fun with(cause: FarrowingDeathCause, value: Int) = when (cause) {
        FarrowingDeathCause.STILLBORN -> copy(stillborn = value); FarrowingDeathCause.MUMMIFIED -> copy(mummified = value)
        FarrowingDeathCause.CRUSHED -> copy(crushed = value); FarrowingDeathCause.SCOURS -> copy(scours = value)
        FarrowingDeathCause.STARVED -> copy(starved = value); FarrowingDeathCause.PUT_DOWN -> copy(putDown = value)
        FarrowingDeathCause.OTHER -> copy(other = value)
    }
}

/** A visit is local until a receipt accepts it. Closing the UI must not publish this draft. */
data class FarrowingVisitDraft(val bornAlive: Int = 0, val deaths: FarrowingDeaths = FarrowingDeaths()) {
    init { require(bornAlive >= 0); count(bornAlive.toLong() + deaths.total) }
    val empty get() = bornAlive == 0 && deaths.total == 0
}

data class FarrowingFinishDetails(val weak: Int = 0, val deformed: Int = 0,
    val assisted: Boolean = false, val litterWeightKg: BigDecimal? = null) {
    init {
        require(weak >= 0 && deformed >= 0)
        litterWeightKg?.let { require(it.signum() >= 0 && it.stripTrailingZeros().scale() <= 1) }
    }
    fun healthy(aliveAtFinish: Int): Int = count(aliveAtFinish.toLong() - weak - deformed)
}

/** Complete ledger facts only. Legacy cumulative birth categories cannot construct Alive now. */
data class FarrowingLitterTotals(val bornAlive: Int = 0, val deaths: FarrowingDeaths = FarrowingDeaths(),
    val fosteredIn: Int = 0, val fosteredOut: Int = 0, val lockedBorn: Int? = null, val currentAlive: Int? = null) {
    init {
        require(bornAlive >= 0 && fosteredIn >= 0 && fosteredOut >= 0)
        born; alive
        require(lockedBorn == null || lockedBorn == born)
    }
    val born get() = count(bornAlive.toLong() + deaths.bornDead)
    val alive get() = currentAlive?.let { count(it.toLong()) } ?: count(bornAlive.toLong() + fosteredIn - fosteredOut - deaths.diedAfterBirth)
    val finished get() = lockedBorn != null
    fun preview(visit: FarrowingVisitDraft): FarrowingLitterTotals {
        require(!finished || visit.bornAlive == 0) { "Born is locked at Finish" }
        return copy(bornAlive = count(bornAlive.toLong() + visit.bornAlive - if (finished) visit.deaths.bornDead else 0),
            deaths = deaths + visit.deaths,
            currentAlive = currentAlive?.let { count(it.toLong() + visit.bornAlive - visit.deaths.diedAfterBirth -
                if (finished) visit.deaths.bornDead else 0) })
    }
    fun finish(details: FarrowingFinishDetails): FarrowingLitterTotals {
        require(!finished && born > 0)
        details.healthy(alive)
        return copy(lockedBorn = born)
    }
    fun send(quantity: Int): FarrowingLitterTotals {
        require(quantity > 0 && quantity <= alive)
        return copy(fosteredOut = count(fosteredOut.toLong() + quantity), currentAlive = currentAlive?.minus(quantity))
    }
    fun receive(quantity: Int): FarrowingLitterTotals {
        require(quantity > 0)
        return copy(fosteredIn = count(fosteredIn.toLong() + quantity), currentAlive = currentAlive?.let { count(it.toLong() + quantity) })
    }
}

private fun count(value: Long): Int {
    require(value in 0..Int.MAX_VALUE.toLong()) { "Count is negative or too large" }
    return value.toInt()
}
