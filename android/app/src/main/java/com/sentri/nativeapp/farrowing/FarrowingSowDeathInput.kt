package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.CommandInput

internal enum class FarrowingSowDeathCause { FARROWING, PROLAPSE, FOUND_DEAD, OTHER }

/** Death of the sow only; the server keeps the logical litter in the task. */
internal data class FarrowingSowDeathInput(
    override val taskId: String,
    val pigId: String,
    val baseline: String,
    val cause: FarrowingSowDeathCause,
    val details: String?,
    val photos: MortalityPhotoSet? = null,
) : CommandInput {
    init {
        require(taskId.isNotBlank() && pigId.isNotBlank() && baseline.isNotBlank())
        require(details == null || cause == FarrowingSowDeathCause.OTHER && details.isNotBlank() && details.length <= 500)
    }
    override val operationName = OPERATION
    override val productionType = "farrowing"
    override val targetPigIds = setOf(pigId)
    override val groupKeys = setOf("farrowing-sow-death:$taskId:$pigId")

    companion object { const val OPERATION = "RecordFarrowingSowDeath" }
}
