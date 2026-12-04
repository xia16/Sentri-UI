package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.CommandInput

/** Completion intent. Born stays unlocked until the new ledger returns an authoritative receipt. */
internal data class FarrowingFinishInput(
    override val taskId: String,
    val pigId: String,
    val baseline: String,
    val born: Int,
    val alive: Int,
    val details: FarrowingFinishDetails,
    val expectedVersion: Int? = null,
) : CommandInput {
    init {
        require(taskId.isNotBlank() && pigId.isNotBlank() && baseline.isNotBlank())
        require((expectedVersion == null && born > 0 && alive in 0..born) ||
            (expectedVersion != null && expectedVersion >= 0 && born >= 0 && alive >= 0))
        details.healthy(alive)
    }
    override val operationName = OPERATION
    override val productionType = "farrowing"
    override val targetPigIds = setOf(pigId)
    override val groupKeys = setOf(if (expectedVersion == null) "farrowing-finish:$taskId:$pigId" else "farrowing-ledger:$taskId:$pigId")

    companion object { const val OPERATION = "FinishFarrowingLedger" }
}

internal data class PendingFarrowingFinish(val queueId: String, val input: FarrowingFinishInput, val at: Long? = null)
