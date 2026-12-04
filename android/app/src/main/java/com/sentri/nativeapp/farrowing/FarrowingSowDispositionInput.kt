package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.CommandInput

internal enum class FarrowingSowDispositionKind { REMOVE_FROM_BATCH, NOT_IN_PIG }
internal enum class FarrowingSowDispositionReason(val kind: FarrowingSowDispositionKind) {
    ASSIGNMENT(FarrowingSowDispositionKind.REMOVE_FROM_BATCH),
    TIMING(FarrowingSowDispositionKind.REMOVE_FROM_BATCH),
    OTHER_PRODUCTION(FarrowingSowDispositionKind.REMOVE_FROM_BATCH),
    PREGNANCY_CHECK(FarrowingSowDispositionKind.NOT_IN_PIG),
    RETURNED_TO_HEAT(FarrowingSowDispositionKind.NOT_IN_PIG),
    OTHER_OBSERVATION(FarrowingSowDispositionKind.NOT_IN_PIG),
}

/** Proposed disposition only. It must not change membership or pregnancy state before a server receipt. */
internal data class FarrowingSowDispositionInput(
    override val taskId: String,
    val batchId: String,
    val pigId: String,
    val baseline: String,
    val kind: FarrowingSowDispositionKind,
    val reason: FarrowingSowDispositionReason,
    val note: String?,
) : CommandInput {
    init {
        require(listOf(taskId, batchId, pigId, baseline).all(String::isNotBlank))
        require(reason.kind == kind)
        require(note == null || note.isNotBlank() && note == note.trim() && note.length <= 500)
    }
    override val operationName = OPERATION
    override val productionType = "farrowing"
    override val targetPigIds = setOf(pigId)
    override val groupKeys = setOf("farrowing-sow-disposition:$taskId:$pigId")

    companion object { const val OPERATION = "RecordFarrowingSowDisposition" }
}

internal data class PendingFarrowingSowDisposition(val queueId: String, val input: FarrowingSowDispositionInput)
