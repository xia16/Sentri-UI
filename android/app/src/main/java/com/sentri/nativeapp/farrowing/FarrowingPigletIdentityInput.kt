package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.production.PigletSex
import java.math.BigDecimal

/** A single identity change, retained until the litter ledger can accept it atomically. */
internal data class FarrowingPigletIdentityInput(
    override val taskId: String,
    val pigId: String,
    val baseline: String,
    val unidentifiedOnRecord: Int,
    val sequence: Int?,
    val earTag: String?,
    val earNotch: String?,
    val sex: PigletSex?,
    val birthWeight: BigDecimal?,
) : CommandInput {
    init {
        require(taskId.isNotBlank() && pigId.isNotBlank() && baseline.isNotBlank())
        require(unidentifiedOnRecord >= 0 && (sequence != null || unidentifiedOnRecord > 0))
        require(earTag == null || earTag.isNotBlank() && earTag == earTag.trim())
        require(earNotch == null || earNotch.isNotBlank() && earNotch == earNotch.trim())
        require(earTag != null || earNotch != null || sex != null || birthWeight != null)
        birthWeight?.let { require(it.signum() >= 0) }
    }
    override val operationName = OPERATION
    override val productionType = "farrowing"
    override val targetPigIds = setOf(pigId)
    override val groupKeys = setOf("farrowing-identity:$taskId:$pigId")

    companion object { const val OPERATION = "RecordFarrowingPigletIdentity" }
}

internal data class PendingFarrowingIdentity(val queueId: String, val input: FarrowingPigletIdentityInput)
