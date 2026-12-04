package com.sentri.nativeapp

import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.pigs.*
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class HealthProfileIntegrationTest {
    private val f = PigProfileFixture
    private val condition = PigCondition("case", f.pig.id, "cough", ConditionKind.SYMPTOM, "咳嗽", "Cough", ConditionCare.MONITOR,
        "check again", ConditionStatus.ACTIVE, 4, f.at, null, null, "Keeper", "Supervisor")
    @Test fun newConditionFactsSurviveSnapshotAndOldUnknownDoesNotBecomeEmpty() {
        val profile = f.pig.copy(conditions = listOf(condition))
        val encoded = PigProfileCodec.encodeDetail(profile)
        assertEquals(profile, PigProfileCodec.decodeDetail(encoded))
        val old = JSONObject(encoded).apply { getJSONObject("value").remove("conditions") }
        assertNull(PigProfileCodec.decodeDetail(old.toString())?.conditions)
        val olderCondition = JSONObject(encoded).apply {
            getJSONObject("value").getJSONArray("conditions").getJSONObject(0).apply { remove("recordedBy"); remove("closedBy") }
        }
        assertNull(PigProfileCodec.decodeDetail(olderCondition.toString())?.conditions?.single()?.recordedBy)
        val empty = profile.copy(conditions = emptyList())
        assertEquals(emptyList<PigCondition>(), PigProfileCodec.decodeDetail(PigProfileCodec.encodeDetail(empty))?.conditions)
    }
}
