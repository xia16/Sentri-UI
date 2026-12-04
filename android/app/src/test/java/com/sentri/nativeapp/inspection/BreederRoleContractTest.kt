package com.sentri.nativeapp.inspection

import com.apollographql.apollo.ApolloClient
import com.sentri.nativeapp.auth.*
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.*
import org.junit.After
import org.junit.Assert.*
import org.junit.Test

class BreederRoleContractTest{
    private val server=MockWebServer()
    private val client=ApolloClient.Builder().serverUrl(server.url("/graphql").toString()).build()
    private val executor=GraphqlExecutor(client,AuthRepository(MemorySessionStore(validSession()),FakeAuthGateway()){0}){"zh-CN"}
    private val scope=DataScope("dev","test-user","user","farm")
    private val before=PigIdentityBaseline("pig","farm",PigIdentityNumbers("Tag",null,null,null),"PIGLET",null,"batch","pen","unit","ACTIVE",null)
    private val input=ChangeBreederRoleInput(before,"FEMALE",BreederRoleAction.MARK_AS_BREEDER,null,emptyList(),"2026-11-02T03:00:00Z")
    @After fun close(){client.close();server.shutdown()}
    @Test fun actualRoleMatrixNeverPromotesABreederToProductionAsASideEffect(){
        assertEquals("BREEDER_GILT",input.expectedRole)
        assertEquals("BREEDER_BOAR",input.copy(sex="MALE").expectedRole)
        assertEquals("BREEDER_GILT",input.copy(sex=null,newSex=PigletSex.FEMALE).expectedRole)
        assertEquals("FATTENING",input.copy(before=before.copy(role="BREEDER_GILT"),action=BreederRoleAction.CANCEL_TO_FATTENING).expectedRole)
        assertEquals("FATTENING",input.copy(before=before.copy(role="BREEDER_BOAR"),action=BreederRoleAction.CANCEL_TO_FATTENING).expectedRole)
        assertTrue(runCatching{input.copy(before=before.copy(role="PRODUCTION_SOW"))}.isFailure)
        assertTrue(runCatching{input.copy(sex=null)}.isFailure)
        assertTrue(runCatching{input.copy(newSex=PigletSex.MALE)}.isFailure)
        assertTrue(runCatching{input.copy(before=before.copy(lifecycle="DEAD"))}.isFailure)
    }
    @Test fun mutationUsesOriginalTimeAndDoesNotRepeatIdentityOrSexUpdates()=runTest{
        server.enqueue(MockResponse().setBody("""{"data":{"production":{"update_breeder_role":{"status":"SUCCESS","recordIds":["pig"],"errors":[]}}}}"""))
        val gateway=GraphqlBreederRoleGateway(executor)
        val command=QueuedCommand(CommandRecord("id","operation",scope,input.operationName,createdAtMillis=1),input)
        assertTrue(gateway.send(command) is CommandOutcome.Success)
        val request=server.takeRequest();assertEquals("operation",request.getHeader("Idempotency-Key"));val body=request.body.readUtf8()
        assertTrue(body.contains("\"marked_at\":\"2026-11-02T03:00:00Z\""));assertTrue(body.contains("MARK_AS_BREEDER"));assertTrue(body.contains("\"pig_id\":\"pig\""))
        assertFalse(body.contains("\"ear_tag\":"));assertFalse(body.contains("\"sex\":"));assertFalse(body.contains("\"mother_id\":"))
        server.enqueue(MockResponse().setBody("""{"data":{"production":{"update_breeder_role":{"status":"SUCCESS","recordIds":["wrong"],"errors":[]}}}}"""))
        assertEquals(CommandOutcome.Uncertain,gateway.send(command));server.takeRequest()
    }
    @Test fun explicitlyChosenMissingSexIsIncludedButExistingSexIsPreserved(){
        val chosen=input.copy(sex=null,newSex=PigletSex.MALE).graphql()
        assertEquals("MALE",chosen.breeder_pigs.single().sex.getOrNull()?.rawValue)
        assertEquals(input.occurredAt,chosen.marked_at.getOrNull())
        assertEquals(BreederRoleAction.CANCEL_TO_FATTENING,breederAction("BREEDER_BOAR"))
        assertNull(breederAction("PRODUCTION_BOAR"))
    }
}
