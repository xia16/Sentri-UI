package com.sentri.nativeapp

import android.database.sqlite.SQLiteDatabase
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.pigs.DataScope
import com.sentri.nativeapp.therapy.*
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class HealthMaterialContractTest {
    private val context=InstrumentationRegistry.getInstrumentation().targetContext
    private val scope=DataScope("dev","oauth","user","farm")
    private val at="2026-11-10T01:02:03Z"
    private val cases=(1..2).map { n->PigCondition("case-$n","pig-$n","catalogue",ConditionKind.SYMPTOM,"咳嗽","Cough",ConditionCare.MONITOR,"note-$n",ConditionStatus.ACTIVE,n,at,null,null) }
    @Test fun journalV1UpgradeRetainsOriginalPendingPayloadAndStoresPerCaseErrors() {
        val name="health-migration-${UUID.randomUUID()}.db"
        val request=HealthRequests.editCareMany(cases,ConditionCare.TREAT_IN_PLACE,null,at)
        try {
            SQLiteDatabase.openOrCreateDatabase(context.getDatabasePath(name),null).use { db->
                db.execSQL("CREATE TABLE health_requests (scope TEXT NOT NULL,id TEXT NOT NULL,operation TEXT NOT NULL,pigs TEXT NOT NULL,input TEXT NOT NULL,status TEXT NOT NULL,error TEXT,PRIMARY KEY(scope,id))")
                val key=listOf(scope.environment,scope.oauthId,scope.userId,scope.farmId).joinToString(""){"${it.length}:$it"}
                db.execSQL("INSERT INTO health_requests VALUES (?,?,?,?,?,?,?)",arrayOf(key,request.operationId,request.operation.name,"[\"pig-1\",\"pig-2\"]",request.inputJson,"PENDING",null))
                db.version=1
            }
            HealthOutbox(context,name).use { journal->
                val saved=journal.list(scope).single();assertEquals(request,saved.request);assertTrue(saved.conditionErrors.isEmpty())
                journal.save(scope,SavedHealthRequest(request,HealthRequestStatus.REJECTED,"CONDITION_VERSION_CONFLICT",mapOf("case-2" to "CONDITION_VERSION_CONFLICT")))
            }
            HealthOutbox(context,name).use { journal->
                assertEquals(request,journal.list(scope).single().request)
                assertEquals("CONDITION_VERSION_CONFLICT",journal.list(scope).single().conditionErrors["case-2"])
                assertTrue(journal.list(scope.copy(farmId="other")).isEmpty())
            }
        } finally { context.deleteDatabase(name) }
    }
    @Test fun bulkCareOmittedNoteRetainsEachOriginalAndExplicitEmptyClears() {
        val keep=JSONObject(HealthRequests.editCareMany(cases,ConditionCare.TREAT_IN_PLACE,null,at).inputJson).getJSONArray("items")
        assertEquals(2,keep.length())
        for(i in 0 until keep.length()) { assertFalse(keep.getJSONObject(i).getJSONObject("patch").has("note"));assertEquals(cases[i].version,keep.getJSONObject(i).getInt("expected_version")) }
        val clear=JSONObject(HealthRequests.editCareMany(cases,null,"",at).inputJson).getJSONArray("items").getJSONObject(0).getJSONObject("patch")
        assertFalse(clear.has("care"));assertEquals("",clear.getString("note"))
    }
    @Test fun inventoryCacheKeepsSameBrandLotsAndZeroVersusUnspecifiedWithdrawal() {
        val lots=listOf(
            TherapyLot("lot-a","medicine","Batch A","品牌","Brand","100ml",0,null,"10".toBigDecimal(),"10".toBigDecimal()),
            TherapyLot("lot-b","medicine","Batch B","品牌","Brand","200ml",null,null,"0".toBigDecimal(),"0".toBigDecimal()),
            TherapyLot("expired","medicine","Expired","品牌","Brand",null,7,"2026-01-01T00:00:00Z","5".toBigDecimal(),"5".toBigDecimal()))
        val value=TherapyInventory(listOf(TherapyMaterial(TherapyMedication("medicine","farm","药","Medicine"),"ml",listOf("ml","bottle"))),lots)
        val decoded=MedicineInventoryCodec.decode(MedicineInventoryCodec.encode(value))
        assertEquals(value,decoded);MedicineInventoryCodec.validate("farm",decoded)
        assertEquals(0,decoded.lots[0].withdrawalDays);assertNull(decoded.lots[1].withdrawalDays)
        assertTrue(lots[0].usable());assertTrue(lots[1].usable());assertTrue(lots[1].copy(available="-5".toBigDecimal(),onHand="-5".toBigDecimal()).usable());assertFalse(lots[2].usable())
        assertEquals("Brand",lots[0].label(false));assertEquals("品牌",lots[0].label(true));assertNotEquals(lots[0].detail(true),lots[1].detail(true))
        try { MedicineInventoryCodec.validate("other",decoded);fail() } catch(_:IllegalArgumentException) { }
    }
    @Test fun treatmentFreezesLotTargetsAndAmountsAsOneRequest() {
        val r=HealthRequests.treatment(cases.map { it.pigId },cases.associateBy { it.pigId },PrescriptionTherapyInput("method","medicine",null,"2.5".toBigDecimal(),"ml",at),at,
            lotId="lot-b",targetDoses=listOf(HealthTargetDose("pig-2","3.125".toBigDecimal(),"ml")))
        val body=JSONObject(r.inputJson)
        assertEquals("lot-b",body.getString("inventory_lot_id"));assertEquals("3.125",body.getJSONArray("target_doses").getJSONObject(0).getString("dosage"))
        assertEquals("case-2",body.getJSONArray("targets").getJSONObject(1).getString("condition_id"))
        assertEquals(1,body.getJSONObject("therapy").getInt("times"));assertTrue(body.getBoolean("execute_immediately"))
    }
    @Test fun classifiedEnglishNameAndZeroBalanceBrandFreezeOnlySuppliedFields() {
        val category=ConditionCategory(ConditionKind.SYMPTOM,"常见症状","General")
        val r=HealthRequests.catalogue(null,category.kind,"","Shivering","farm",false,at,category)
        val body=JSONObject(r.inputJson)
        assertTrue(body.isNull("name_cn"));assertEquals("Shivering",body.getString("name_en"))
        assertEquals("General",body.getString("category_en"));assertEquals("常见症状",body.getString("category_cn"))
        val brand=HealthRequests.brand("medicine","","English brand",0,at)
        val input=JSONObject(brand.inputJson)
        assertFalse(input.has("brand_cn"));assertFalse(input.has("quantity"));assertFalse(input.has("location"));assertFalse(input.has("receive_unit"))
        assertEquals(0,input.getInt("withdrawal_days"))
        val name="health-brand-journal-${UUID.randomUUID()}.db"
        try {
            HealthOutbox(context,name).use { it.save(scope,SavedHealthRequest(brand,HealthRequestStatus.ACCEPTED,resultId="server-lot")) }
            HealthOutbox(context,name).use { assertEquals("server-lot",it.list(scope).single().resultId);assertEquals(brand,it.list(scope).single().request) }
        } finally { context.deleteDatabase(name) }
        try { HealthRequests.catalogue(null,category.kind,"","Shivering","farm",false,at);fail() } catch(_:IllegalArgumentException) { }
    }

}
