package com.sentri.nativeapp.production

import com.sentri.nativeapp.network.JsonValue
import com.sentri.nativeapp.network.JsonValueAdapter
import com.sentri.nativeapp.network.TimestampAdapter
import org.json.JSONArray
import org.json.JSONObject

data class LogicalPigletLocation(val id: String?, val earTag: String?, val earNotch: String?, val locationCode: String?) {
    init { require(id == null || id.isNotBlank()) }
    val label: String? get() = earTag?.takeIf(String::isNotBlank) ?: earNotch?.takeIf(String::isNotBlank)
}

data class FarrowingLedgerRecord(val id: String, val kind: String, val version: Int,
    val bornDelta: Int, val bornAliveDelta: Int, val aliveDelta: Int,
    val stillbornDelta: Int, val mummifiedDelta: Int, val occurredAt: String, val recordedAt: String,
    val operatorId: String?, val reversed: Boolean, val reversalOf: String?, val reason: String?,
    val deaths: JsonValue, val photos: JsonValue, val result: JsonValue) {
    init { require(id.isNotBlank() && kind.isNotBlank() && version > 0) }
    val locationCode get() = JSONObject(result.encoded).optional("location_code")
    fun move(): FarrowingMoveFacts? {
        if (kind != "MOVE") return null
        val ctx = JSONObject(result.encoded).optJSONObject("operation_context") ?: return null
        val rows = ctx.optJSONArray("stock_added") ?: return null
        val pigs = (0 until rows.length()).map { rows.getJSONObject(it) }
        return FarrowingMoveFacts(ctx.optional("source_location_code"), ctx.optional("target_location_code"),
            pigs.map { it.optional("ear_tag") ?: it.optional("ear_notch") }, pigs.size)
    }
}

data class FarrowingMoveFacts(val source: String?, val target: String?, val tags: List<String?>, val total: Int)

data class FarrowingLedgerRead(val version: Int, val undoableId: String?, val aliveAtFinish: Int?, val bornAtFinish: Int?,
    val deaths: JsonValue, val stock: List<LogicalPigletLocation>, val records: List<FarrowingLedgerRecord>) {
    init {
        require(version >= 0 && listOfNotNull(aliveAtFinish, bornAtFinish).all { it >= 0 })
        val knownStock = stock.mapNotNull { it.id }
        require(knownStock.distinct().size == knownStock.size)
        require(records.distinctBy { it.id }.size == records.size && records.all { it.version <= version })
    }
}

private fun JSONObject.optional(key: String): String? = if (isNull(key)) null else getString(key).takeIf(String::isNotBlank)
private fun JSONObject.optionalInt(key: String): Int? = if (isNull(key)) null else getInt(key)
private fun JSONObject.list(key: String): List<JSONObject> = getJSONArray(key).let { array ->
    (0 until array.length()).map(array::getJSONObject)
}
private fun obj(vararg entries: Pair<String, Any?>) = JSONObject().apply {
    entries.forEach { (key, value) -> put(key, value ?: JSONObject.NULL) }
}

internal fun encodeLedgerRead(read: FarrowingLedgerRead): JSONObject = obj(
    "version" to read.version, "undoable" to read.undoableId, "aliveAtFinish" to read.aliveAtFinish,
    "bornAtFinish" to read.bornAtFinish, "deaths" to read.deaths.encoded,
    "stock" to JSONArray(read.stock.map { obj("id" to it.id, "tag" to it.earTag,
        "notch" to it.earNotch, "location" to it.locationCode) }),
    "records" to JSONArray(read.records.map { obj("id" to it.id, "kind" to it.kind, "version" to it.version,
        "born" to it.bornDelta, "bornAlive" to it.bornAliveDelta, "alive" to it.aliveDelta,
        "stillborn" to it.stillbornDelta, "mummified" to it.mummifiedDelta, "occurred" to it.occurredAt,
        "recorded" to it.recordedAt, "operator" to it.operatorId, "reversed" to it.reversed,
        "reversalOf" to it.reversalOf, "reason" to it.reason, "deaths" to it.deaths.encoded,
        "photos" to it.photos.encoded, "result" to it.result.encoded) }),
)

internal fun decodeLedgerRead(value: JSONObject): FarrowingLedgerRead = with(value) {
    FarrowingLedgerRead(getInt("version"), optional("undoable"), optionalInt("aliveAtFinish"), optionalInt("bornAtFinish"),
        JsonValueAdapter.validate(getString("deaths")), list("stock").map {
            LogicalPigletLocation(it.optional("id"), it.optional("tag"), it.optional("notch"), it.optional("location"))
        }, list("records").map {
            FarrowingLedgerRecord(it.getString("id"), it.getString("kind"), it.getInt("version"), it.getInt("born"),
                it.getInt("bornAlive"), it.getInt("alive"), it.getInt("stillborn"), it.getInt("mummified"),
                TimestampAdapter.validate(it.getString("occurred")), TimestampAdapter.validate(it.getString("recorded")),
                it.optional("operator"), it.getBoolean("reversed"), it.optional("reversalOf"), it.optional("reason"),
                JsonValueAdapter.validate(it.getString("deaths")), JsonValueAdapter.validate(it.getString("photos")),
                JsonValueAdapter.validate(it.getString("result")))
        })
}
