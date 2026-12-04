package com.sentri.nativeapp.offline

import com.sentri.nativeapp.farrowing.FarrowingSowDispositionInput
import com.sentri.nativeapp.farrowing.FarrowingSowNoteInput
import com.sentri.nativeapp.farrowing.FarrowingPigletIdentityInput
import com.sentri.nativeapp.production.PigletSex
import com.sentri.nativeapp.farrowing.FarrowingVisitInput
import com.sentri.nativeapp.farrowing.FarrowingLedgerActionInput
import com.sentri.nativeapp.farrowing.FarrowingPigletDisposition
import com.sentri.nativeapp.farrowing.FarrowingPigletDestination
import com.sentri.nativeapp.farrowing.FarrowingFinishInput
import com.sentri.nativeapp.farrowing.FarrowingFinishDetails
import com.sentri.nativeapp.farrowing.FarrowingSowDeathInput
import com.sentri.nativeapp.farrowing.FarrowingSowDeathCause
import com.sentri.nativeapp.farrowing.FarrowingMortalityInput
import com.sentri.nativeapp.farrowing.MortalityIdentity
import com.sentri.nativeapp.farrowing.MortalityPhotoSet
import com.sentri.nativeapp.farrowing.PigletMortalityCause
import com.sentri.nativeapp.production.CheckEstrusInput
import com.sentri.nativeapp.production.EstrusStatus
import com.sentri.nativeapp.production.SubmitEstrusInput
import com.sentri.nativeapp.production.MateWithBoarInput
import com.sentri.nativeapp.production.MateWithSemenInput
import com.sentri.nativeapp.production.CheckReEstrusInput
import com.sentri.nativeapp.production.SubmitReEstrusInput
import com.sentri.nativeapp.production.CheckPregnancyInput
import com.sentri.nativeapp.production.SubmitPregnancyInput
import com.sentri.nativeapp.production.ReEstrusStatus
import com.sentri.nativeapp.production.PregnancyStatus
import org.json.JSONArray
import org.json.JSONObject

