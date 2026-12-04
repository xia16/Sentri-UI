package com.sentri.nativeapp.production

import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.graphql.type.ProductionEstrusRecordItemStrawberryInput
import com.sentri.nativeapp.graphql.type.ProductionRecordEstrusBatchCommandStrawberryInput
import com.sentri.nativeapp.network.TimestampAdapter
import com.sentri.nativeapp.offline.CommandInput

enum class HeatRecordMode { RECORD_ONLY, JOIN_BATCH, RETURN_TO_DEFAULT }

/** Expected facts are local send guards, not new fields in the legacy backend input. */
data class RecordHeatInput(val pigId: String, val estrusAt: String, val mode: HeatRecordMode,
    val originBatchId: String?, val targetBatchId: String?, val expectedRole: String,
    val expectedStatus: String, val previousEstrusAt: String?, val locationCode: String?) : CommandInput {
    override val operationName get() = "RecordEstrusBatch"
    override val productionType get() = "heat-record"
    override val taskId: String? get() = null
    override val targetPigIds get() = setOf(pigId)
    init {
        require(pigId.isNotBlank() && expectedRole.isNotBlank() && expectedStatus.isNotBlank())
        require(listOfNotNull(originBatchId, targetBatchId).all(String::isNotBlank))
        require((mode == HeatRecordMode.RECORD_ONLY) == (targetBatchId == null))
        require(mode != HeatRecordMode.RETURN_TO_DEFAULT || originBatchId != null && targetBatchId != originBatchId)
        TimestampAdapter.validate(estrusAt); previousEstrusAt?.let(TimestampAdapter::validate)
    }
    fun graphql() = ProductionRecordEstrusBatchCommandStrawberryInput(records = Optional.Present(listOf(
        ProductionEstrusRecordItemStrawberryInput(pig_id = pigId, estrus_at = Optional.Present(estrusAt),
            next_batch_id = Optional.Present(targetBatchId.takeIf { mode == HeatRecordMode.JOIN_BATCH }),
            // Backend defaults to true; record-only must always explicitly send false.
            transfer_to_default_batch = Optional.Present(mode == HeatRecordMode.RETURN_TO_DEFAULT)))))
}
