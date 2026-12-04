package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.util.concurrent.TimeUnit

/** Explicitly opted-in dev reads. Never creates a material, receipt, treatment or inventory ledger. */
class LiveMedicineInventoryContractTest {
    @Test fun readMaterialBrandsLotsAndTreatmentMethods(): Unit = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveMedicineInventory") == "true")
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val c = (context.applicationContext as SentriApplication).container
        assertEquals("dev", c.config.environment)
        val lease = c.scopeGate.lease(c.farms.account())
        val revision = c.auth.contextRevision
        val token = c.auth.token(revision)
        val query = InstrumentationRegistry.getInstrumentation().context.assets.open("medicine-inventory-read.graphql")
            .bufferedReader().use { it.readText() }
        val result = withContext(Dispatchers.IO) {
            val client = OkHttpClient.Builder().callTimeout(45, TimeUnit.SECONDS).build()
            try {
                val body = JSONObject().put("query", query).put("variables", JSONObject().put("farm", lease.scope.farmId))
                val request = Request.Builder().url(c.config.graphqlUrl).header("Authorization", "Bearer $token")
                    .post(body.toString().toRequestBody("application/json".toMediaType())).build()
                client.newCall(request).execute().use { response ->
                    assertTrue("Read-only inventory HTTP request failed", response.isSuccessful)
                    JSONObject(requireNotNull(response.body).string())
                }
            } finally { client.connectionPool.evictAll(); client.dispatcher.executorService.shutdown() }
        }
        c.scopeGate.check(lease)
        assertEquals(revision, c.auth.contextRevision)
        assertFalse("Inventory query returned GraphQL errors", result.has("errors"))
        val data = result.getJSONObject("data")
        fun rows(key: String): List<JSONObject> = data.getJSONArray(key).let { a -> (0 until a.length()).map(a::getJSONObject) }
        val materials = rows("materials")
        val lots = rows("lots")
        val executor = com.sentri.nativeapp.network.GraphqlExecutor(c.graphql, c.auth) { c.language.current().tag }
        val inventory = com.sentri.nativeapp.therapy.GraphqlTherapyReads(executor, c.scopeGate::check).inventory(lease)
        assertEquals(materials.count { it.getString("status") == "ACTIVE" }, inventory.materials.size)
        val mainLots=lots.filter{it.getString("inventory_id")=="MAIN"}
        assertEquals(mainLots.map{it.getString("lot_id")}.toSet(),inventory.lots.map{it.id}.toSet())
        val methods = rows("methods")
        val methodGroups = methods.groupBy { it.getString("name_cn") to it.getString("name_en") }
        fun inputFields(key: String): List<String> = data.optJSONObject(key)?.getJSONArray("inputFields")?.let { a ->
            (0 until a.length()).map { a.getJSONObject(it).getString("name") }
        }.orEmpty()
        val medicineLots=inventory.lots.filter { lot->inventory.materials.any { it.medicine.id==lot.materialId } }
        val report = JSONObject().put("materials", materials.size).put("activeMaterials", inventory.materials.size)
            .put("mainLots",mainLots.size).put("lots", lots.size).put("brandedLots", lots.count { !it.isNull("brand_name_zh") || !it.isNull("brand_name_en") })
            .put("usableLots", inventory.lots.count { it.usable() })
            .put("medicineLots", medicineLots.size).put("usableMedicineLots",medicineLots.count { it.usable() })
            .put("materialsWithMultipleLots", inventory.lots.groupBy { it.materialId }.values.count { it.size > 1 })
            .put("lotsWithWithdrawalDays", inventory.lots.count { it.withdrawalDays != null })
            .put("unitConfigurations", JSONArray(inventory.materials.map { JSONObject().put("name",it.medicine.chinese).put("base",it.baseUnit).put("units",JSONArray(it.units)) }))
            .put("methods", methods.size).put("methodGroups", methodGroups.size)
            .put("methodGroupSizes", JSONArray(methodGroups.map { (name, values) -> JSONObject()
                .put("cn", name.first).put("en", name.second).put("count", values.size)
                .put("detailOptions", JSONArray(values.map { it.getString("detail_en") })) }))
            .put("materialInputFields", JSONArray(inputFields("materialInput")))
            .put("receiveInputFields", JSONArray(inputFields("receiveInput")))
            .put("createTherapyInputFields", JSONArray(inputFields("createTherapyInput")))
        File(context.cacheDir,"medicine-inventory-contract.json").writeText(report.toString(2))
        println("LIVE_MEDICINE_INVENTORY_READ_OK materials=${materials.size} lots=${lots.size} usableLots=${inventory.lots.count { it.usable() }} methods=${methods.size} methodGroups=${methodGroups.size}")
    }
}
