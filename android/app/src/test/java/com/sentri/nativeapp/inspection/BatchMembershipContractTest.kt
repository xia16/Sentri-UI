package com.sentri.nativeapp.inspection

import com.apollographql.apollo.ApolloClient
import com.sentri.nativeapp.auth.*
import com.sentri.nativeapp.graphql.*
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.production.ProductionBatchStatus
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.*
import org.junit.After
import org.junit.Assert.*
import org.junit.Test

class BatchMembershipContractTest {
    private val server=MockWebServer()
    private val client=ApolloClient.Builder().serverUrl(server.url("/graphql").toString()).build()
    private val executor=GraphqlExecutor(client,AuthRepository(MemorySessionStore(validSession()),FakeAuthGateway()){0}){"en"}
    private val before=PigIdentityBaseline("pig","farm",PigIdentityNumbers("0001",null,null,null),"PRODUCTION_SOW","PREGNANT","source","z.u.p","unit","ACTIVE",null)
    private val target=BatchMembershipTarget("target","farm","line2","Batch-000012",ProductionBatchStatus.STARTED,false)
    private fun command()=ChangeBatchMembershipInput(before,target,BatchMembershipAction.JOIN,"line1","2026-11-03T01:00:00Z")
    private fun success(field:String)=server.enqueue(MockResponse().setHeader("Content-Type","application/json").setBody("""{"data":{"production":{"$field":{"status":"SUCCESS","errors":[]}}}}"""))
    @After fun close(){client.close();server.shutdown()}
    @Test fun `joining another line transmits the original production state without mating extras`()=runTest{
        val input=command().copy(before=before.copy(status="MATED",breederState="PREGNANT"));success("join_batch")
        executor.mutation(NativeJoinInspectionBatchMutation(input.joinGraphql()),"operation")
        val request=server.takeRequest();val body=request.body.readUtf8()
        assertTrue(body.contains("\"batch_id\":\"target\""));assertTrue(body.contains("\"pig_id\":\"pig\""))
        assertTrue(body.contains("\"production_status\":\"PREGNANT\""));assertFalse(body.contains("mating_extra"))
        assertFalse(body.contains("occurredAt"));assertNull(request.getHeader("X-Hasura-Admin-Secret"))
        assertEquals("MATED",input.before.status);assertEquals("PREGNANT",batchMembershipProductionState(input.before))
    }
    @Test fun `leaving sends source batch and pig not a guessed empty membership`()=runTest{
        val input=command().copy(action=BatchMembershipAction.LEAVE,target=target.copy(id="line1-default",line="line1",default=true))
        success("leave_batch");executor.mutation(NativeLeaveInspectionBatchMutation(input.leaveGraphql()),"operation")
        val body=server.takeRequest().body.readUtf8()
        assertTrue(body.contains("\"batch_id\":\"source\""));assertTrue(body.contains("\"pig_ids\":[\"pig\"]"))
        assertFalse(body.contains("line1-default"));assertEquals("line1-default",input.target.id)
        assertThrows(IllegalArgumentException::class.java){input.joinGraphql()}
        assertThrows(IllegalArgumentException::class.java){command().leaveGraphql()}
    }
    @Test fun `unknown state foreign target same membership and invalid default fail before sending`() {
        val value=command()
        val bad=listOf<()->Any>(
            {value.copy(before=before.copy(status=null))},{value.copy(before=before.copy(status="FUTURE"))},
            {value.copy(before=before.copy(lifecycle="DEAD"))},{value.copy(target=target.copy(farm="other"))},
            {value.copy(target=target.copy(id="source"))},{value.copy(target=target.copy(default=true))},
            {value.copy(target=target.copy(status=ProductionBatchStatus.COMPLETED))},
            {value.copy(action=BatchMembershipAction.LEAVE)},
            {value.copy(action=BatchMembershipAction.LEAVE,target=target.copy(id="line2-default",default=true))})
        bad.forEach{assertThrows(IllegalArgumentException::class.java){it()}}
        assertEquals(0,server.requestCount)
    }
}
