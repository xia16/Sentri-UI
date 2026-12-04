package com.sentri.nativeapp.production
import com.apollographql.apollo.ApolloClient
import com.sentri.nativeapp.auth.*
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.*
import org.junit.After
import org.junit.Assert.*
import org.junit.Test

/** Matches real dev: the batch's legacy farm field differs from its owning production line. */
class ProductionOwnershipReadTest {
    private val server=MockWebServer()
    private val client=ApolloClient.Builder().serverUrl(server.url("/graphql").toString()).build()
    private val executor=GraphqlExecutor(client,AuthRepository(MemorySessionStore(validSession()),FakeAuthGateway()){0}){"en"}
    private val lease=ScopeLease(DataScope("dev","oauth","user","farm"),0)
    private fun response(kind:ProductionTaskKind,batchFarm:String="legacy",lineFarm:String="farm") {
        server.enqueue(MockResponse().setHeader("Content-Type","application/json").setBody("""{"data":{"tasks":[{"id":"task","batch_id":"batch","status":"RUNNING","task_type":"${kind.name}","batch":{"farm_id":"$batchFarm","line":{"farm_id":"$lineFarm"}},"pigs":[],"nursery_locations":[]}],"locations":[]}}"""))
    }
    private suspend fun read(kind:ProductionTaskKind):ProductionTaskSnapshot?=when(kind){
        ProductionTaskKind.ESTRUS->GraphqlEstrusReads(executor){}.task(lease,"task")
        ProductionTaskKind.MATING->GraphqlMatingReads(executor){}.task(lease,"task")
        ProductionTaskKind.RE_ESTRUS->GraphqlReEstrusReads(executor){}.task(lease,"task")
        ProductionTaskKind.PREGNANCY->GraphqlPregnancyReads(executor){}.task(lease,"task")
        ProductionTaskKind.FARROWING->GraphqlFarrowingReads(executor){}.task(lease,"task")
        ProductionTaskKind.PIGLET_PROCESSING->GraphqlPigletReads(executor){}.task(lease,"task")
        ProductionTaskKind.POSTPARTUM->GraphqlPostpartumReads(executor){}.task(lease,"task")
        ProductionTaskKind.LACTATION->GraphqlLactationReads(executor){}.task(lease,"task")
        ProductionTaskKind.NURSERY->GraphqlNurseryReads(executor){}.task(lease,"task")
        ProductionTaskKind.FATTENING->GraphqlFatteningReads(executor){}.task(lease,"task")
    }
    @After fun close(){client.close();server.shutdown()}
    @Test fun `all typed tasks use owning line rather than legacy batch farm`()=runTest{
        for(kind in ProductionTaskKind.entries){response(kind);assertEquals(kind.name,requireNotNull(read(kind)).type)
            val sent=server.takeRequest().body.readUtf8()
            assertTrue(sent.replace(" ", "").contains("batch:{line:{farm_id:{_eq:\$farmId}}}"))
        }
    }
    @Test fun `matching legacy batch farm never permits a foreign owning line`()=runTest{
        for(kind in ProductionTaskKind.entries){response(kind,"farm","other")
            try{read(kind);fail("Foreign production line accepted for $kind")}catch(_:ApiFailure.Protocol){}
            server.takeRequest()
        }
    }
}
