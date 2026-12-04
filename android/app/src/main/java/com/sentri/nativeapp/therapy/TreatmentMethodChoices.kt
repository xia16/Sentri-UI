package com.sentri.nativeapp.therapy

import java.util.Locale

internal data class TreatmentMethodChoice(val method: TherapyTreatment, val sourceIds: Set<String>) {
    fun selectedId(current: String?): String = current?.takeIf(sourceIds::contains) ?: method.id
}

internal data class TreatmentMethodGroup(val key: List<String>, val method: TherapyTreatment,
    val choices: List<TreatmentMethodChoice>)

/** Repeated parent names are groups; different detail routes must retain their own server identity. */
internal fun treatmentMethodGroups(methods: List<TherapyTreatment>): List<TreatmentMethodGroup> {
    fun key(cn: String, en: String) = listOf(cn, en).map { it.trim().replace(Regex("\\s+"), " ").lowercase(Locale.ROOT) }
    return methods.groupBy { key(it.chinese, it.english) }.map { (group, rows) ->
        TreatmentMethodGroup(group, rows.first(), rows.groupBy { key(it.detailChinese, it.detailEnglish) }.values.map { same ->
            TreatmentMethodChoice(same.first(), same.map { it.id }.toSet())
        })
    }
}

internal fun TherapyTreatment.methodLabel(chinese: Boolean, detail: Boolean = false): String {
    fun local(cn: String, en: String) = if (chinese) cn.trim().ifBlank { en.trim() } else en.trim().ifBlank { cn.trim() }
    return (if (detail) local(detailChinese, detailEnglish) else "").ifBlank { local(this.chinese, english) }
}
