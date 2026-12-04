package com.sentri.nativeapp.inspection

import com.apollographql.apollo.ApolloClient
import com.apollographql.apollo.api.Optional
import com.sentri.nativeapp.auth.*
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.*
import org.junit.After
import org.junit.Assert.*
import org.junit.Test

class PigIdentityContractTest {
    private val server=MockWebServer()
    private val client=ApolloClient.Builder().serverUrl(server.url("/graphql").toString()).build()
    private val executor=GraphqlExecutor(client,AuthRepository(MemorySessionStore(validSession()),FakeAuthGateway()){0}){"zh-CN"}
    private val lease=ScopeLease(DataScope("dev","test-user","user","farm"),0)
    private val before=PigIdentityBaseline("pig","farm",PigIdentityNumbers("Original",null,null,null),"BREEDER_GILT","NOT_IN_ESTRUS","batch","pen","unit","ACTIVE",null)
    private val input=EditPigIdentityInput(before,before.numbers.copy(tag="Tag:Case-1"),"2026-11-02T02:00:00Z")
    @After fun close(){client.close();server.shutdown()}
    @Test fun editsOnlyTheChangedNumberWithoutRoleFieldsAndRequiresMatchingResponsePig()=runTest {
        val graphql=input.graphql();assertEquals("Tag:Case-1",graphql.ear_tag.getOrNull());assertEquals(Optional.Absent,graphql.ear_notch)
        server.enqueue(MockResponse().setBody("""{"data":{"production":{"update_pig_identity":{"status":"SUCCESS","recordId":"pig","errors":[]}}}}"""))
        val gateway=GraphqlPigIdentityGateway(executor)
        val command=QueuedCommand(CommandRecord("id","operation",lease.scope,input.operationName,createdAtMillis=1),input)
        assertTrue(gateway.send(command) is CommandOutcome.Success)
        val sent=server.takeRequest();assertEquals("operation",sent.getHeader("Idempotency-Key"))
        val body=sent.body.readUtf8();assertTrue(body.contains("\"ear_tag\":\"Tag:Case-1\""));assertFalse(body.contains("\"ear_notch\":"));assertFalse(body.contains("\"role\":"));assertFalse(body.contains("\"marked_at\":"))
        server.enqueue(MockResponse().setBody("""{"data":{"production":{"update_pig_identity":{"status":"SUCCESS","recordId":"other","errors":[]}}}}"""))
        assertEquals(CommandOutcome.Uncertain,gateway.send(command));server.takeRequest()
    }
    @Test fun conflictProbeIsFarmScopedExcludesThisPigAndPreservesCase()=runTest {
        server.enqueue(MockResponse().setBody("""{"data":{"pigs":[]}}"""))
        assertTrue(GraphqlPigIdentityGateway(executor).available(lease,input))
        val body=server.takeRequest().body.readUtf8();assertTrue(body.contains("\"farmId\":\"farm\""));assertTrue(body.contains("\"pigId\":\"pig\""));assertTrue(body.contains("Tag:Case-1"));assertTrue(body.contains("_neq"))
        server.enqueue(MockResponse().setBody("""{"data":{"pigs":[{"id":"other","farm_id":"farm"}]}}"""))
        assertFalse(GraphqlPigIdentityGateway(executor).available(lease,input));server.takeRequest()
    }
    @Test fun clearingExistingNumbersAndInactiveIdentityChangesCannotBecomeCommands(){
        assertTrue(runCatching{input.copy(next=input.next.copy(tag=null))}.isFailure)
        assertTrue(runCatching{input.copy(before=before.copy(lifecycle="DEAD"))}.isFailure)
        assertTrue(runCatching{input.copy(next=before.numbers)}.isFailure)
    }
}
