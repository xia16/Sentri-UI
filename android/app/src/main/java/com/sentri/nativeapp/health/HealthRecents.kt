package com.sentri.nativeapp.health

import org.json.JSONObject

/** Outbox is already isolated by account, environment and farm. Only accepted recording becomes recent. */
internal fun recentHealthConditions(requests: List<SavedHealthRequest>, catalogue: List<ConditionCatalogueItem>): List<ConditionCatalogueItem> {
    val available=catalogue.filter { it.active }.associateBy { "${it.kind.name}:${it.id}" }
    return requests.asReversed().asSequence()
        .filter { it.status==HealthRequestStatus.ACCEPTED && it.request.operation==HealthOperation.RECORD }
        .flatMap { saved ->
            runCatching {
                val items=JSONObject(saved.request.inputJson).getJSONArray("conditions")
                (0 until items.length()).map { index -> items.getJSONObject(index).let { "${it.getString("catalogue_kind")}:${it.getString("catalogue_id")}" } }
            }.getOrDefault(emptyList()).asSequence()
        }.distinct().mapNotNull(available::get).take(3).toList()
}

/** Successful treatments on this device, newest first; IDs must still exist in the current farm. */
internal fun recentHealthMedicineIds(requests: List<SavedHealthRequest>, availableIds: Set<String>): List<String> =
    requests.asReversed().asSequence()
        .filter { it.status == HealthRequestStatus.ACCEPTED && it.request.operation == HealthOperation.CREATE_THERAPY }
        .mapNotNull { saved -> runCatching {
            JSONObject(saved.request.inputJson).getJSONObject("therapy").getString("medication_id")
        }.getOrNull() }
        .filter(availableIds::contains).distinct().take(3).toList()

internal fun recentHealthLotIds(requests: List<SavedHealthRequest>, materialId: String): List<String> =
    requests.asReversed().asSequence().filter { it.status == HealthRequestStatus.ACCEPTED && it.request.operation == HealthOperation.CREATE_THERAPY }
        .mapNotNull { saved -> runCatching { JSONObject(saved.request.inputJson).let { input ->
            if (input.getJSONObject("therapy").getString("medication_id") == materialId) input.optString("inventory_lot_id").takeIf(String::isNotBlank) else null
        } }.getOrNull() }.distinct().take(3).toList()
