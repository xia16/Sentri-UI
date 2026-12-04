package com.sentri.nativeapp.therapy

import org.json.JSONArray
import org.json.JSONObject
import java.math.BigDecimal

/** Medicine identity is material_id. Brand selection retains lot_id even when names are identical. */
data class TherapyMaterial(val medicine: TherapyMedication, val baseUnit: String, val units: List<String>)
data class TherapyLot(val id: String, val materialId: String, val displayName: String,
    val brandCn: String?, val brandEn: String?, val specification: String?, val withdrawalDays: Int?,
    val expiryDate: String?, val available: BigDecimal, val onHand: BigDecimal) {
    fun label(chinese: Boolean): String {
        val brand = (if (chinese) brandCn?.ifBlank { brandEn } else brandEn?.ifBlank { brandCn }).orEmpty()
        return brand.ifBlank { displayName }.ifBlank { id }
    }
    fun detail(chinese: Boolean): String? = listOfNotNull(specification?.takeIf(String::isNotBlank),
        displayName.takeIf { it.isNotBlank() && it != id && it != label(chinese) && it != specification })
        .distinct().joinToString(" · ").takeIf(String::isNotBlank)
    // Specified-lot therapy may overdraw; only expiry excludes a known lot from new selection.
    fun usable(atMillis: Long = System.currentTimeMillis()): Boolean = (expiryDate == null || com.sentri.nativeapp.network.TimestampInstant.seconds(expiryDate) > BigDecimal.valueOf(atMillis).movePointLeft(3))
}
data class TherapyInventory(val materials: List<TherapyMaterial>, val lots: List<TherapyLot>)

/** A separate cache identity prevents the old medication-only catalogue from masquerading as Inventory. */
internal object MedicineInventoryCodec {
    fun encode(value: TherapyInventory): String = JSONObject().put("format", 1)
        .put("materials", JSONArray(value.materials.map { m -> JSONObject().put("id", m.medicine.id)
            .put("farm", m.medicine.farmId).put("cn", m.medicine.chinese).put("en", m.medicine.english)
            .put("base", m.baseUnit).put("units", JSONArray(m.units)) }))
        .put("lots", JSONArray(value.lots.map { l -> JSONObject().put("id", l.id).put("material", l.materialId)
            .put("name", l.displayName).put("cn", l.brandCn ?: JSONObject.NULL).put("en", l.brandEn ?: JSONObject.NULL)
            .put("spec", l.specification ?: JSONObject.NULL).put("days", l.withdrawalDays ?: JSONObject.NULL)
            .put("expiry", l.expiryDate ?: JSONObject.NULL).put("available", l.available.toPlainString()).put("onHand", l.onHand.toPlainString()) })).toString()
    fun decode(text: String): TherapyInventory {
        val v = JSONObject(text); require(v.getInt("format") == 1)
        fun rows(key: String) = v.getJSONArray(key).let { a -> (0 until a.length()).map(a::getJSONObject) }
        fun JSONObject.nullText(key: String) = if (isNull(key)) null else getString(key)
        return TherapyInventory(rows("materials").map { m -> TherapyMaterial(
            TherapyMedication(m.getString("id"), m.getString("farm"), m.getString("cn"), m.getString("en")),
            m.getString("base"), m.getJSONArray("units").let { a -> (0 until a.length()).map(a::getString) }) },
            rows("lots").map { l -> TherapyLot(l.getString("id"), l.getString("material"), l.getString("name"),
                l.nullText("cn"), l.nullText("en"), l.nullText("spec"), if (l.isNull("days")) null else l.getInt("days"),
                l.nullText("expiry"), l.getString("available").toBigDecimal(), l.getString("onHand").toBigDecimal()) })
    }
    fun validate(farm: String, value: TherapyInventory) {
        TherapyReadValidation.medications(farm, value.materials.map { it.medicine })
        require(value.materials.all { it.baseUnit.isNotBlank() && it.baseUnit in it.units && it.units.distinct().size == it.units.size })
        require(value.lots.map { it.id }.distinct().size == value.lots.size)
        require(value.lots.all { it.id.isNotBlank() && it.materialId.isNotBlank() && (it.withdrawalDays == null || it.withdrawalDays >= 0) })
    }
}
