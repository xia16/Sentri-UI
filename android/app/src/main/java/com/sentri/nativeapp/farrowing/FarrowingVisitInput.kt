package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.hasUnopenedLitter
import com.sentri.nativeapp.inspection.farrowingObservation

/** Incremental visit counts. A known ledger version is required for transmission. */
internal data class FarrowingVisitInput(
    override val taskId: String,
    val pigId: String,
    val baseline: String?,
    val counts: FarrowingVisitDraft,
    val photos: MortalityPhotoSet? = null,
    val replacesVisit: String? = null,
    val afterFinish: Boolean = false,
    val expectedVersion: Int? = null,
) : CommandInput {
    init {
        require(taskId.isNotBlank() && pigId.isNotBlank() && !counts.empty && baseline?.isBlank() != true)
        require(photos == null || counts.deaths.total > 0)
        require(replacesVisit?.isBlank() != true)
        require(expectedVersion == null || expectedVersion >= 0)
        require(!afterFinish || baseline != null && counts.bornAlive == 0)
    }
    override val operationName = OPERATION
    override val productionType = "farrowing"
    override val targetPigIds = setOf(pigId)
    override val groupKeys = setOf(if (expectedVersion == null) "farrowing-visit:$taskId:$pigId" else "farrowing-ledger:$taskId:$pigId")

    companion object { const val OPERATION = "RecordFarrowingVisit" }
}

internal data class PendingFarrowingVisit(val id: String, val queueId: String, val at: Long, val status: CommandStatus, val input: FarrowingVisitInput, val withdrawnAt: Long? = null)

/** Use absolute totals only when the legacy snapshot proves the local ledger began at zero. */
internal fun localFarrowingLitter(row: FarrowingRoomRow, pending: List<PendingFarrowingVisit>): FarrowingLitterTotals? {
    val result = row.pig.result
    if (result?.ledgerRead != null && result.ledger != null) return runCatching {
        val server = result.ledger
        val deaths = org.json.JSONObject(result.ledgerRead.deaths.encoded)
        val base = FarrowingLitterTotals(bornAlive = server.bornAlive, deaths = FarrowingDeaths(
            stillborn = server.stillborn, mummified = server.mummified, crushed = deaths.optInt("crushed"),
            scours = deaths.optInt("scours"), starved = deaths.optInt("starve_out"), putDown = deaths.optInt("put_down"),
            other = deaths.optInt("other")), currentAlive = server.alive,
            lockedBorn = result.ledgerRead.bornAtFinish)
        // Only overlay operations issued against this exact server revision.
        val local = pending.filter { (it.input.expectedVersion ?: -1) >= result.ledgerRead.version }
        local.fold(base) { total, visit -> total.preview(visit.input.counts) }
    }.getOrNull()
    if (!row.pig.hasUnopenedLitter()) return null
    val baseline = farrowingObservation(row.pig).toString()
    if (pending.any { it.input.baseline != baseline }) return null
    return runCatching {
        val postFinishBornDead = pending.filter { it.input.afterFinish }.sumOf { it.input.counts.deaths.bornDead.toLong() }
        val born = pending.sumOf { it.input.counts.bornAlive.toLong() } - postFinishBornDead
        require(born in 0..Int.MAX_VALUE.toLong())
        FarrowingLitterTotals(bornAlive = born.toInt(),
            deaths = pending.fold(FarrowingDeaths()) { deaths, visit -> deaths + visit.input.counts.deaths })
    }.getOrNull()
}
