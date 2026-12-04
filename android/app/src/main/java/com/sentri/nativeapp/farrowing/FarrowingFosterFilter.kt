package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.Saver
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.homeDayDistance
import com.sentri.nativeapp.home.homeMillis
import com.sentri.nativeapp.pigs.FarmUnit

internal data class FarrowingFosterCandidate(val row: FarrowingRoomRow, val days: Int?, val alive: Int?)

internal fun farrowingFosterCandidates(source: FarrowingRoomRow, rows: List<FarrowingRoomRow>, receiving: Boolean,
    now: Long, timezone: String?): List<FarrowingFosterCandidate> = rows.mapNotNull { row ->
    if (row.pig.id == source.pig.id || row.sowDied || row.localSowDied || row.abortionBlocksRecording || row.confirmedAbortion ||
        row.status !in setOf(FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.DONE)) return@mapNotNull null
    val hasLitter = row.finishedLitter || (row.recordedBornAlive ?: 0) > 0 || (row.recordedBornDead ?: 0) > 0 ||
        (row.localRecording?.totals?.born ?: 0) > 0
    if (!hasLitter || receiving && row.livePiglets?.let { it > 0 } != true) return@mapNotNull null
    val days = homeMillis(row.pig.result?.firstAt)?.let { homeDayDistance(it, now, timezone) }?.takeIf { it >= 0 }
    FarrowingFosterCandidate(row, days, row.knownLivePiglets?.takeIf { it <= Int.MAX_VALUE }?.toInt())
}

internal data class FarrowingFosterFilter(val unitId: String?, val dayMin: Int = 0, val dayMax: Int = 7,
    val aliveMin: Int = 0, val aliveMax: Int = 16) {
    val anyDay get() = dayMin == 0 && dayMax == 7
    val anyAlive get() = aliveMin == 0 && aliveMax == 16
    val count get() = (if (unitId == null) 0 else 1) + (if (anyDay) 0 else 1) + if (anyAlive) 0 else 1
    fun matches(candidate: FarrowingFosterCandidate): Boolean =
        (unitId == null || candidate.row.pig.location.unitId == unitId) &&
            (anyDay || candidate.days?.coerceAtMost(7)?.let { it in dayMin..dayMax } == true) &&
            (anyAlive || candidate.alive?.coerceAtMost(16)?.let { it in aliveMin..aliveMax } == true)

    fun matchesSearch(candidate: FarrowingFosterCandidate, query: String): Boolean {
        val term = query.trim()
        if (term.isEmpty()) return matches(candidate)
        val pig = candidate.row.pig
        // Ear tags reach other units; a pen search stays inside the chosen filters.
        return listOfNotNull(pig.earTag, pig.earNotch).any { it.contains(term, true) } ||
            matches(candidate) && pig.location.penLocation?.contains(term, true) == true
    }
}

internal val FarrowingFosterFilterSaver = Saver<FarrowingFosterFilter, List<String>>(
    save = { listOf(it.unitId.orEmpty(), it.dayMin.toString(), it.dayMax.toString(), it.aliveMin.toString(), it.aliveMax.toString()) },
    restore = { FarrowingFosterFilter(it[0].ifEmpty { null }, it[1].toInt(), it[2].toInt(), it[3].toInt(), it[4].toInt()) },
)

@Composable internal fun FarrowingFosterFilterSheet(applied: FarrowingFosterFilter, homeUnit: String?,
    candidates: List<FarrowingFosterCandidate>, units: List<FarmUnit>, onBack: () -> Unit,
    onApply: (FarrowingFosterFilter) -> Unit) {
    val c = SentriTheme.colors
    val zh = LocalConfiguration.current.locales[0].language == "zh"
    val defaults = FarrowingFosterFilter(homeUnit)
    var draft by remember { mutableStateOf(applied) }
    val scoped = candidates.filter { draft.unitId == null || it.row.pig.location.unitId == draft.unitId }
    val dayBins = scoped.mapNotNull { it.days?.coerceAtMost(7) }.groupingBy { it }.eachCount()
    val aliveBins = scoped.mapNotNull { it.alive?.coerceAtMost(16) }.groupingBy { it }.eachCount()
    SentriSheet(stringResource(R.string.fr_filter), stringResource(R.string.fr_back), stringResource(R.string.home_close),
        onBack, centeredTitle = true, headerAction = if (draft != defaults) ({
            TextButton({ draft = defaults }) { Text(stringResource(R.string.inspection_filter_reset), color = c.ink) }
        }) else null, footerContent = { dismiss ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.fr_back), dismiss, Modifier.weight(1f), primary = false, leadingIcon = "back")
                SentriButton(stringResource(R.string.fr_show, candidates.count(draft::matches)), { onApply(draft) }, Modifier.weight(2f))
            }
        }) {
        SentriSectionHeading(stringResource(R.string.fr_unit_column), icon = "grid")
        Box(Modifier.padding(top = 10.dp, bottom = 8.dp)) {
            val counts = candidates.groupingBy { it.row.pig.location.unitId }.eachCount()
            val options = listOf(SentriFilterChip("", stringResource(R.string.fr_all))) +
                units.filter { it.id in counts }.map { SentriFilterChip(it.id, if (zh) it.nameCn else it.nameEn, counts[it.id]) }
            SentriFilterChips(options, draft.unitId.orEmpty(), { draft = draft.copy(unitId = it.ifEmpty { null }) },
                Modifier.testTag("farrowing-foster-units"))
        }
        if (dayBins.size > 1 || !draft.anyDay) {
            @Composable fun day(n: Int) = when (n) {
                0 -> stringResource(R.string.fr_foster_today)
                7 -> stringResource(R.string.fr_due_earlier_edge)
                else -> stringResource(R.string.fr_due_ago, n)
            }
            val summary = if (draft.dayMin == draft.dayMax) day(draft.dayMin) else
                stringResource(R.string.fr_foster_days_range, draft.dayMin, if (draft.dayMax == 7) "7+" else draft.dayMax.toString())
            FarrowingFilterRange(stringResource(R.string.fr_foster_farrowed), summary, 0..7, draft.dayMin..draft.dayMax, dayBins,
                Modifier.testTag("farrowing-foster-days"), listOf(day(0), day(3), day(7)), icon = "calendar") { low, high ->
                draft = draft.copy(dayMin = low, dayMax = high)
            }
        }
        if (aliveBins.size > 1 || !draft.anyAlive) {
            val upper = if (draft.aliveMax == 16) "16+" else draft.aliveMax.toString()
            FarrowingFilterRange(stringResource(R.string.fr_alive_now), "${draft.aliveMin}–$upper", 0..16,
                draft.aliveMin..draft.aliveMax, aliveBins, Modifier.testTag("farrowing-foster-alive"), listOf("0", "8", "16+"), icon = "pig") { low, high ->
                draft = draft.copy(aliveMin = low, aliveMax = high)
            }
        }
    }
}
