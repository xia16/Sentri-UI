package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.CommandStatus

internal data class FarrowingQueuedWork(val pigIds: Set<String>, val operation: String, val status: CommandStatus)

internal data class FarrowingQueueReview(val abortions: Map<String, FarrowingAbortionOutcome>,
    val pending: List<FarrowingQueuedWork>, val draftSows: Set<String>? = null,
    val sowDeaths: Map<String, FarrowingSowDeathInput> = emptyMap(),
    val finishes: Map<String, PendingFarrowingFinish> = emptyMap(),
    val dispositions: Map<String, PendingFarrowingSowDisposition> = emptyMap(),
    val visits: Map<String, List<PendingFarrowingVisit>> = emptyMap(),
    val localLog: Map<String, List<FarrowingLocalLogEntry>> = emptyMap(),
    val confirmedRemovals: Set<String> = emptySet(),
    val pigletReductions: Map<String, Long> = emptyMap()) {
    val canAdvance get() = abortions.values.any { it.canAdvance } || pending.any {
        it.status in setOf(CommandStatus.QUEUED, CommandStatus.IN_FLIGHT) &&
            it.operation !in setOf(FarrowingSowDispositionInput.OPERATION, FarrowingVisitInput.OPERATION, FarrowingMortalityInput.OPERATION,
                FarrowingSowDeathInput.OPERATION, FarrowingFinishInput.OPERATION, FarrowingPigletDisposition.OPERATION, FarrowingPigletIdentityInput.OPERATION,
                FarrowingSowNoteInput.OPERATION)
    }
}
