package com.sentri.nativeapp.inspection

import java.math.BigDecimal

/** Explicit sample allowances for frontend review; no server feeding data is inferred. */
enum class FeedBlock { INACTIVE, AD_LIB, NO_PLAN }
enum class FeedEditMode { KEEP, ADJUST, HOLD, STOP, RESET }
data class FeedPig(val id: String, val label: String, val base: BigDecimal?,
    val factor: BigDecimal = BigDecimal.ONE, val held: BigDecimal? = null,
    val stopped: Boolean = false, val adLib: Boolean = false, val active: Boolean = true,
    val until: String = "", val note: String = "") {
    val block: FeedBlock? get() = when {
        !active -> FeedBlock.INACTIVE
        adLib -> FeedBlock.AD_LIB
        base == null || base.signum() <= 0 -> FeedBlock.NO_PLAN
        else -> null
    }
    val amount: BigDecimal? get() = if (block != null) null else when {
        stopped -> BigDecimal.ZERO
        held != null -> held
        else -> base!! * factor
    }
    val percent: BigDecimal get() = (factor - BigDecimal.ONE) * 100.toBigDecimal()
    val stateKey: String get() = when { stopped -> "stop"; held != null -> "hold:${held.stripTrailingZeros()}"; else -> "factor:${factor.stripTrailingZeros()}" }
}

data class FeedEditDraft(val mode: FeedEditMode = FeedEditMode.KEEP, val percent: String = "",
    val until: String = "", val note: String = "", val originalUntil: String = "", val originalNote: String = "") {
    fun mixed(pigs: List<FeedPig>) = pigs.filter { it.block == null }.map(FeedPig::stateKey).distinct().size > 1
    fun displayMode(pigs: List<FeedPig>): FeedEditMode = if (mode != FeedEditMode.KEEP) mode else {
        val eligible = pigs.filter { it.block == null }
        when { eligible.isNotEmpty() && eligible.all { it.stopped } -> FeedEditMode.STOP
            eligible.isNotEmpty() && eligible.all { it.held != null && !it.stopped } -> FeedEditMode.HOLD
            else -> FeedEditMode.ADJUST }
    }
    fun chooseMode(mode: FeedEditMode) = copy(mode = mode, percent = if (mode == FeedEditMode.ADJUST &&
        percent.toBigDecimalOrNull()?.let { it >= (-50).toBigDecimal() && it <= 50.toBigDecimal() } != true) "0" else percent)
    fun setPercent(value: String) = copy(mode = FeedEditMode.ADJUST, percent = value)
    fun reset() = copy(mode = FeedEditMode.RESET, percent = "0", until = "")
    fun valid(pigs: List<FeedPig>, today: String = verificationToday()): Boolean =
        pigs.any { it.block == null } && note.length <= 500 &&
            (mode != FeedEditMode.KEEP || until != originalUntil || note != originalNote) &&
            (mode != FeedEditMode.ADJUST || percent.toBigDecimalOrNull()?.let {
                it >= (-50).toBigDecimal() && it <= 50.toBigDecimal() } == true) &&
            (until.isBlank() || validVerificationUntil(until, today))

    fun proposed(pig: FeedPig): BigDecimal? {
        if (pig.block != null) return null
        return when (mode) {
            FeedEditMode.KEEP, FeedEditMode.HOLD -> pig.amount
            FeedEditMode.STOP -> BigDecimal.ZERO
            FeedEditMode.RESET -> pig.base
            FeedEditMode.ADJUST -> percent.toBigDecimalOrNull()?.takeIf {
                it >= (-50).toBigDecimal() && it <= 50.toBigDecimal() }?.let { pig.base!! * (BigDecimal.ONE + it.movePointLeft(2)) }
        }
    }
    fun apply(pig: FeedPig): FeedPig {
        if (pig.block != null) return pig
        val next = when (mode) {
            FeedEditMode.KEEP -> pig
            FeedEditMode.HOLD -> pig.copy(held = pig.amount, stopped = false)
            FeedEditMode.STOP -> pig.copy(held = null, stopped = true)
            FeedEditMode.RESET -> pig.copy(factor = BigDecimal.ONE, held = null, stopped = false)
            FeedEditMode.ADJUST -> pig.copy(factor = BigDecimal.ONE + percent.toBigDecimal().movePointLeft(2), held = null, stopped = false)
        }
        return next.copy(until = until, note = note.trim())
    }
    companion object {
        fun open(pigs: List<FeedPig>): FeedEditDraft {
            val eligible = pigs.filter { it.block == null }
            val same = eligible.map(FeedPig::stateKey).distinct().size == 1
            val percent = if (same && eligible.all { it.held == null && !it.stopped })
                eligible.firstOrNull()?.percent?.stripTrailingZeros()?.toPlainString().orEmpty() else ""
            val one = pigs.singleOrNull()?.takeIf { it.block == null }
            return FeedEditDraft(percent = percent, until = one?.until.orEmpty(), note = one?.note.orEmpty(),
                originalUntil = one?.until.orEmpty(), originalNote = one?.note.orEmpty())
        }
    }
}

data class FeedVerificationChange(val pigId: String, val before: BigDecimal?, val after: BigDecimal?, val block: FeedBlock?)
internal fun feedDraftKey(ids: List<String>) = ids.sorted().joinToString("|", prefix = "feed:")
internal fun sampleFeedPig(pig: VerifyPig, index: Int, active: Boolean): FeedPig = when (index % 6) {
    0 -> FeedPig(pig.id, pig.label, "2.4".toBigDecimal(), factor = "1.1".toBigDecimal(), active = active)
    1 -> FeedPig(pig.id, pig.label, "2.6".toBigDecimal(), active = active)
    2 -> FeedPig(pig.id, pig.label, "2.5".toBigDecimal(), held = "2.8".toBigDecimal(), active = active)
    3 -> FeedPig(pig.id, pig.label, "2.3".toBigDecimal(), stopped = true, active = active)
    4 -> FeedPig(pig.id, pig.label, null, adLib = true, active = active)
    else -> FeedPig(pig.id, pig.label, null, active = active)
}
