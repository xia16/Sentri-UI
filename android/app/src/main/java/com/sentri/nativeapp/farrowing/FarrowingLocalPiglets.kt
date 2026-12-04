package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.inspection.farrowingObservation
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.offline.QueuedCommand
import com.sentri.nativeapp.production.hasUnopenedLitter

/** A follow-up must refer to the exact litter that was finished, including a foster recipient. */
internal fun CommandInput.followsFarrowingFinish(finish: FarrowingFinishInput): Boolean {
    if (taskId != finish.taskId) return false
    val stockBaseline = farrowingStockBaseline(finish.baseline)
    return when (this) {
        is FarrowingVisitInput -> afterFinish && pigId == finish.pigId && baseline == finish.baseline
        is FarrowingSowDeathInput -> pigId == finish.pigId && baseline == finish.baseline
        is FarrowingPigletDisposition ->
            sourcePigId == finish.pigId && baseline == stockBaseline ||
                (destination as? FarrowingPigletDestination.Sow)?.let {
                    it.pigId == finish.pigId && it.baseline == stockBaseline
                } == true
        else -> pigletReservation()?.let { it.pigId == finish.pigId && it.baseline == stockBaseline } == true
    }
}

internal fun List<QueuedCommand>.pendingFarrowingFinish(task: String, pig: String): FarrowingFinishInput? =
    filter { it.record.status !in setOf(CommandStatus.CANCELLED, CommandStatus.SYNCED) }
        .mapNotNull { it.input as? FarrowingFinishInput }.singleOrNull { it.taskId == task && it.pigId == pig }

/** Freeze the stock at Finish so later reservations all refer to the same inventory. */
internal fun farrowingPigletStock(row: FarrowingRoomRow, task: String,
    commands: List<QueuedCommand>): FarrowingPigletStock? {
    val finish = commands.pendingFarrowingFinish(task, row.pig.id)
    if (finish == null) {
        val visits = commands.mapNotNull { command ->
            val visit = command.input as? FarrowingVisitInput ?: return@mapNotNull null
            if (visit.taskId != task || visit.pigId != row.pig.id || command.record.status != CommandStatus.QUEUED || visit.afterFinish) return@mapNotNull null
            PendingFarrowingVisit(command.record.operationId, command.record.id, command.record.createdAtMillis, command.record.status, visit)
        }
        return visits.takeIf { it.isNotEmpty() }?.let { localFarrowingLitter(row, it) }?.let { FarrowingPigletStock(emptyList(), it.alive) }
            ?: FarrowingPigletStock.from(row)
    }
    require(row.pig.hasUnopenedLitter() && finish.baseline == farrowingObservation(row.pig).toString())
    return FarrowingPigletStock(emptyList(), finish.alive)
}

internal fun List<QueuedCommand>.farrowingRecordedDeaths(task: String, pig: String): Long =
    filter { it.record.status !in setOf(CommandStatus.CANCELLED, CommandStatus.SYNCED) }
        .mapNotNull { it.input as? FarrowingVisitInput }
        .filter { it.taskId == task && it.pigId == pig && it.afterFinish }
        .sumOf { it.counts.deaths.total.toLong() }
