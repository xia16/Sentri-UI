package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.apollographql.apollo.ApolloClient
import com.apollographql.apollo.network.okHttpClient
import com.sentri.nativeapp.auth.*
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.therapy.PrescriptionTherapyInput
import kotlinx.coroutines.runBlocking
import okhttp3.mockwebserver.*
import okhttp3.OkHttpClient
import okhttp3.tls.HandshakeCertificates
import okhttp3.tls.HeldCertificate
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

/** Isolated SQLite + MockWebServer. Never uses or changes the installed dev account or real livestock. */
class HealthContractTest {
    private val context = InstrumentationRegistry.getInstrumentation().targetContext
    private val lease = ScopeLease(DataScope("dev", "oauth", "user", "farm"), 0)
    private val at = "2026-11-09T01:02:03.123456+08:00"
    private val entry = ConditionCatalogueItem("catalogue", "farm", ConditionKind.SYMPTOM, "咳嗽", "Cough", "", "", "FARM", true, 2)
    private val condition = PigCondition("condition", "pig", entry.id, entry.kind, entry.nameCn, entry.nameEn,
        ConditionCare.MONITOR, "original", ConditionStatus.ACTIVE, 5, at, null, null)
    private val task = HealthTask("task", "therapy", "pig", condition.id, null, 3, 5, "InProgress", false, null, at, "药", "Medicine", "2.5".toBigDecimal(), "mL")
    private fun client(server: MockWebServer): ApolloClient {
        val certificate = HeldCertificate.Builder().addSubjectAlternativeName("localhost").build()
        val serverCertificates = HandshakeCertificates.Builder().heldCertificate(certificate).build()
        val trust = HandshakeCertificates.Builder().addTrustedCertificate(certificate.certificate).build()
        server.useHttps(serverCertificates.sslSocketFactory(), false)
        return ApolloClient.Builder().serverUrl(server.url("/graphql").toString())
            .okHttpClient(OkHttpClient.Builder().sslSocketFactory(trust.sslSocketFactory(), trust.trustManager).build()).build()
    }
    private fun auth() = AuthRepository(object : SessionStore {
        private var value: Session? = Session("{}", "test-token", Long.MAX_VALUE, "oauth", "farm")
        override fun readSession() = value
        override fun saveSession(session: Session?) { value = session }
        override fun readPendingLogin(): LoginRequest? = null
        override fun savePendingLogin(request: LoginRequest?) { }
    }, object : AuthGateway {
        override suspend fun beginLogin(forcePrompt: Boolean): LoginRequest = error("unused")
        override suspend fun exchange(request: LoginRequest, callbackUrl: String): Session = error("unused")
        override suspend fun refresh(session: Session): Session = error("unused")
        override fun logoutUrl(session: Session): String? = null
    })
    private fun result(server: MockWebServer, field: String, request: HealthRequest, items: String = """[{"condition_id":"condition","pig_id":"pig","result":"UPDATED","version":6}]""") {
        server.enqueue(MockResponse().setHeader("Content-Type", "application/json").setBody("""{"data":{"biosafety":{"$field":{"success":true,"client_operation_id":"${request.operationId}","error_code":null,"items":$items}}}}"""))
    }
    private fun wire(server: MockWebServer): JSONObject {
        val request = requireNotNull(server.takeRequest(5, java.util.concurrent.TimeUnit.SECONDS))
        assertNull(request.getHeader("x-hasura-admin-secret")); assertNull(request.getHeader("x-hasura-farm-id"))
        return JSONObject(request.body.readUtf8()).getJSONObject("variables").getJSONObject("input")
    }
    @Test fun editKeepsIdAndResolveDoesNotTerminateTreatmentOrReturnStock() = runBlocking {
        val name = "health-test-${UUID.randomUUID()}.db"
        val server = MockWebServer()
        val client = client(server)
        try { HealthOutbox(context, name).use { journal ->
            val service = GraphqlHealthService(GraphqlExecutor(client, auth()), journal, {})
            val correction = HealthRequests.edit(condition, entry.copy(id = "corrected"), ConditionCare.TREAT_IN_PLACE, "new", at)
            result(server, "edit_condition", correction)
            assertEquals(HealthRequestStatus.ACCEPTED, service.submit(lease, correction).status)
            val edit = wire(server)
            assertEquals(condition.id, edit.getString("condition_id")); assertEquals(5, edit.getInt("expected_version"))
            assertEquals("corrected", edit.getJSONObject("patch").getJSONObject("catalogue_ref").getString("id"))
            val careRequest = HealthRequests.editCare(condition, ConditionCare.MOVE_TO_HOSPITAL_PEN, "", at)
            result(server, "edit_condition", careRequest)
            assertEquals(HealthRequestStatus.ACCEPTED, service.submit(lease, careRequest).status)
            val care = wire(server)
            assertEquals(condition.id, care.getString("condition_id"))
            assertFalse(care.getJSONObject("patch").has("catalogue_ref"))
            assertEquals("", care.getJSONObject("patch").getString("note"))
            for (outcome in listOf(ConditionStatus.RECOVERED, ConditionStatus.ENTERED_IN_ERROR)) {
                val request = HealthRequests.resolve(listOf(condition), outcome, "closed", at)
                result(server, "resolve_conditions", request)
                service.submit(lease, request)
                assertEquals(outcome.name, wire(server).getString("outcome"))
            }
            assertEquals("Only two edits and two resolve requests; no termination/stock writes", 4, server.requestCount)
            assertTrue(task.executable)
        } } finally { client.close(); server.shutdown(); context.deleteDatabase(name) }
    }
    @Test fun completionUsesTaskRoundWithoutPrescriptionAndRetryAfterReopenReusesAllInput() = runBlocking {
        val name = "health-test-${UUID.randomUUID()}.db"
        val server = MockWebServer()
        val client = client(server)
        val request = HealthRequests.complete(task, at)
        try {
            HealthOutbox(context, name).use { journal ->
                server.enqueue(MockResponse().setResponseCode(503))
                try { GraphqlHealthService(GraphqlExecutor(client, auth()), journal, {}).submit(lease, request); fail() } catch (_: ApiFailure.Network) { }
                assertEquals(HealthRequestStatus.PENDING, journal.list(lease.scope).single().status)
            }
            val first = wire(server)
            assertEquals(3, first.getJSONArray("rounds").getJSONObject(0).getInt("expected_round"))
            assertFalse(first.has("prescription_id")); assertEquals(at, first.getString("completed_at"))
            HealthOutbox(context, name).use { restored ->
                val saved = restored.list(lease.scope).single().request
                assertEquals(request, saved)
                server.enqueue(MockResponse().setHeader("Content-Type", "application/json").setBody("""{"data":{"rows":[]}}"""))
                server.enqueue(MockResponse().setHeader("Content-Type", "application/json").setBody("""{"data":{"biosafety":{"complete_therapy_target":{"status":"SUCCESS","recordId":"task","errors":[]}}}}"""))
                val service = GraphqlHealthService(GraphqlExecutor(client, auth()), restored, {})
                assertEquals(HealthRequestStatus.ACCEPTED, service.submit(lease, saved).status)
                val confirmation = JSONObject(requireNotNull(server.takeRequest()).body.readUtf8())
                assertEquals(request.operationId, confirmation.getJSONObject("variables").getString("operationId"))
                assertEquals(first.toString(), wire(server).toString())
                service.submit(lease, saved)
                assertEquals("Accepted request must never be sent again", 3, server.requestCount)
                assertTrue(restored.list(lease.scope.copy(farmId = "other")).isEmpty())
                try { restored.save(lease.scope, SavedHealthRequest(saved.copy(inputJson = "{}"), HealthRequestStatus.PENDING)); fail() } catch (_: IllegalArgumentException) { }
            }
        } finally { client.close(); server.shutdown(); context.deleteDatabase(name) }
    }
    @Test fun immediateTreatmentLinksStableConditionAndCatalogueNeverDeletesBuiltins() {
        val therapy = PrescriptionTherapyInput("method", "medicine", null, "0.123456789".toBigDecimal(), "mL", at, 8, 10)
        val input = JSONObject(HealthRequests.treatment("pig", condition, therapy, at).inputJson)
        assertTrue(input.getBoolean("execute_immediately")); assertEquals(1, input.getJSONObject("therapy").getInt("times"))
        assertEquals(condition.id, input.getJSONArray("targets").getJSONObject(0).getString("condition_id"))
        assertEquals("0.123456789", input.getJSONObject("therapy").getString("dosage"))
        assertFalse(input.has("prescription_id"))
        val builtin = entry.copy(farmId = null, source = "BUILTIN")
        assertFalse(builtin.editable("farm"))
        try { HealthRequests.catalogue(builtin, builtin.kind, "changed", "changed", "farm", true, at); fail() } catch (_: IllegalArgumentException) { }
        val careOnly = HealthRequests.edit(condition, entry.copy(active = false), ConditionCare.MONITOR, "keep", at)
        assertFalse("Care on an existing archived catalogue item must not reassign the catalogue", JSONObject(careOnly.inputJson).getJSONObject("patch").has("catalogue_ref"))
        val archive = HealthRequests.catalogue(entry, entry.kind, "", "", "farm", true, at)
        assertEquals(HealthOperation.ARCHIVE_CATALOGUE, archive.operation)
        assertEquals(entry.version, JSONObject(archive.inputJson).getInt("expected_version"))
    }
    @Test fun brandRegistrationOmitsStockAndLostResponseOnlyQueriesOriginalReceipt() = runBlocking {
        val name="brand-contract-${UUID.randomUUID()}.db"
        val server=MockWebServer();val client=client(server)
        val request=HealthRequests.brand("medicine","","English only",null,at)
        try {
            HealthOutbox(context,name).use { journal ->
                server.enqueue(MockResponse().setBody("""{"data":{"inventory":{"receiveInventory":{"success":true,"errors":[],"lotIds":["lot"]}}}}"""))
                val service=GraphqlHealthService(GraphqlExecutor(client,auth()),journal,{})
                val result=service.submit(lease,request)
                assertEquals("lot",result.resultId)
                val wire=JSONObject(server.takeRequest().body.readUtf8()).getJSONObject("variables")
                val line=wire.getJSONObject("line")
                assertEquals(request.operationId,line.getString("operationLineId"))
                assertEquals("English only",line.getString("brandNameEn"));assertFalse(line.has("brandNameZh"))
                listOf("quantity","receiveUnit","location","withdrawalPeriodDays").forEach { assertFalse(line.has(it)) }
                assertEquals(at,wire.getString("at"))
            }
            context.deleteDatabase(name)
            HealthOutbox(context,name).use { journal ->
                journal.save(lease.scope,SavedHealthRequest(request,HealthRequestStatus.PENDING))
                val service=GraphqlHealthService(GraphqlExecutor(client,auth()),journal,{})
                server.enqueue(MockResponse().setBody("""{"data":{"rows":[]}}"""))
                assertEquals(HealthRequestStatus.PENDING,service.submit(lease,request).status)
                val unconfirmed=JSONObject(server.takeRequest().body.readUtf8())
                assertTrue(unconfirmed.getString("query").startsWith("query "))
                assertEquals(request.operationId,unconfirmed.getJSONObject("variables").getString("lineId"))
                server.enqueue(MockResponse().setBody("""{"data":{"rows":[{"farm_id":"farm","inventory_id":"MAIN","material_id":"medicine","receipt_line_id":"${request.operationId}","lot_id":"lot","input_quantity":0}]}}"""))
                assertEquals("lot",service.submit(lease,request).resultId)
                assertTrue(JSONObject(server.takeRequest().body.readUtf8()).getString("query").startsWith("query "))
                assertEquals(3,server.requestCount)
            }
        } finally { client.close();server.shutdown();context.deleteDatabase(name) }
    }

}