/** Version 1 is the original CheckEstrus record; version 2 adds a typed operation envelope. */
object CommandPayloadCodec {
    const val VERSION = 2
    fun encode(input: CommandInput): String {
        val fields = when (input) {
            is FarrowingSowNoteInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId)
                .put("text", input.text).put("days", input.showDays).put("previous", input.previousOperationId ?: JSONObject.NULL)
            is FarrowingMortalityInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId)
                .put("baseline", input.baseline).put("stock", input.unidentifiedOnRecord)
                .put("unidentified", input.unidentified).put("cause", input.cause.name)
                .put("identified", JSONArray(input.identified.map {
                    JSONObject().put("sequence", it.sequence).put("tag", it.earTag ?: JSONObject.NULL)
                        .put("notch", it.earNotch ?: JSONObject.NULL)
                })).apply {
                    input.photos?.let { put("photos", JSONObject().put("id", it.id).put("count", it.count)) }
                }
            is FarrowingPigletIdentityInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId)
                .put("baseline", input.baseline).put("stock", input.unidentifiedOnRecord)
                .put("sequence", input.sequence ?: JSONObject.NULL).put("tag", input.earTag ?: JSONObject.NULL)
                .put("notch", input.earNotch ?: JSONObject.NULL).put("sex", input.sex?.name ?: JSONObject.NULL)
                .put("weight", input.birthWeight?.toPlainString() ?: JSONObject.NULL)
            is FarrowingSowDispositionInput -> JSONObject().put("task", input.taskId).put("batch", input.batchId)
                .put("pig", input.pigId).put("baseline", input.baseline).put("kind", input.kind.name)
                .put("reason", input.reason.name).put("note", input.note ?: JSONObject.NULL)
            is FarrowingLedgerActionInput -> JSONObject().put("task", input.taskId).put("sow", input.sow)
                .put("version", input.version).put("kind", input.kind).put("value", input.value).put("reason", input.reason ?: JSONObject.NULL)
            is FarrowingVisitInput -> FarrowingVisitPayloadCodec.encode(input)
            is FarrowingPigletDisposition -> JSONObject().put("task", input.taskId).put("pig", input.sourcePigId)
                .put("baseline", input.baseline).put("stock", input.unidentifiedOnRecord).put("unidentified", input.unidentified)
                .put("identified", JSONArray(input.identified.map {
                    JSONObject().put("sequence", it.sequence).put("tag", it.earTag ?: JSONObject.NULL)
                        .put("notch", it.earNotch ?: JSONObject.NULL)
                })).put("destination", when (val target = input.destination) {
                    is FarrowingPigletDestination.Sow -> JSONObject().put("pig", target.pigId).put("baseline", target.baseline)
                    is FarrowingPigletDestination.Pen -> JSONObject().put("unit", target.unitId).put("pen", target.penId).put("code", target.code)
                }).apply {
                    input.expectedVersion?.let { put("version", it); put("sourceLocation", input.sourceLocation) }
                }
            is FarrowingFinishInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId)
                .put("baseline", input.baseline).put("born", input.born).put("alive", input.alive)
                .put("weak", input.details.weak).put("deformed", input.details.deformed)
                .put("assisted", input.details.assisted).put("weight", input.details.litterWeightKg?.toPlainString() ?: JSONObject.NULL)
                .apply { input.expectedVersion?.let { put("version", it) } }
            is FarrowingSowDeathInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId)
                .put("baseline", input.baseline).put("cause", input.cause.name)
                .put("details", input.details ?: JSONObject.NULL).put("photos", input.photos?.encode() ?: JSONObject.NULL)
            is CheckEstrusInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId)
                .put("status", input.status.name).put("at", input.checkAt ?: JSONObject.NULL)
            is SubmitEstrusInput -> JSONObject().put("task", input.taskId).put("pigs", JSONArray(input.pigIds))
                .put("at", input.submitAt ?: JSONObject.NULL).put("autoEstrus", input.autoEstrus)
            is MateWithBoarInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId).put("boar", input.boarId)
            is MateWithSemenInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId).put("semen", input.semenId)
            is CheckReEstrusInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId)
                .put("status", input.status.name).put("at", input.checkAt ?: JSONObject.NULL).put("unit", input.unitCode)
            is CheckPregnancyInput -> JSONObject().put("task", input.taskId).put("pig", input.pigId)
                .put("status", input.status.name).put("at", input.checkAt ?: JSONObject.NULL).put("days", input.reCheckDays ?: JSONObject.NULL).put("unit", input.unitCode)
            is SubmitReEstrusInput -> JSONObject().put("task", input.taskId).put("pigs", JSONArray(input.pigIds))
                .put("at", input.submitAt ?: JSONObject.NULL).put("unit", input.unitCode)
            is SubmitPregnancyInput -> JSONObject().put("task", input.taskId).put("pigs", JSONArray(input.pigIds))
                .put("at", input.submitAt ?: JSONObject.NULL).put("unit", input.unitCode)
            else -> BatchMembershipPayloadCodec.encode(input) ?: GrowingCompletionPayloadCodec.encode(input) ?: BreederRolePayloadCodec.encode(input) ?: PigIdentityPayloadCodec.encode(input) ?: GrowingQuickPayloadCodec.encode(input) ?: TaskMarkPayloadCodec.encode(input) ?: WeaningQuickPayloadCodec.encode(input) ?: PostpartumQuickPayloadCodec.encode(input) ?: PigletQuickPayloadCodec.encode(input) ?: FarrowingEntryPayloadCodec.encode(input) ?: FarrowingQuickPayloadCodec.encode(input) ?: AbortionRecordPayloadCodec.encode(input) ?: PregnantRecordPayloadCodec.encode(input) ?: MatingQuickPayloadCodec.encode(input) ?: HeatRecordPayloadCodec.encode(input) ?: CareCommandPayloadCodec.encode(input) ?: PigManagementPayloadCodec.encode(input) ?: DeathCommandPayloadCodec.encode(input) ?: TherapyPayloadCodec.encode(input) ?: VaccinationPayloadCodec.encode(input) ?: SamplingPayloadCodec.encode(input) ?: DeviceInspectionPayloadCodec.encode(input) ?: UnitInspectionPayloadCodec.encode(input) ?: PigHealthPayloadCodec.encode(input) ?: PigMeasurementPayloadCodec.encode(input) ?: LocationInventoryPayloadCodec.encode(input) ?: TransferPayloadCodec.encode(input) ?: error("Unsupported command input")
        }
        return JSONObject().put("operation", input.operationName).put("input", fields).toString()
    }
    fun decode(version: Int, encoded: String): CommandInput {
        val root = JSONObject(encoded)
        if (version == 1) return check(root)
        check(version == VERSION) { "Unsupported command payload version" }
        root.fields("operation", "input")
        val input = root.get("input") as? JSONObject ?: error("Invalid command input")
        return when (root.string("operation")) {
            FarrowingSowNoteInput.OPERATION -> {
                input.fields("task", "pig", "text", "days", "previous")
                FarrowingSowNoteInput(input.string("task"), input.string("pig"), input.string("text"),
                    requireNotNull(input.nullableInteger("days")), input.nullableString("previous"))
            }
            FarrowingMortalityInput.OPERATION -> {
                val keys = arrayOf("task", "pig", "baseline", "stock", "unidentified", "cause", "identified")
                val photos = if (input.has("photos")) {
                    input.fields(*keys, "photos")
                    val set = input.getJSONObject("photos")
                    set.fields("id", "count")
                    MortalityPhotoSet(set.string("id"), requireNotNull(set.nullableInteger("count")))
                } else {
                    input.fields(*keys)
                    null
                }
                val entries = input.getJSONArray("identified")
                val identities = (0 until entries.length()).map { index ->
                    val entry = entries.getJSONObject(index)
                    entry.fields("sequence", "tag", "notch")
                    MortalityIdentity(requireNotNull(entry.nullableInteger("sequence")),
                        entry.nullableString("tag"), entry.nullableString("notch"))
                }
                FarrowingMortalityInput(input.string("task"), input.string("pig"), input.string("baseline"),
                    requireNotNull(input.nullableInteger("stock")), identities, requireNotNull(input.nullableInteger("unidentified")),
                    PigletMortalityCause.valueOf(input.string("cause")), photos)
            }
            FarrowingPigletIdentityInput.OPERATION -> {
                input.fields("task", "pig", "baseline", "stock", "sequence", "tag", "notch", "sex", "weight")
                FarrowingPigletIdentityInput(input.string("task"), input.string("pig"), input.string("baseline"),
                    requireNotNull(input.nullableInteger("stock")), input.nullableInteger("sequence"),
                    input.nullableString("tag"), input.nullableString("notch"),
                    input.nullableString("sex")?.let(PigletSex::valueOf), input.nullableString("weight")?.toBigDecimal())
            }
            FarrowingSowDispositionInput.OPERATION -> {
                input.fields("task", "batch", "pig", "baseline", "kind", "reason", "note")
                FarrowingSowDispositionInput(input.string("task"), input.string("batch"), input.string("pig"), input.string("baseline"),
                    com.sentri.nativeapp.farrowing.FarrowingSowDispositionKind.valueOf(input.string("kind")),
                    com.sentri.nativeapp.farrowing.FarrowingSowDispositionReason.valueOf(input.string("reason")), input.nullableString("note"))
            }
            "FarrowingLedgerAction" -> {
                input.fields("task", "sow", "version", "kind", "value", "reason")
                FarrowingLedgerActionInput(input.string("task"), input.string("sow"), input.getInt("version"),
                    input.string("kind"), input.string("value"), input.nullableString("reason"))
            }
            FarrowingVisitInput.OPERATION -> FarrowingVisitPayloadCodec.decode(input)
            FarrowingPigletDisposition.OPERATION -> {
                val keys = arrayOf("task", "pig", "baseline", "stock", "unidentified", "identified", "destination")
                input.fields(*(if (input.has("version")) keys + arrayOf("version", "sourceLocation") else keys))
                val target = input.getJSONObject("destination")
                val destination = if (target.has("pig")) {
                    target.fields("pig", "baseline")
                    FarrowingPigletDestination.Sow(target.string("pig"), target.string("baseline"))
                } else {
                    target.fields("unit", "pen", "code")
                    FarrowingPigletDestination.Pen(target.string("unit"), requireNotNull(target.nullableInteger("pen")), target.string("code"))
                }
                val entries = input.getJSONArray("identified")
                val identities = (0 until entries.length()).map {
                    val identity = entries.getJSONObject(it)
                    identity.fields("sequence", "tag", "notch")
                    MortalityIdentity(requireNotNull(identity.nullableInteger("sequence")),
                        identity.nullableString("tag"), identity.nullableString("notch"))
                }
                FarrowingPigletDisposition(input.string("task"), input.string("pig"), input.string("baseline"),
                    requireNotNull(input.nullableInteger("stock")), identities, requireNotNull(input.nullableInteger("unidentified")), destination,
                    input.takeIf { it.has("version") }?.nullableInteger("version"),
                    input.takeIf { it.has("sourceLocation") }?.nullableString("sourceLocation"))
            }
            FarrowingFinishInput.OPERATION -> {
                if (input.has("version")) input.fields("task", "pig", "baseline", "born", "alive", "weak", "deformed", "assisted", "weight", "version")
                else input.fields("task", "pig", "baseline", "born", "alive", "weak", "deformed", "assisted", "weight")
                FarrowingFinishInput(input.string("task"), input.string("pig"), input.string("baseline"),
                    requireNotNull(input.nullableInteger("born")), requireNotNull(input.nullableInteger("alive")),
                    FarrowingFinishDetails(requireNotNull(input.nullableInteger("weak")), requireNotNull(input.nullableInteger("deformed")),
                        input.get("assisted") as Boolean, input.nullableString("weight")?.toBigDecimal()),
                    input.takeIf { it.has("version") }?.nullableInteger("version"))
            }
            FarrowingSowDeathInput.OPERATION -> {
                input.fields("task", "pig", "baseline", "cause", "details", "photos")
                FarrowingSowDeathInput(input.string("task"), input.string("pig"), input.string("baseline"),
                    FarrowingSowDeathCause.valueOf(input.string("cause")), input.nullableString("details"),
                    if (input.isNull("photos")) null else MortalityPhotoSet.decode(input.getJSONObject("photos")))
            }
            "CheckEstrus" -> check(input)
            "CheckReEstrusPig" -> {
                input.fields("task", "pig", "status", "at", "unit")
                CheckReEstrusInput(input.string("task"), input.string("pig"), ReEstrusStatus.valueOf(input.string("status")), input.nullableString("at"), input.string("unit"))
            }
            "CheckPregnancyPig" -> {
                input.fields("task", "pig", "status", "at", "days", "unit")
                CheckPregnancyInput(input.string("task"), input.string("pig"), PregnancyStatus.valueOf(input.string("status")), input.nullableString("at"), input.nullableInteger("days"), input.string("unit"))
            }
            "SubmitReEstrusStatus" -> {
                input.fields("task", "pigs", "at", "unit")
                SubmitReEstrusInput(input.string("task"), input.strings("pigs"), input.nullableString("at"), input.string("unit"))
            }
            "SubmitPregnancyStatus" -> {
                input.fields("task", "pigs", "at", "unit")
                SubmitPregnancyInput(input.string("task"), input.strings("pigs"), input.nullableString("at"), input.string("unit"))
            }
            "MateWithBoar" -> {
                input.fields("task", "pig", "boar")
                MateWithBoarInput(input.string("task"), input.string("pig"), input.string("boar"))
            }
            "MateWithSemen" -> {
                input.fields("task", "pig", "semen")
                MateWithSemenInput(input.string("task"), input.string("pig"), input.string("semen"))
            }
            "SubmitEstrusStatus" -> {
                input.fields("task", "pigs", "at", "autoEstrus")
                SubmitEstrusInput(input.string("task"), input.strings("pigs"), input.nullableString("at"), input.get("autoEstrus") as? Boolean ?: error("Invalid autoEstrus"))
            }
            else -> BatchMembershipPayloadCodec.decode(root.string("operation"), input) ?: GrowingCompletionPayloadCodec.decode(root.string("operation"), input) ?: BreederRolePayloadCodec.decode(root.string("operation"), input) ?: PigIdentityPayloadCodec.decode(root.string("operation"), input) ?: GrowingQuickPayloadCodec.decode(root.string("operation"), input) ?: TaskMarkPayloadCodec.decode(root.string("operation"), input) ?: WeaningQuickPayloadCodec.decode(root.string("operation"), input) ?: PostpartumQuickPayloadCodec.decode(root.string("operation"), input) ?: PigletQuickPayloadCodec.decode(root.string("operation"), input) ?: FarrowingEntryPayloadCodec.decode(root.string("operation"), input) ?: FarrowingQuickPayloadCodec.decode(root.string("operation"), input) ?: AbortionRecordPayloadCodec.decode(root.string("operation"), input) ?: PregnantRecordPayloadCodec.decode(root.string("operation"), input) ?: MatingQuickPayloadCodec.decode(root.string("operation"), input) ?: HeatRecordPayloadCodec.decode(root.string("operation"), input) ?: CareCommandPayloadCodec.decode(root.string("operation"), input) ?: PigManagementPayloadCodec.decode(root.string("operation"), input) ?: DeathCommandPayloadCodec.decode(root.string("operation"), input) ?: TherapyPayloadCodec.decode(root.string("operation"), input) ?: VaccinationPayloadCodec.decode(root.string("operation"), input) ?: SamplingPayloadCodec.decode(root.string("operation"), input) ?: DeviceInspectionPayloadCodec.decode(root.string("operation"), input) ?: UnitInspectionPayloadCodec.decode(root.string("operation"), input) ?: PigHealthPayloadCodec.decode(root.string("operation"), input) ?: PigMeasurementPayloadCodec.decode(root.string("operation"), input) ?: LocationInventoryPayloadCodec.decode(root.string("operation"), input) ?: TransferPayloadCodec.decode(root.string("operation"), input) ?: error("Unsupported command operation")
        }
    }
    private fun check(input: JSONObject): CheckEstrusInput {
        input.fields("task", "pig", "status", "at")
        return CheckEstrusInput(input.string("task"), input.string("pig"), EstrusStatus.valueOf(input.string("status")), input.nullableString("at"))
    }
    private fun JSONObject.fields(vararg expected: String) {
        check(keys().asSequence().toSet() == expected.toSet()) { "Invalid command payload fields" }
    }
    private fun JSONObject.string(key: String) = get(key) as? String ?: error("Invalid command string")
    private fun JSONObject.nullableString(key: String): String? = if (get(key) == JSONObject.NULL) null else string(key)
    private fun JSONObject.nullableInteger(key: String): Int? = when (val value = get(key)) {
        JSONObject.NULL -> null
        is Int -> value
        is Long -> Math.toIntExact(value)
        else -> error("Invalid command integer")
    }
    private fun JSONObject.strings(key: String): List<String> {
        val values = get(key) as? JSONArray ?: error("Invalid command list")
        return (0 until values.length()).map { values.get(it) as? String ?: error("Invalid command string") }
    }
}
