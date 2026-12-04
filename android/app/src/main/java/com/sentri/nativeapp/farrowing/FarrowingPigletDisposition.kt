package com.sentri.nativeapp.farrowing

import com.sentri.nativeapp.inspection.farrowingObservation
import com.sentri.nativeapp.offline.CommandInput
import java.security.MessageDigest

internal fun farrowingStockBaseline(row: FarrowingRoomRow): String? = row.pig.result?.let {
    farrowingStockBaseline(farrowingObservation(row.pig).toString())
}

internal fun farrowingStockBaseline(snapshot: String): String =
    MessageDigest.getInstance("SHA-256").digest(snapshot.toByteArray())
        .joinToString("") { byte -> "%02x".format(byte.toInt() and 255) }

internal sealed interface FarrowingPigletDestination {
    data class Sow(val pigId: String, val baseline: String) : FarrowingPigletDestination {
        init { require(pigId.isNotBlank() && baseline.isNotBlank()) }
    }
    data class Pen(val unitId: String, val penId: Int, val code: String) : FarrowingPigletDestination {
        init { require(unitId.isNotBlank() && penId >= 0 && code.isNotBlank()) }
    }
}

/** A locally reserved selection waiting for the new ledger's atomic transfer. */
internal data class FarrowingPigletDisposition(
    override val taskId: String,
    val sourcePigId: String,
    val baseline: String,
    val unidentifiedOnRecord: Int,
    val identified: List<MortalityIdentity>,
    val unidentified: Int,
    val destination: FarrowingPigletDestination,
    val expectedVersion: Int? = null,
    val sourceLocation: String? = null,
) : CommandInput {
    val total get() = identified.size.toLong() + unidentified
    init {
        require(taskId.isNotBlank() && sourcePigId.isNotBlank() && baseline.isNotBlank())
        require(expectedVersion == null || expectedVersion >= 0 && (destination is FarrowingPigletDestination.Sow || !sourceLocation.isNullOrBlank()))
        require(unidentified in 0..unidentifiedOnRecord && total > 0)
        require(identified.map { it.sequence }.distinct().size == identified.size)
        require((destination as? FarrowingPigletDestination.Sow)?.pigId != sourcePigId)
    }
    override val operationName = OPERATION
    override val productionType = "farrowing"
    override val targetPigIds = setOfNotNull(sourcePigId, (destination as? FarrowingPigletDestination.Sow)?.pigId)
    override val groupKeys = if (expectedVersion == null) setOf("farrowing-disposition:$taskId:$sourcePigId")
        else targetPigIds.mapTo(linkedSetOf()) { "farrowing-ledger:$taskId:$it" }

    companion object { const val OPERATION = "RecordFarrowingPigletDisposition" }
}

/** Shared reservation facts keep mortality and movement from selecting the same piglets. */
internal data class FarrowingPigletReservation(val taskId: String, val pigId: String, val baseline: String,
    val stock: Int, val sequences: Set<Int>, val unidentified: Int)

internal fun CommandInput.pigletReservation(): FarrowingPigletReservation? = when (this) {
    is FarrowingPigletDisposition -> FarrowingPigletReservation(taskId, sourcePigId, baseline,
        unidentifiedOnRecord, identified.mapTo(hashSetOf()) { it.sequence }, unidentified)
    is FarrowingMortalityInput -> FarrowingPigletReservation(taskId, pigId, baseline,
        unidentifiedOnRecord, identified.mapTo(hashSetOf()) { it.sequence }, unidentified)
    is FarrowingPigletIdentityInput -> FarrowingPigletReservation(taskId, pigId, baseline,
        unidentifiedOnRecord, setOfNotNull(sequence), if (sequence == null) 1 else 0)
    else -> null
}

internal data class PendingFarrowingDisposition(val queueId: String, val input: FarrowingPigletDisposition)
