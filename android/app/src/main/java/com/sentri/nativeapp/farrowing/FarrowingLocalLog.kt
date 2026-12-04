package com.sentri.nativeapp.farrowing

import androidx.compose.runtime.Composable
import androidx.compose.ui.res.stringResource
import com.sentri.nativeapp.R
import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.offline.QueuedCommand
import com.sentri.nativeapp.inspection.RecordAbortionInput
import com.sentri.nativeapp.inspection.AbortionRecordReceipt
import com.sentri.nativeapp.inspection.abortionCauseLabel
import com.sentri.nativeapp.inspection.PigMeasurementCommandInput
import com.sentri.nativeapp.inspection.RecordPigWeightsInput
import com.sentri.nativeapp.inspection.RecordPigBackfatInput
import com.sentri.nativeapp.inspection.RecordPigTemperatureInput

internal fun CommandInput.belongsToFarrowingLog(task: String, batch: String?): Boolean = when (this) {
    is RecordAbortionInput -> task in streamIds && originBatchId != null &&
        if (batch != null) originBatchId == batch else sourceFarrowingTaskId == task
    else -> taskId == task
}

/** Saved actions only. Open form drafts do not become log entries. */
internal data class FarrowingLocalLogEntry(val id: String, val at: Long, val status: CommandStatus,
    val input: CommandInput, val withdrawnAt: Long? = null)

internal fun farrowingAbortionLogStatus(status: CommandStatus, input: RecordAbortionInput, operationId: String,
    receipt: AbortionRecordReceipt?): CommandStatus = when {
    status != CommandStatus.SYNCED -> status
    receipt?.confirmed == true && receipt.validates(input, operationId) -> CommandStatus.SYNCED
    else -> CommandStatus.UNCERTAIN
}

internal fun farrowingLocalLog(commands: List<QueuedCommand>, taskId: String,
    withdrawnAt: Map<String, Long> = emptyMap(), batchId: String? = null): Map<String, List<FarrowingLocalLogEntry>> =
    commands.filter { it.input.belongsToFarrowingLog(taskId, batchId) && when (it.input) {
        is FarrowingFinishInput, is FarrowingSowDeathInput, is FarrowingPigletDisposition,
        is FarrowingMortalityInput, is FarrowingPigletIdentityInput, is FarrowingSowDispositionInput,
        is RecordAbortionInput, is PigMeasurementCommandInput, is FarrowingSowNoteInput -> true
        else -> false
    } }.distinctBy { it.record.id }.flatMap { command ->
        val abortion = command.input as? RecordAbortionInput
        val status = if (abortion != null && command.record.status == CommandStatus.SYNCED) {
            val receipt = command.receipt?.let { runCatching { AbortionRecordReceipt.decode(it) }.getOrNull() }
            farrowingAbortionLogStatus(command.record.status, abortion, command.record.operationId, receipt)
        } else command.record.status
        val entry = FarrowingLocalLogEntry(command.record.operationId, command.record.createdAtMillis,
            status, command.input, withdrawnAt[command.record.id])
        // A foster belongs in both sows' logs, with one stable operation identity.
        command.input.targetPigIds.map { it to entry }
    }.groupBy({ it.first }, { it.second }).mapValues { (_, entries) -> entries.sortedByDescending { it.at } }

internal fun PendingFarrowingVisit.beforeOtherActions(entries: List<FarrowingLocalLogEntry>): Boolean =
    entries.none { it.status != CommandStatus.CANCELLED && it.at >= at }

@Composable internal fun farrowingLocalLogText(entry: FarrowingLocalLogEntry, pigId: String,
    sowNames: Map<String, String>): Pair<String, String?> {
    fun name(id: String) = sowNames[id]
    return when (val input = entry.input) {
        is FarrowingSowNoteInput -> stringResource(R.string.fr_note_updated) to input.text
        is FarrowingFinishInput -> {
            val detail = input.details
            stringResource(R.string.fr_finish) to listOfNotNull(
                "${stringResource(R.string.fr_born)} ${input.born}",
                "${stringResource(R.string.fr_weak)} ${detail.weak}",
                "${stringResource(R.string.fr_deformed)} ${detail.deformed}",
                "${stringResource(R.string.fr_assisted)} ${stringResource(if (detail.assisted) R.string.fr_yes else R.string.fr_no)}",
                detail.litterWeightKg?.let { "${stringResource(R.string.fr_litter_weight)} ${it.toPlainString()} kg" },
            ).joinToString(" · ")
        }
        is FarrowingSowDeathInput -> stringResource(R.string.fr_sow_death_record) to
            listOfNotNull(stringResource(input.cause.label()), input.details).joinToString(" · ")
        is FarrowingPigletDisposition -> when (val destination = input.destination) {
            is FarrowingPigletDestination.Sow -> {
                val receiving = pigId == destination.pigId
                val other = name(if (receiving) input.sourcePigId else destination.pigId)
                    ?: stringResource(R.string.fr_sow)
                stringResource(if (receiving) R.string.fr_log_foster_received else R.string.fr_log_foster_sent, input.total) to
                    stringResource(if (receiving) R.string.fr_foster_from else R.string.fr_foster_to, other)
            }
            is FarrowingPigletDestination.Pen -> stringResource(R.string.fr_log_piglets_moved, input.total) to
                stringResource(R.string.fr_foster_to, farrowingPenLabel(destination.code))
        }
        is FarrowingMortalityInput -> stringResource(R.string.fr_mortality_title) to
            stringResource(R.string.fr_mortality_record, input.total, stringResource(input.cause.label()))
        is FarrowingPigletIdentityInput -> stringResource(if (input.sequence == null) R.string.fr_identity_add else R.string.fr_identity_title) to
            listOfNotNull(input.earTag, input.earNotch,
                input.sex?.let { stringResource(if (it == com.sentri.nativeapp.production.PigletSex.FEMALE) R.string.ph_female else R.string.ph_male) },
                input.birthWeight?.let { "${it.toPlainString()} kg" }).joinToString(" · ").takeIf { it.isNotBlank() }
        is FarrowingSowDispositionInput -> stringResource(input.kind.title()) to
            listOfNotNull(stringResource(input.reason.label()), input.note).joinToString(" · ")
        is RecordAbortionInput -> stringResource(R.string.fr_sow_abortion) to
            listOfNotNull(stringResource(abortionCauseLabel(input.cause)), input.note.takeIf(String::isNotBlank)).joinToString(" · ")
        is RecordPigWeightsInput -> stringResource(R.string.inspection_verify_weight) to
            listOfNotNull(input.records?.firstOrNull { it.pigId == pigId }?.weight?.let { "${it.toPlainString()} kg" },
                input.remark).joinToString(" · ")
        is RecordPigBackfatInput -> stringResource(R.string.inspection_verify_backfat) to
            listOfNotNull(input.millimetres?.let { "${it.toPlainString()} mm" }, input.remark).joinToString(" · ")
        is RecordPigTemperatureInput -> stringResource(R.string.inspection_verify_temperature) to
            listOfNotNull("${input.temperature.toPlainString()} ${if (input.unit == com.sentri.nativeapp.inspection.TemperatureUnit.Celsius) "°C" else "°F"}",
                input.remark).joinToString(" · ")
        else -> error("Unsupported farrowing log input")
    }
}

@Composable internal fun farrowingLogStatus(status: CommandStatus?, withdrawnAt: String?): String? = when (status) {
    CommandStatus.CANCELLED -> withdrawnAt?.let { stringResource(R.string.fr_withdrawn_at, it) }
        ?: stringResource(R.string.fr_withdrawn)
    else -> null
}
