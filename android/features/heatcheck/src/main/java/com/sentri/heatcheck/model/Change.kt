package com.sentri.heatcheck.model

/** One thing to record. An undo is another change, so the last one wins. */
sealed interface Change {
    /** Null = the answer was taken back. */
    data class Answered(val sow: String, val answer: Answer?) : Change
    /** Null = she was not where she is listed, and nobody has found her yet. */
    data class Moved(val sow: String, val to: Spot?) : Change
    /** How many of a pen's loose pigs showed each answer. Null = the count was taken back. */
    data class Counted(val pen: Spot, val counts: Map<Answer, Int>?) : Change
    /** The check is over, for every room. Always the last one. */
    data object Finished : Change
}

/** What has to be recorded to get from one state to the next. */
fun changes(before: HeatCheck, after: HeatCheck): List<Change> {
    fun <K, V> changed(a: Map<K, V>, b: Map<K, V>) =
        if (a === b) emptyList() else (a.keys + b.keys).filter { a[it] != b[it] }
    return changed(before.answers, after.answers).map { Change.Answered(it, after.answers[it]) } +
        changed(before.where, after.where).map { Change.Moved(it, after.where[it]) } +
        changed(before.counted, after.counted).map { Change.Counted(it, after.counted[it]) }
}

/** The same check after changes made elsewhere, say on another worker's phone. */
fun HeatCheck.with(changes: List<Change>): HeatCheck = changes.fold(this) { check, change ->
    when (change) {
        is Change.Answered -> check.copy(answers = check.answers.put(mapOf(change.sow to change.answer)))
        is Change.Moved -> check.copy(where = check.where.put(mapOf(change.sow to change.to)))
        is Change.Counted -> check.copy(counted = check.counted.put(mapOf(change.pen to change.counts)))
        Change.Finished -> check
    }
}

/** Null takes the entry away. */
internal fun <K, V> Map<K, V>.put(changed: Map<K, V?>): Map<K, V> =
    changed.entries.fold(this) { m, (k, v) -> if (v == null) m - k else m + (k to v) }
