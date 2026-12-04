package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.util.concurrent.TimeUnit

/** Opt-in schema metadata capture. Credentials stay inside the existing dev app process. No business writes. */
class LiveHealthContractTest {
    @Test fun readDevelopmentConditionsAndTreatment(): Unit = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveHealthRead") == "true")
        val c = (InstrumentationRegistry.getInstrumentation().targetContext.applicationContext as SentriApplication).container
        assertEquals("dev", c.config.environment)
        val lease = c.scopeGate.lease(c.farms.account())
        val executor = com.sentri.nativeapp.network.GraphqlExecutor(c.graphql, c.auth) { c.language.current().tag }
        val sample = executor.query(com.sentri.nativeapp.graphql.NativeHealthPigSampleQuery(lease.scope.farmId))
        val pigs = (sample.pigs.map { it.id } + sample.conditions.map { it.id } + sample.tasks.mapNotNull { it.target_id }).distinct()
        assertTrue("Need existing pigs for the read-only contract check", pigs.isNotEmpty())
        val data = c.health.load(lease, pigs)
        assertEquals(pigs.toSet(), data.pigs.map { it.pigId }.toSet())
        val profile = c.pigProfiles.detail(lease, pigs.first())
        assertEquals(com.sentri.nativeapp.pigs.DataSource.NETWORK, profile.source)
        assertNotNull("Profile query must load the new conditions relation", profile.value?.conditions)
        val report=JSONObject().put("pigs",data.pigs.size).put("conditions",data.pigs.sumOf { it.conditions.size })
            .put("tasks",data.pigs.sumOf { it.tasks.size }).put("standaloneTasks",data.pigs.sumOf { it.tasks.count { task->task.prescriptionId==null } })
            .put("tasksMissingActualDose",data.pigs.sumOf { it.tasks.count { task->task.dosage==null||task.unit.isNullOrBlank() } })
            .put("tasksMissingLotSnapshot",data.pigs.sumOf { it.tasks.count { task->task.lotName.isNullOrBlank() } })
            .put("pigsInWithdrawal",data.pigs.count { it.withdrawal?.status=="ACTIVE" }).put("catalogue",data.catalogue.size)
        File(InstrumentationRegistry.getInstrumentation().targetContext.cacheDir,"health-read-summary.json").writeText(report.toString(2))
        android.util.Log.i("SentriHealthContract", "healthRead pigs=${data.pigs.size} conditions=${data.pigs.sumOf { it.conditions.size }} tasks=${data.pigs.sumOf { it.tasks.size }} standaloneTasks=${data.pigs.sumOf { it.tasks.count { task -> task.prescriptionId == null } }} catalogue=${data.catalogue.size} sources=${data.catalogue.map { it.source }.distinct().sorted()}")
    }

    @Test fun captureDevelopmentHealthSchema() = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveHealthContract") == "true")
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val c = (context.applicationContext as SentriApplication).container
        assertEquals("dev", c.config.environment)
        assertNotNull("An existing dev farm session is required", c.auth.session.value?.farmId)
        val revision = c.auth.contextRevision
        val token = c.auth.token(revision)
        val query = InstrumentationRegistry.getInstrumentation().context.assets.open("health-introspection.graphql").bufferedReader().use { it.readText() }
        val metadata = withContext(Dispatchers.IO) {
            val client = OkHttpClient.Builder().callTimeout(60, TimeUnit.SECONDS).build()
            try {
                val request = Request.Builder().url(c.config.graphqlUrl)
                    .header("Authorization", "Bearer $token")
                    .post(JSONObject().put("query", query).toString().toRequestBody("application/json".toMediaType())).build()
                client.newCall(request).execute().use { response ->
                    assertTrue("Schema HTTP request failed", response.isSuccessful)
                    JSONObject(requireNotNull(response.body).string())
                }
            } finally { client.connectionPool.evictAll(); client.dispatcher.executorService.shutdown() }
        }
        assertEquals("Session changed during metadata read", revision, c.auth.contextRevision)
        assertFalse("Introspection returned GraphQL errors", metadata.has("errors"))
        val types = metadata.getJSONObject("data").getJSONObject("__schema").getJSONArray("types")
        File(context.cacheDir, "health-schema.json").writeText(metadata.toString())
        val names = (0 until types.length()).map { types.getJSONObject(it).getString("name") }.toSet()
        listOf("farm_view_pig_condition", "farm_view_therapy", "farm_view_therapy_task").forEach {
            android.util.Log.i("SentriHealthContract", "$it=${it in names}")
        }
        assertTrue("No schema metadata returned", names.isNotEmpty())
    }
}
