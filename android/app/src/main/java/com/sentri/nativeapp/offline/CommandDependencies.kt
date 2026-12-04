package com.sentri.nativeapp.offline

import com.sentri.nativeapp.farrowing.FarrowingSowDispositionInput
import com.sentri.nativeapp.farrowing.FarrowingSowNoteInput
import com.sentri.nativeapp.farrowing.currentFarrowingNote
import com.sentri.nativeapp.farrowing.FarrowingMortalityInput
import com.sentri.nativeapp.farrowing.FarrowingVisitInput
import com.sentri.nativeapp.farrowing.FarrowingFinishInput
import com.sentri.nativeapp.farrowing.FarrowingLitterTotals
import com.sentri.nativeapp.farrowing.FarrowingSowDeathInput
import com.sentri.nativeapp.inspection.RecordAbortionInput
import com.sentri.nativeapp.inspection.RecordFarrowingInput
import com.sentri.nativeapp.pigs.ReportPigDeathInput
import com.sentri.nativeapp.farrowing.FarrowingPigletIdentityInput
import com.sentri.nativeapp.farrowing.FarrowingPigletDisposition
import com.sentri.nativeapp.farrowing.pigletReservation
import com.sentri.nativeapp.farrowing.followsFarrowingFinish
import com.sentri.nativeapp.farrowing.farrowingRecordedDeaths
import com.sentri.nativeapp.farrowing.pendingFarrowingFinish
import com.sentri.nativeapp.production.CheckEstrusInput
import com.sentri.nativeapp.production.SubmitEstrusInput
import com.sentri.nativeapp.production.UnitRoundInput
import com.sentri.nativeapp.production.ProductionTaskCompletionInput
import com.sentri.nativeapp.therapy.TherapyCommandInput
import com.sentri.nativeapp.vaccination.VaccinationCommandInput
import com.sentri.nativeapp.vaccination.FinishVaccinationTaskInput
import com.sentri.nativeapp.sampling.SubmitSampledInput
import com.sentri.nativeapp.inspection.DeviceInspectionReference
import com.sentri.nativeapp.inspection.ResolveDeviceInspectionInput
import com.sentri.nativeapp.inspection.SubmitUnitInspectionInput
import com.sentri.nativeapp.inspection.SubmitUnitRemarkInput
import com.sentri.nativeapp.inspection.PigHealthCommandInput
import com.sentri.nativeapp.inspection.PigMeasurementCommandInput
import com.sentri.nativeapp.inspection.RecordPigWeightsInput
import com.sentri.nativeapp.inspection.ReconcileLocationInventoryInput
import com.sentri.nativeapp.transfer.TransferTaskCommandInput
import com.sentri.nativeapp.transfer.CompleteTransferTaskInput
import com.sentri.nativeapp.transfer.TransferPigInput

enum class TaskQueueConflictReason { COMPLETION_STARTED, DUPLICATE_COMPLETION, COMPLETION_DEPENDENCY }
class TaskQueueConflict(val reason: TaskQueueConflictReason) : IllegalStateException(reason.name)
enum class VaccinationQueueConflictReason { FINISH_STARTED, DUPLICATE_FINISH, FINISH_PENDING }
class VaccinationQueueConflict(val reason: VaccinationQueueConflictReason) : IllegalStateException(reason.name)
enum class SamplingQueueConflictReason { DUPLICATE_SUBMISSION, RESULT_UNCONFIRMED }
class SamplingQueueConflict(val reason: SamplingQueueConflictReason) : IllegalStateException(reason.name)
enum class TransferQueueConflictReason { COMPLETION_STARTED, DUPLICATE_COMPLETION, COMPLETION_PENDING }
class TransferQueueConflict(val reason: TransferQueueConflictReason) : IllegalStateException(reason.name)

