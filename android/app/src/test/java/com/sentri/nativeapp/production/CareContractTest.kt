package com.sentri.nativeapp.production

import com.apollographql.apollo.ApolloClient
import com.sentri.nativeapp.auth.*
import com.sentri.nativeapp.graphql.*
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.*
import org.junit.After
import org.junit.Assert.*
import org.junit.Test
import java.math.BigDecimal

class CareContractTest {
    private val server = MockWebServer()
    private val client = ApolloClient.Builder().serverUrl(server.url("/graphql").toString()).build()
    private val auth = AuthRepository(MemorySessionStore(validSession()), FakeAuthGateway()) { 0 }
    private val executor = GraphqlExecutor(client, auth) { "en" }
    private val lease = ScopeLease(DataScope("dev", "test-user", "user", "farm"), 0)
    private val at = "2026-10-09T09:00:00.123456789+08:00"
    private val weight = BigDecimal("123456789.12345678900")
    private fun enqueue(body: String) = server.enqueue(MockResponse().setHeader("Content-Type", "application/json").setBody(body))
    private fun success(field: String) = enqueue("""{"data":{"production":{"$field":{"status":"SUCCESS","errors":[],"record":null}}}}""")
    private fun body(): String = server.takeRequest().let { assertEquals("en", it.getHeader("sentri-language")); assertNull(it.getHeader("Idempotency-Key")); it.body.readUtf8() }
    private fun task(type: String, field: String, result: String) = """{"data":{"tasks":[{"id":"task","batch_id":"batch","status":"RUNNING","task_type":"$type","batch":{"farm_id":"farm","line":{"farm_id":"farm"}},"pigs":[{"pig_id":"sow","disabled":false,"pig":{"id":"sow","farm_id":"farm","ear_tag":"SowTag","ear_notch":null,"lifecycle_status":"ACTIVE","exit_date":null,"location_code":"z.u.p","location":{"unit_id":"unit","unit_location":"z.u","pen_location":"z.u.p"}},"$field":$result}]}]}}"""
    private val identity = """{"task_id":"task","pig_id":"sow","piglet_seq":1,"birth_weight":123456789.12345678900,"ear_tag":"TagCase:A","ear_notch":null,"sex":"FEMALE"}"""
    private val farrowingResult = """{"task_id":"task","pig_id":"sow","status":"FARROWING","is_disabled":false,"adopt_count":1,"foster_count":0,"no_identity_count":2,"first_farrowing_at":"$at","last_farrowing_at":"$at","mating_at":null,"mating_by":null,"re_check_at":null,"operator_id":"operator","identity_piglets":[$identity],"piglet_statistic":[{"task_id":"task","pig_id":"sow","piglet_type":"HEALTHY","count":3}],"records":[{"task_id":"task","pig_id":"sow","id":7,"alive_count":3,"dead_count":0,"submitted_at":"$at","operator_id":"operator"}]}"""
    private fun enqueueLegacyFarrowing(body: String) {
        enqueue("""{"errors":[{"message":"field 'born_alive_count' not found in type: 'farm_view_task_farrowing_pig'","extensions":{"code":"validation-failed"}}]}""")
        enqueue(body)
    }
    private val ledgerResult = """{"task_id":"task","pig_id":"sow","status":"COMPLETED","is_disabled":false,"adopt_count":1,"foster_count":0,"no_identity_count":7,"first_farrowing_at":"$at","finished_at":"$at","mating_at":null,"mating_by":null,"re_check_at":null,"operator_id":"operator","identity_piglets":[$identity],"born_alive_count":10,"born_count":12,"alive_count":8,"stillborn_count":1,"mummified_count":1,"assisted":false,"weak_at_finish":1,"deformed_at_finish":null,"litter_weight_at_finish_kg":12.6,"record_version":2,"undoable_record_id":null,"alive_at_finish":9,"born_at_finish":12,"death_counts":{"crushed":2},"logical_piglets":[],"records":[]}"""
    private val pigletResult = """{"task_id":"task","pig_id":"sow","is_disabled":false,"is_farrowed":true,"adopt_count":1,"foster_count":0,"no_identity_count":2,"female_count":2,"male_count":1,"litter_number":3,"last_farrowing_at":"$at","total_weight":123456789.12345678900,"items":{"fraction":0.1234567890123456789},"identity_piglets":[$identity],"todo_items":[{"task_id":"task","pig_id":"sow","item_type":"LIGAMENT_CUTTING","plan_days":0,"completed_at":"$at","operator_id":"operator"}]}"""
    @After fun close() { client.close(); server.shutdown() }
    @Test fun `farrowing visit and finish send separate operation shapes`() = runTest {
        val api = FarrowingLedgerApi(executor) {}
        val key = LedgerWriteKey("task", "sow", "operation", 2, at)
        // Reject deliberately before receipt decoding; verify the submitted payload.
        fun refuse() = enqueue("""{"data":{"production":{"submit_farrowing_piglet":{"status":"FAILURE","errors":[{"err_msg":"test"}],"record":null}}}}""")
        for (finish in listOf(false, true)) {
            refuse()
            try {
                api.submit(lease, key, if (finish) null else com.sentri.nativeapp.farrowing.FarrowingVisitDraft(2),
                    if (finish) com.sentri.nativeapp.farrowing.FarrowingFinishDetails(1, 0, true, BigDecimal("12.6")) else null)
                fail()
            } catch (_: LedgerRejected) { }
            val sent = server.takeRequest().body.readUtf8()
            assertTrue(sent.contains("\"is_completed\":$finish"))
            assertTrue(sent.contains("\"expected_version\":2"))
            assertTrue(sent.contains("\"client_operation_id\":\"operation\""))
            if (finish) {
                assertTrue(sent.contains("\"counts\":null"))
                assertTrue(sent.contains("\"assisted\":true"))
            } else {
                assertTrue(sent.contains("\"born_alive\":2"))
                assertTrue(sent.contains("\"finish\":null"))
            }
        }
    }
    @Test fun `piglet item and information inputs preserve selections identity and decimal wire strings`() = runTest {
        success("submit_piglet_handling_item")
        executor.mutation(NativeSubmitPigletHandlingItemMutation(SubmitPigletItemsInput("task", "sow", listOf(PigletHandlingItem.TEETH_CLIPPING, PigletHandlingItem.LIGAMENT_CUTTING), at).graphql()))
        assertTrue(body().contains("\"items\":[\"TEETH_CLIPPING\",\"LIGAMENT_CUTTING\"]"))
        val input = SubmitPigletInfoInput("task", "sow", 2, 1, listOf(IdentityPigletInput(weight, "TagCase:A", null, false, PigletSex.FEMALE)), weight, null, "reason", null)
        success("submit_piglet_info"); executor.mutation(NativeSubmitPigletInfoMutation(input.graphql()))
        val sent = body(); assertTrue(sent.contains("\"birth_weight\":\"123456789.12345678900\"")); assertTrue(sent.contains("\"total_weight\":\"123456789.12345678900\""))
        assertTrue(sent.contains("\"is_breeder\":false")); assertTrue(sent.contains("TagCase:A")); assertTrue(sent.contains("\"increase_reason\":null"))
        success("submit_piglet_info"); executor.mutation(NativeSubmitPigletInfoMutation(input.copy(identities = emptyList()).graphql()))
        assertTrue(body().contains("\"identity_piglets\":null"))
    }
    @Test fun `weight mutation keeps exact decimal and business refusal`() = runTest {
        enqueue("""{"data":{"production":{"submit_piglet_total_weight":{"status":"FAILURE","errors":[{"err_msg":"invalid_count"}]}}}}""")
        val result = executor.mutation(NativeSubmitPigletTotalWeightMutation(SubmitPigletWeightInput("task", "sow", weight, at).graphql())).production.submit_piglet_total_weight
        assertEquals("invalid_count", result.errors.single().err_msg)
        val sent = body(); assertTrue(sent.contains("\"total_weight\":\"123456789.12345678900\"")); assertTrue(sent.contains(at))
    }
    @Test fun `unified foster derives stage at backend while retaining recipient selection and zero`() = runTest {
        for (stage in FosterStage.entries) {
            val input = FosterPigletInput("task", "sow", "adopt", stage, listOf("TagB", "TagA"), null, 0, null)
            success("foster_piglet"); executor.mutation(NativeFosterPigletMutation(input.graphql("foster")))
            val sent = body(); assertTrue(sent.contains("\"adopt_pig_id\":\"adopt\"")); assertTrue(sent.contains("\"ear_tags\":[\"TagB\",\"TagA\"]"))
            assertTrue(sent.contains("\"ear_notches\":null")); assertTrue(sent.contains("\"no_identity_count\":0")); assertFalse(sent.contains("\"stage\""))
        }
        val input = FosterPigletInput("task", "sow", "adopt", FosterStage.FARROWING, null, emptyList(), 1, at)
        success("foster_farrowing_piglet"); executor.mutation(NativeFosterFarrowingPigletMutation(input.legacyFarrowingGraphql())); assertTrue(body().contains("\"ear_notches\":[]"))
        success("foster_piglet_handling"); executor.mutation(NativeFosterPigletHandlingMutation(input.copy(stage = FosterStage.PIGLET_PROCESSING).legacyPigletGraphql())); assertTrue(body().contains(at))
    }
    @Test fun `foster sends explicit alive quantity including zero and never invents one for old commands`() = runTest {
        val input = FosterPigletInput("task", "sow", "adopt", FosterStage.FARROWING, null, null, 3, at)
        for (alive in listOf(null, 0, 2)) {
            success("foster_piglet")
            executor.mutation(NativeFosterPigletMutation(input.copy(alivePigletCount = alive).graphql("foster")))
            val sent = body()
            if (alive == null) assertFalse(sent.contains("alive_piglet_count"))
            else assertTrue(sent.contains("\"alive_piglet_count\":$alive"))
        }
        success("foster_farrowing_piglet")
        executor.mutation(NativeFosterFarrowingPigletMutation(input.copy(alivePigletCount = 2).legacyFarrowingGraphql()))
        assertTrue(body().contains("\"alive_piglet_count\":2"))
        success("foster_piglet_handling")
        executor.mutation(NativeFosterPigletHandlingMutation(input.copy(stage = FosterStage.PIGLET_PROCESSING, alivePigletCount = 0).legacyPigletGraphql()))
        assertTrue(body().contains("\"alive_piglet_count\":0"))
        assertThrows(IllegalArgumentException::class.java) { input.copy(alivePigletCount = -1) }
    }
    @Test fun `queries preserve nested piglet data numeric precision time and raw json`() = runTest {
        enqueueLegacyFarrowing(task("FARROWING", "farrowing_pig", farrowingResult))
        val farrowing = requireNotNull(GraphqlFarrowingReads(executor) { }.task(lease, "task"))
        val result = requireNotNull(farrowing.pigs.single().result)
        assertEquals(FarrowingStatus.FARROWING, result.status); assertEquals(at, result.firstAt); assertEquals(weight, result.identities.single().birthWeight)
        assertEquals(3, result.records.single().aliveCount); assertEquals(FarrowingPigletType.HEALTHY, result.counts.single().type)
        assertTrue(body().contains("NativeFarrowingLedgerTask"))
        assertTrue(body().contains("farm_id"))
        enqueue(task("PIGLET_PROCESSING", "piglet_handling_pig", pigletResult))
        val piglet = requireNotNull(GraphqlPigletReads(executor) { }.task(lease, "task")).pigs.single().result!!
        assertEquals(weight, piglet.totalWeight); assertEquals(PigletHandlingItem.LIGAMENT_CUTTING, piglet.todo.single().type)
        assertEquals("{\"fraction\":0.1234567890123456789}", piglet.items?.encoded); assertEquals(at, piglet.todo.single().completedAt)
        body()
    }
    @Test fun `sow death uses lifecycle and preserves a finished litter only when evidenced`() = runTest {
        val exit = "2026-10-09T10:00:00+08:00"
        val dead = task("FARROWING", "farrowing_pig", farrowingResult)
            .replace("\"lifecycle_status\":\"ACTIVE\"","\"lifecycle_status\":\"DEAD\"")
            .replace("\"exit_date\":null","\"exit_date\":\"$exit\"")
            .replace("\"disabled\":false","\"disabled\":true")
        enqueueLegacyFarrowing(dead)
        val task = requireNotNull(GraphqlFarrowingReads(executor) { }.task(lease, "task"))
        assertEquals(com.sentri.nativeapp.pigs.PigLifecycle.DEAD, task.pigs.single().lifecycle)
        assertEquals(exit, task.pigs.single().exitAt)
        body()
        assertTrue(body().contains("lifecycle_status"))
        fun projection(value: FarrowingTask) =
            com.sentri.nativeapp.farrowing.FarrowingTaskProjection.from(value, 1794000000000L, "Asia/Shanghai")
        val interrupted = projection(task)
        assertEquals(0, interrupted.active)
        assertEquals(1, interrupted.done)
        assertEquals(0, interrupted.left)
        assertTrue(interrupted.rows.single().roomListed)
        assertFalse(interrupted.rows.single().finishedLitter)
        val sow = task.pigs.single()
        val finished = requireNotNull(sow.result).copy(status = FarrowingStatus.COMPLETED)
        assertTrue(projection(task.copy(pigs = listOf(sow.copy(result = finished)))).rows.single().finishedLitter)
        val resolved = sow.copy(result = finished.copy(noIdentityCount = 0, identities = emptyList()))
        assertFalse(projection(task.copy(pigs = listOf(resolved))).rows.single().roomListed)
        assertEquals(1, projection(task.copy(pigs = listOf(resolved))).sowDeaths)
    }
    @Test fun `foreign nested owners unknown codes duplicate identities and negative quantities reject whole query`() = runTest {
        val reads = GraphqlFarrowingReads(executor) { }
        val response = task("FARROWING", "farrowing_pig", farrowingResult)
        for (bad in listOf(response.replace("\"farm_id\":\"farm\"", "\"farm_id\":\"other\""),
            response.replace("\"task_id\":\"task\"", "\"task_id\":\"other\""),
            response.replace("\"pig_id\":\"sow\",\"piglet_seq\"", "\"pig_id\":\"other\",\"piglet_seq\""),
            response.replace("\"FARROWING\"", "\"FUTURE\""), response.replace("\"HEALTHY\"", "\"FUTURE\""),
            response.replace("\"count\":3", "\"count\":-3"), response.replace("[$identity]", "[$identity,$identity]"))) {
            enqueueLegacyFarrowing(bad); try { reads.task(lease, "task"); fail() } catch (_: ApiFailure.Protocol) { }
        }
        enqueue(task("PIGLET_PROCESSING", "piglet_handling_pig", pigletResult.replace("LIGAMENT_CUTTING", "FUTURE")))
        try { GraphqlPigletReads(executor) { }.task(lease, "task"); fail() } catch (_: ApiFailure.Protocol) { }
        enqueue("""{"data":{"tasks":[]}}"""); assertNull(reads.task(lease, "missing"))
        enqueue(task("FARROWING", "farrowing_pig", "null")); assertNull(reads.task(lease, "task")!!.pigs.single().result)
    }
    @Test fun `ledger reads keep birth totals distinct from current stock`() = runTest {
        enqueue(task("FARROWING", "farrowing_pig", ledgerResult))
        val value = requireNotNull(GraphqlFarrowingReads(executor) {}.task(lease, "task"))
        val result = requireNotNull(value.pigs.single().result)
        val row = com.sentri.nativeapp.farrowing.FarrowingTaskProjection.from(value, 1794000000000L, "Asia/Shanghai").rows.single()
        assertEquals(10, row.recordedBornAlive)
        assertEquals(2, row.recordedBornDead)
        assertEquals(8L, row.livePiglets)
        assertEquals(at, result.lastAt)
        assertEquals(BigDecimal("12.6"), result.ledger?.weightKg)
        val query = body()
        assertTrue(query.contains("born_alive_count"))
        assertFalse(query.contains("piglet_statistic"))
        assertFalse(query.contains("last_farrowing_at"))
    }
    @Test fun `unrelated ledger query error must not fall back to legacy`() = runTest {
        enqueue("""{"errors":[{"message":"permission denied"}]}""")
        try { GraphqlFarrowingReads(executor) {}.task(lease, "task"); fail() } catch (_: ApiFailure.Business) { }
        assertEquals(1, server.requestCount)
    }
    @Test fun `invalid care IDs weights and timestamp fail before network`() {
        val invalid: List<() -> Any> = listOf(
            { SubmitPigletWeightInput("task", " ", weight, null) }, { SubmitPigletWeightInput("task", "sow", BigDecimal("-1"), null) },
            { SubmitPigletInfoInput("task", "sow", -1, 0, null, null, null, null, null) },
            { SubmitFarrowingInput("task", "sow", true, emptyList(), "2026-02-30T00:00:00Z") },
            { FosterPigletInput("task", "sow", "sow", FosterStage.FARROWING, null, null, 0, null) })
        invalid.forEach { try { it(); fail() } catch (_: IllegalArgumentException) { } }
        assertEquals(0, server.requestCount)
    }
}
