package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.offline.CommandInput
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.offline.QueuedCommand

internal enum class PigletMortalityCause { UNKNOWN, CRUSHED, SCOURS, STARVED, PUT_DOWN, OTHER }

internal data class MortalityIdentity(val sequence: Int, val earTag: String?, val earNotch: String?) {
    init { require(!earTag.isNullOrBlank() || !earNotch.isNullOrBlank()) }
    val code get() = earTag?.takeIf(String::isNotBlank) ?: requireNotNull(earNotch)
}

internal data class MortalityPhotoSet(val id: String, val count: Int) {
    init { require(id.matches(ID) && count in 1..MAX_PHOTOS) }
    fun encode() = org.json.JSONObject().put("id", id).put("count", count)
    companion object {
        val ID = Regex("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")
        const val MAX_PHOTOS = 12
        fun decode(json: org.json.JSONObject): MortalityPhotoSet {
            require(json.keys().asSequence().toSet() == setOf("id", "count"))
            val count = json.get("count")
            require(count is Int || count is Long)
            val number = (count as Number).toLong()
            require(number in 1L..MAX_PHOTOS.toLong())
            return MortalityPhotoSet(json.get("id") as String, number.toInt())
        }
    }
}

internal data class LocalFarrowingMortality(val input: FarrowingMortalityInput, val photoUris: List<android.net.Uri>)

/** Litter mortality evidence held until a transport can validate and apply it atomically. */
internal data class FarrowingMortalityInput(
    override val taskId: String,
    val pigId: String,
    val baseline: String,
    val unidentifiedOnRecord: Int,
    val identified: List<MortalityIdentity>,
    val unidentified: Int,
    val cause: PigletMortalityCause,
    val photos: MortalityPhotoSet? = null,
) : CommandInput {
    val total get() = identified.size.toLong() + unidentified
    init {
        require(taskId.isNotBlank() && pigId.isNotBlank() && baseline.isNotBlank())
        require(unidentified in 0..unidentifiedOnRecord && total > 0)
        require(identified.map { it.sequence }.distinct().size == identified.size)
    }
    override val operationName = OPERATION
    override val productionType = "farrowing"
    override val targetPigIds = setOf(pigId)
    override val groupKeys = setOf("farrowing-mortality:$taskId:$pigId")

    companion object { const val OPERATION = "RecordFarrowingPigletMortality" }
}

internal fun List<QueuedCommand>.pendingFarrowingMortality(task: String, pig: String) = filter { command ->
    val input = command.input as? FarrowingMortalityInput
    input?.taskId == task && input.pigId == pig && command.record.status == CommandStatus.QUEUED
}
