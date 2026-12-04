package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.home.homeMillis
import com.sentri.nativeapp.home.homeDay
import com.sentri.nativeapp.inspection.RecordDay
import com.sentri.nativeapp.inspection.RecordAbortionInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.PigLifecycle
import com.sentri.nativeapp.network.TimestampInstant

/** Missing ledger/parity fields remain unknown rather than becoming zero, Alive, or an invented worker. */
enum class FarrowingRoomStatus { AWAITING, ACTIVE, DONE, LEFT, UNKNOWN }

data class FarrowingAbortionOutcome(val input: RecordAbortionInput, val status: CommandStatus, val canAdvance: Boolean) {
    val confirmed get() = status == CommandStatus.SYNCED
}

/** Saved local visits can start the displayed session; they never confirm a Finish or server receipt. */
data class FarrowingLocalRecording(val totals: FarrowingLitterTotals, val visits: Int)

internal fun FarrowingRoomRow.canFinishFarrowing(): Boolean =
    !pig.disabled && pig.result?.disabled != true && !abortionBlocksRecording && !confirmedAbortion && !removedFromBatch && !finishedLitter &&
        (status in setOf(FarrowingRoomStatus.AWAITING, FarrowingRoomStatus.ACTIVE) || sowDied && pig.result?.ledgerRead != null)

data class FarrowingRoomRow(val pig: FarrowingPig, val status: FarrowingRoomStatus,
    val dueInDays: Int?, val recordedBornAlive: Int?, val recordedBornDead: Int?, val abortion: FarrowingAbortionOutcome? = null,
    val localRecording: FarrowingLocalRecording? = null, val remainingPiglets: Long? = null,
    val removedFromBatch: Boolean = false, val localSowDied: Boolean = false) {
    private val serverOutcome get() = pig.result?.ledgerRead?.records?.lastOrNull { it.kind == "EXIT" && !it.reversed }
        ?.result?.encoded?.let { org.json.JSONObject(it).optString("outcome") }
    val confirmedAbortion get() = serverOutcome == "ABORTED" || status == FarrowingRoomStatus.LEFT && abortion?.confirmed == true
    val abortionBlocksRecording get() = abortion != null && !confirmedAbortion && !sowDied
    val sowDied get() = pig.lifecycle == PigLifecycle.DEAD
    internal val knownLivePiglets get() = remainingPiglets ?: localRecording?.totals?.alive?.toLong() ?: pig.result?.ledger?.alive?.toLong()
    internal val livePiglets get() = knownLivePiglets ?: FarrowingPigletStock.from(this)?.total
    val roomListed get() = when {
        removedFromBatch || serverOutcome == "LEFT_BATCH" || sowDied && canFinishFarrowing() -> true
        sowDied || localSowDied || confirmedAbortion -> {
            val stock = pig.result?.ledgerRead?.stock
            val pen = pig.location.locationCode
            livePiglets?.let { it > 0 } == true && (stock.isNullOrEmpty() || pen == null ||
                stock.any { it.locationCode == null || it.locationCode == pen })
        }
        else -> status != FarrowingRoomStatus.LEFT
    }
    val roomStatus get() = if (removedFromBatch || confirmedAbortion || localSowDied) FarrowingRoomStatus.DONE else status
    val finishedLitter get(): Boolean {
        if (status != FarrowingRoomStatus.DONE || pig.result?.status != FarrowingStatus.COMPLETED) return false
        if (!sowDied || pig.result.ledgerRead?.bornAtFinish != null) return true
        val ended = pig.exitAt ?: return false
        val submitted = pig.result.lastAt ?: return false
        return TimestampInstant.seconds(submitted) < TimestampInstant.seconds(ended)
    }
    val overdue get() = status == FarrowingRoomStatus.AWAITING && dueInDays != null && dueInDays < 0
}