/** Called inside the enqueue transaction with commands from exactly one scope. */
object CommandDependencies {
    fun validateNew(input: CommandInput, dependencies: Set<String>, scopedCommands: List<QueuedCommand>) {
        if (input is FarrowingSowNoteInput) {
            require(currentFarrowingNote(scopedCommands, input.pigId)?.operationId == input.previousOperationId) {
                "The current note changed; reopen it before saving"
            }
        }
        if (input is FarrowingSowDispositionInput) {
            require(scopedCommands.none { row ->
                row.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
                    row.input.targetPigIds.any(input.targetPigIds::contains)
            }) { "Resolve pending sow records before changing her production outcome" }
            require(scopedCommands.none { row ->
                row.record.status != CommandStatus.CANCELLED && row.input.taskId == input.taskId &&
                    row.input.targetPigIds.any(input.targetPigIds::contains) && row.input.isLitterRecording()
            }) { "A litter has already been recorded" }
        }
        if (input.isLitterRecording() || input is RecordAbortionInput || input is ReportPigDeathInput ||
            input is com.sentri.nativeapp.inspection.ChangeBatchMembershipInput || input is FarrowingSowDispositionInput) {
            require(scopedCommands.none { row ->
                row.input is FarrowingSowDispositionInput &&
                    row.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
                    row.input.targetPigIds.any(input.targetPigIds::contains)
            }) { "A sow disposition is awaiting confirmation" }
        }
        if (input.isLitterRecording() || input is RecordAbortionInput || input is ReportPigDeathInput) {
            require(scopedCommands.none { row ->
                val previous = row.input
                (previous is FarrowingSowDeathInput && !input.followsSowDeath(previous, row.record.status) ||
                    previous is FarrowingFinishInput &&
                    row.record.status != CommandStatus.SYNCED && !input.followsFarrowingFinish(previous)) &&
                    previous.targetPigIds.any(input.targetPigIds::contains) && row.record.status != CommandStatus.CANCELLED
            }) { "A sow outcome is already pending on this phone" }
        }
        if (input is FarrowingFinishInput) {
            val pending = scopedCommands.filter { row ->
                row.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
                    input.pigId in row.input.targetPigIds &&
                    (row.input.taskId == input.taskId || row.input is RecordAbortionInput && input.taskId in row.input.streamIds ||
                        row.input is ReportPigDeathInput)
            }
            val ledgerPending = pending.filterNot { it.input is FarrowingSowNoteInput }
            if (input.expectedVersion != null) {
                require(dependencies == ledgerPending.mapTo(hashSetOf()) { it.record.id })
                require(ledgerPending.all { row ->
                    val visit = row.input as? FarrowingVisitInput
                    row.record.status == CommandStatus.QUEUED && visit?.expectedVersion != null &&
                        visit.expectedVersion < input.expectedVersion && !visit.afterFinish && visit.baseline == input.baseline
                })
            } else {
                require(pending.isNotEmpty() && dependencies == pending.mapTo(hashSetOf()) { it.record.id })
                val litter = pending.fold(FarrowingLitterTotals()) { result, row ->
                    val visit = requireNotNull(row.input as? FarrowingVisitInput)
                    require(row.record.status == CommandStatus.QUEUED && row.record.attempts == 0 &&
                        visit.baseline == input.baseline && !visit.afterFinish)
                    result.copy(bornAlive = Math.addExact(result.bornAlive, visit.counts.bornAlive))
                }
                val deaths = pending.fold(com.sentri.nativeapp.farrowing.FarrowingDeaths()) { sum, row ->
                    sum + (row.input as FarrowingVisitInput).counts.deaths
                }
                val final = litter.copy(deaths = deaths)
                require(final.born == input.born && final.alive == input.alive)
                final.finish(input.details)
            }
        }
        if (input is FarrowingSowDeathInput) {
            require(scopedCommands.none { row ->
                row.record.status != CommandStatus.CANCELLED && input.pigId in row.input.targetPigIds &&
                    (row.input is ReportPigDeathInput || row.input is RecordAbortionInput &&
                        row.input.sourceFarrowingTaskId == input.taskId)
            }) { "A conflicting sow outcome already exists" }
        }
        val sourceFarrowing = (input as? RecordAbortionInput)?.sourceFarrowingTaskId
        if (sourceFarrowing != null) {
            require(scopedCommands.none { row ->
                row.record.status != CommandStatus.CANCELLED && row.input.taskId == sourceFarrowing &&
                    row.input.targetPigIds.any(input.targetPigIds::contains) && row.input.isLitterRecording()
            }) { "Farrowing litter already recorded" }
        }
        if (input.isLitterRecording()) {
            require(scopedCommands.none { row ->
                val abortion = row.input as? RecordAbortionInput
                abortion?.sourceFarrowingTaskId != null && abortion.sourceFarrowingTaskId == input.taskId &&
                    abortion.pigId in input.targetPigIds && row.record.status != CommandStatus.CANCELLED &&
                    !(row.record.status == CommandStatus.SYNCED && input.handlesRemainingPiglets(abortion.pigId))
            }) { "Farrowing abortion already recorded" }
        }
        if (input is FarrowingVisitInput && input.replacesVisit != null) {
            val original = scopedCommands.single { it.record.operationId == input.replacesVisit }
            val originalInput = requireNotNull(original.input as? FarrowingVisitInput)
            val reviewedRetry = original.record.attempts > 0 && originalInput.expectedVersion != null &&
                (input.expectedVersion ?: -1) > originalInput.expectedVersion && !input.afterFinish &&
                input.counts == originalInput.counts && input.photos == originalInput.photos && input.counts.deaths.diedAfterBirth == 0
            require(original.record.status == CommandStatus.CANCELLED && (original.record.attempts == 0 || reviewedRetry) &&
                originalInput.taskId == input.taskId && originalInput.pigId == input.pigId &&
                originalInput.baseline == input.baseline && originalInput.afterFinish == input.afterFinish)
            require(scopedCommands.none { (it.input as? FarrowingVisitInput)?.replacesVisit == input.replacesVisit })
        }
        if (input is FarrowingPigletIdentityInput) {
            require(scopedCommands.none { command ->
                val other = command.input as? FarrowingPigletIdentityInput
                other != null && command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
                    (input.earTag != null && input.earTag == other.earTag ||
                        input.earNotch != null && input.earNotch == other.earNotch)
            }) { "An identity is already pending on this phone" }
        }
        input.pigletReservation()?.let { selection ->
            val previous = scopedCommands.filter {
                it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
            }.mapNotNull { it.input.pigletReservation() }.filter {
                it.taskId == selection.taskId && it.pigId == selection.pigId
            }
            require(previous.all { it.baseline == selection.baseline && it.stock == selection.stock })
            val used = previous.flatMapTo(hashSetOf()) { it.sequences }
            require(selection.sequences.none { it in used })
            require(previous.sumOf { it.unidentified.toLong() } + selection.unidentified <= selection.stock)
        }
        // Deaths, identity work and movements share the stock locked at a local Finish.
        // Validate in the enqueue transaction so a second open surface cannot overdraw it.
        if (input is FarrowingVisitInput && input.afterFinish || input.pigletReservation() != null) {
            val pig = (input as? FarrowingVisitInput)?.pigId ?: requireNotNull(input.pigletReservation()).pigId
            val taskId = requireNotNull(input.taskId)
            scopedCommands.pendingFarrowingFinish(taskId, pig)?.let { finish ->
                require(input.followsFarrowingFinish(finish))
                val held = scopedCommands.filter {
                    it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
                }.mapNotNull { it.input.pigletReservation() }.filter { it.taskId == taskId && it.pigId == pig }
                input.pigletReservation()?.let { require(it.stock == finish.alive) }
                val added = (input as? FarrowingVisitInput)?.counts?.deaths?.total?.toLong()
                    ?: requireNotNull(input.pigletReservation()).unidentified.toLong()
                require(scopedCommands.farrowingRecordedDeaths(taskId, pig) + held.sumOf { it.unidentified.toLong() } + added <= finish.alive)
            }
        }
        if (input is ResolveDeviceInspectionInput && input.reference is DeviceInspectionReference.LocalReport) {
            val parent = DeviceInspectionReferences.report(input, scopedCommands)
            require(parent != null && parent.record.status != CommandStatus.CANCELLED) { "Unknown local device inspection report" }
        }
        if (input is SubmitSampledInput) {
            val prior = scopedCommands.filter { it.input is SubmitSampledInput &&
                (it.input as SubmitSampledInput).samplingTaskId == input.samplingTaskId &&
                it.record.status != CommandStatus.CANCELLED }
            if (prior.any { it.record.status in setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN, CommandStatus.SYNCED) })
                throw SamplingQueueConflict(SamplingQueueConflictReason.RESULT_UNCONFIRMED)
            if (prior.isNotEmpty()) throw SamplingQueueConflict(SamplingQueueConflictReason.DUPLICATE_SUBMISSION)
        }
        if (input is VaccinationCommandInput) {
            val finishes = scopedCommands.filter { it.input is FinishVaccinationTaskInput &&
                (it.input as FinishVaccinationTaskInput).vaccinationTaskId == input.vaccinationTaskId }
            if (finishes.any { it.record.status in setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN, CommandStatus.SYNCED) })
                throw VaccinationQueueConflict(VaccinationQueueConflictReason.FINISH_STARTED)
            if (finishes.any { it.record.status != CommandStatus.CANCELLED })
                throw VaccinationQueueConflict(if (input is FinishVaccinationTaskInput)
                    VaccinationQueueConflictReason.DUPLICATE_FINISH else VaccinationQueueConflictReason.FINISH_PENDING)
        }
        if (input is TransferTaskCommandInput) {
            val completions = scopedCommands.filter { it.input is CompleteTransferTaskInput &&
                (it.input as CompleteTransferTaskInput).transferId == input.transferId &&
                it.record.status != CommandStatus.CANCELLED }
            if (completions.any { it.record.status in setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN, CommandStatus.SYNCED) })
                throw TransferQueueConflict(TransferQueueConflictReason.COMPLETION_STARTED)
            if (completions.isNotEmpty()) throw TransferQueueConflict(if (input is CompleteTransferTaskInput)
                TransferQueueConflictReason.DUPLICATE_COMPLETION else TransferQueueConflictReason.COMPLETION_PENDING)
        }
        val task = input.taskId
        val completions = scopedCommands.filter {
            it.input is ProductionTaskCompletionInput &&
                (task != null && it.input.taskId == task || it.input.targetPigIds.any(input.targetPigIds::contains))
        }
        if (completions.any {
                (it.input as? com.sentri.nativeapp.production.CompleteTaskInput)?.kind ==
                    com.sentri.nativeapp.production.ProductionTaskKind.ESTRUS &&
                    it.record.status in setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN)
            }) {
            throw TaskQueueConflict(TaskQueueConflictReason.COMPLETION_STARTED)
        }
        val sameTask = completions.filter { task != null && it.input.taskId == task }
        if (sameTask.any { it.record.status in setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN, CommandStatus.SYNCED) }) {
            throw TaskQueueConflict(TaskQueueConflictReason.COMPLETION_STARTED)
        }
        val pending = completions.filter { it.record.status !in setOf(CommandStatus.CANCELLED,CommandStatus.SYNCED) }.map { it.record.id }.toSet()
        if (input is ProductionTaskCompletionInput && sameTask.any { it.record.id in pending }) throw TaskQueueConflict(TaskQueueConflictReason.DUPLICATE_COMPLETION)
        val indexed = scopedCommands.associateBy { it.record.id }
        val visits = mutableSetOf<String>(); val todo = ArrayDeque(dependencies)
        while (todo.isNotEmpty()) {
            val id = todo.removeFirst()
            if (id in pending) throw TaskQueueConflict(TaskQueueConflictReason.COMPLETION_DEPENDENCY)
            if (visits.add(id)) indexed[id]?.record?.dependsOn?.let(todo::addAll)
        }
    }
    fun required(input: CommandInput, scopedCommands: List<QueuedCommand>): Set<String> = when (input) {
        is FarrowingVisitInput, is FarrowingSowDeathInput, is FarrowingPigletDisposition,
        is FarrowingPigletIdentityInput, is FarrowingMortalityInput -> scopedCommands.filter { command ->
            val previous = command.input
            command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
                (previous is FarrowingFinishInput && input.followsFarrowingFinish(previous) ||
                    previous.taskId == input.taskId && previous.isLitterRecording() &&
                        previous.targetPigIds.any(input.targetPigIds::contains))
        }.mapTo(linkedSetOf()) { it.record.id }
        is FarrowingSowNoteInput -> scopedCommands.filter {
            it.record.operationId == input.previousOperationId && it.record.status != CommandStatus.CANCELLED &&
                it.input is FarrowingSowNoteInput && it.input.pigId == input.pigId
        }.mapTo(linkedSetOf()) { it.record.id }
        is TransferTaskCommandInput -> scopedCommands.filter { command ->
            val previous = command.input
            val sameTask = (previous as? TransferTaskCommandInput)?.transferId == input.transferId
            val samePig = (previous is TransferTaskCommandInput || previous is TransferPigInput) &&
                previous.targetPigIds.any(input.targetPigIds::contains)
            (sameTask || samePig) && command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is TransferPigInput -> scopedCommands.filter { command ->
            (command.input is TransferTaskCommandInput || command.input is TransferPigInput) &&
                input.pigId in command.input.targetPigIds &&
                command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is ReconcileLocationInventoryInput -> scopedCommands.filter { command ->
            val previous = command.input as? ReconcileLocationInventoryInput
            previous?.locationCode == input.locationCode &&
                command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is PigHealthCommandInput, is PigMeasurementCommandInput -> scopedCommands.filter { command ->
            val previous = command.input
            val samePig = previous is PigHealthCommandInput || previous is PigMeasurementCommandInput
            val aggregateWeight = input is RecordPigWeightsInput && input.totalWeight != null &&
                previous is RecordPigWeightsInput && previous.totalWeight != null
            (aggregateWeight || samePig && previous.targetPigIds.any(input.targetPigIds::contains)) &&
                command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is SubmitUnitInspectionInput -> if (input.unitInspectionId != null) emptySet() else scopedCommands.filter { command ->
            val previous = when (val old = command.input) {
                is SubmitUnitInspectionInput -> old.unitCode
                is SubmitUnitRemarkInput -> old.unitCode
                else -> null
            }
            previous == input.unitCode && command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is SubmitUnitRemarkInput -> {
            val unitCode = input.unitCode
            scopedCommands.filter { command ->
                val previous = when (val old = command.input) {
                    is SubmitUnitInspectionInput -> old.unitCode
                    is SubmitUnitRemarkInput -> old.unitCode
                    else -> null
                }
                previous == unitCode && command.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
            }.map { it.record.id }.toSet()
        }
        is ResolveDeviceInspectionInput -> DeviceInspectionReferences.report(input, scopedCommands)?.let { setOf(it.record.id) } ?: emptySet()
        is VaccinationCommandInput -> scopedCommands.filter {
            val previous = it.input as? VaccinationCommandInput
            previous?.vaccinationTaskId == input.vaccinationTaskId &&
                it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is TherapyCommandInput -> scopedCommands.filter {
            val previous = it.input as? TherapyCommandInput
            previous?.prescriptionId == input.prescriptionId && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is ProductionTaskCompletionInput -> scopedCommands.filter {
            (it.input.taskId == input.taskId || it.input.targetPigIds.any(input.targetPigIds::contains)) && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is SubmitEstrusInput -> scopedCommands.filter {
            val check = it.input as? CheckEstrusInput
            check != null && check.taskId == input.taskId && check.pigId in input.targetPigIds &&
                it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        is UnitRoundInput -> scopedCommands.filter {
            val previous = it.input as? UnitRoundInput
            previous != null && previous.productionType == input.productionType && previous.taskId == input.taskId &&
                previous.unitCode == input.unitCode && (input.isSubmission || previous.isSubmission) &&
                it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED)
        }.map { it.record.id }.toSet()
        else -> emptySet()
    }
}

private fun CommandInput.handlesRemainingPiglets(pig: String) = when (this) {
    is FarrowingVisitInput -> afterFinish && pigId == pig
    is FarrowingPigletDisposition -> sourcePigId == pig
    else -> false
}

private fun CommandInput.followsSowDeath(death: FarrowingSowDeathInput, status: CommandStatus): Boolean {
    if (this is FarrowingFinishInput)
        return taskId == death.taskId && pigId == death.pigId && expectedVersion != null && status == CommandStatus.SYNCED
    if (taskId != death.taskId || !handlesRemainingPiglets(death.pigId)) return false
    if (status == CommandStatus.SYNCED) return true
    return when (this) {
        is FarrowingVisitInput -> baseline == death.baseline
        is FarrowingPigletDisposition -> baseline == com.sentri.nativeapp.farrowing.farrowingStockBaseline(death.baseline)
        else -> false
    }
}

private fun CommandInput.isLitterRecording() =
    this is FarrowingVisitInput || this is FarrowingMortalityInput || this is RecordFarrowingInput ||
        this is FarrowingSowDeathInput || this is FarrowingFinishInput || this is FarrowingPigletDisposition || this is FarrowingPigletIdentityInput
