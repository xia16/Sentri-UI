package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.offline.QueuedCommand

/** Legacy local note payload; retained for reading existing drafts and logs. */
internal data class FarrowingSowNoteInput(override val taskId: String, val pigId: String,
    val text: String, val showDays: Int, val previousOperationId: String?) : CommandInput {
    init {
        require(taskId.isNotBlank() && pigId.isNotBlank())
        require(text.isNotBlank() && text == text.trim() && text.length <= 500 && showDays in 1..60)
        require(previousOperationId == null || previousOperationId.isNotBlank())
    }
    override val operationName = OPERATION
    override val productionType = "farrowing"
    override val targetPigIds = setOf(pigId)
    override val groupKeys = setOf("pig-note:$pigId")
    companion object { const val OPERATION = "SaveFarrowingSowNote" }
}

internal data class FarrowingSavedNote(val operationId: String, val at: Long, val input: FarrowingSowNoteInput) {
    fun activeAt(now: Long) = now < at + input.showDays * 86_400_000L
    val draft get() = FarrowingNoteDraft(input.text, input.showDays)
}

/** One current note per pig in this scope; task changes do not create a second note slot. */
internal fun currentFarrowingNote(commands: List<QueuedCommand>, pigId: String): FarrowingSavedNote? {
    val notes = commands.filter { it.input is FarrowingSowNoteInput && it.input.pigId == pigId &&
        it.record.status != CommandStatus.CANCELLED }
    val replaced = notes.mapNotNull { (it.input as FarrowingSowNoteInput).previousOperationId }.toSet()
    val current = notes.filter { it.record.operationId !in replaced }
    require(current.size <= 1) { "Conflicting local notes" }
    return current.singleOrNull()?.let {
        FarrowingSavedNote(it.record.operationId, it.record.createdAtMillis, it.input as FarrowingSowNoteInput)
    }
}