data class FarrowingTaskProjection(val rows: List<FarrowingRoomRow>) {
    val awaiting get() = rows.count { it.status == FarrowingRoomStatus.AWAITING }
    val active get() = rows.count { it.status == FarrowingRoomStatus.ACTIVE }
    internal val needsFinish get() = active + rows.count { it.sowDied && it.canFinishFarrowing() }
    val done get() = rows.count { it.status == FarrowingRoomStatus.DONE }
    val sowDeaths get() = rows.count { it.sowDied }
    val left get() = rows.count { it.status == FarrowingRoomStatus.LEFT }
    val aborted get() = rows.count { it.confirmedAbortion }
    val abortionBlocking get() = rows.count { it.abortionBlocksRecording }
    val unknown get() = rows.count { it.status == FarrowingRoomStatus.UNKNOWN }
    val currentTotal get() = rows.size - left
    internal fun withLocalVisits(taskId: String, visits: Map<String, List<PendingFarrowingVisit>>): FarrowingTaskProjection =
        if (visits.isEmpty()) this else copy(rows = rows.map { row ->
            if (row.status !in setOf(FarrowingRoomStatus.AWAITING, FarrowingRoomStatus.ACTIVE) ||
                row.abortionBlocksRecording || row.sowDied) return@map row
            val saved = visits[row.pig.id].orEmpty().filter {
                it.input.taskId == taskId && it.input.pigId == row.pig.id && it.status == CommandStatus.QUEUED
            }
            if (saved.isEmpty()) return@map row
            val totals = localFarrowingLitter(row, saved) ?: return@map row
            // First saved event starts farrowing, including an all-stillborn visit. Unsaved edits are absent here.
            row.copy(status = FarrowingRoomStatus.ACTIVE, localRecording = FarrowingLocalRecording(totals, saved.size))
        })
    internal fun withAbortionOutcomes(outcomes: Map<String, FarrowingAbortionOutcome>): FarrowingTaskProjection =
        if (outcomes.isEmpty()) this else copy(rows = rows.map { row ->
            val outcome = outcomes[row.pig.id] ?: return@map row
            val occurred = homeMillis(outcome.input.abortionAt)
            val mated = homeMillis(row.pig.result?.matingAt)
            val hasNewCycle = occurred != null && mated != null && mated > occurred
            if (row.sowDied || hasNewCycle) row else row.copy(abortion = outcome)
        })

    fun unit(id: String) = copy(rows = rows.filter { it.pig.location.unitId == id })
    companion object {
        fun from(task: FarrowingTask, now: Long, timezone: String?): FarrowingTaskProjection {
            require(task.pigs.map { it.id }.distinct().size == task.pigs.size)
            val today = RecordDay.parse(homeDay(now, timezone)).value
            return FarrowingTaskProjection(task.pigs.map { pig ->
                val result = pig.result
                val state = when {
                    pig.lifecycle == PigLifecycle.DEAD -> FarrowingRoomStatus.DONE
                    pig.disabled || result?.disabled == true || pig.lifecycle in setOf(PigLifecycle.SOLD, PigLifecycle.REMOVED, PigLifecycle.MISSING) -> FarrowingRoomStatus.LEFT
                    result == null -> FarrowingRoomStatus.UNKNOWN
                    result.status == FarrowingStatus.NOT_FARROWING -> FarrowingRoomStatus.AWAITING
                    result.status == FarrowingStatus.FARROWING -> FarrowingRoomStatus.ACTIVE
                    else -> FarrowingRoomStatus.DONE
                }
                val due = homeMillis(result?.matingAt)?.let { mating ->
                    (RecordDay.parse(homeDay(mating, timezone)).value + 114 - today).toInt()
                }
                val counts = result?.counts
                val exited = result?.ledgerRead?.records?.lastOrNull { it.kind == "EXIT" && !it.reversed }
                    ?.result?.encoded?.let { org.json.JSONObject(it).optString("outcome") }
                FarrowingRoomRow(pig, if (exited in setOf("ABORTED", "NOT_IN_PIG", "LEFT_BATCH") && pig.lifecycle != PigLifecycle.DEAD)
                    FarrowingRoomStatus.LEFT else state, due,
                    result?.ledger?.bornAlive ?: counts?.filter { it.type in setOf(FarrowingPigletType.HEALTHY, FarrowingPigletType.WEAK, FarrowingPigletType.MALFORMED) }?.sumOf { it.count.toLong() }?.takeIf { it <= Int.MAX_VALUE }?.toInt(),
                    result?.ledger?.bornDead ?: counts?.takeIf { values -> values.none { it.type == FarrowingPigletType.OTHER && it.count > 0 } }?.filter { it.type in setOf(FarrowingPigletType.STILLBORN, FarrowingPigletType.MUMMY) }?.sumOf { it.count.toLong() }?.takeIf { it <= Int.MAX_VALUE }?.toInt(),
                    removedFromBatch = exited == "LEFT_BATCH")
            })
        }
    }
}
