package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.pigs.DataSource
import com.sentri.nativeapp.graphql.NativeProductionOwnershipProbeQuery
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test

/** Explicit dev-only read contract check. No command enqueue, mutation, login or session clearing. */
class LiveInspectionProductionReadTest {
    @Test fun typedProductionSamples():Unit=runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveInspectionProduction")=="true")
        val c=(InstrumentationRegistry.getInstrumentation().targetContext.applicationContext as SentriApplication).container
        assertEquals("dev",c.config.environment)
        assertNotNull("An existing selected-farm session is required",c.auth.session.value?.farmId)
        val account=c.farms.account();assertNull("Cached account is not live acceptance",account.cachedAtMillis)
        val lease=c.scopeGate.lease(account)
        val failures=mutableListOf<String>();var sampled=0
        for(kind in ProductionTaskKind.entries){
            try{
                val page=c.taskCatalog.page(lease,TaskCatalogRequest(kinds=setOf(kind),statuses=setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED),limit=20))
                assertEquals(DataSource.NETWORK,page.source)
                val sample=page.value.tasks.firstOrNull{task->task.pigs.any{!it.disabled}}
                if(sample==null){android.util.Log.i("SentriProductionRead","$kind=NO_ACTIVE_SAMPLE_IN_FIRST_20");continue}
                if(InstrumentationRegistry.getArguments().getString("inspectProductionOwnership")=="true") {
                    val probe=GraphqlExecutor(c.graphql,c.auth){c.language.current().tag}.query(NativeProductionOwnershipProbeQuery(sample.id,lease.scope.farmId))
                    val row=probe.tasks.singleOrNull()
                    android.util.Log.i("SentriProductionRead","$kind ownership taskPresent=${row!=null} batchFarmMatches=${row?.batch?.farm_id==lease.scope.farmId} lineFarmMatches=${row?.batch?.line?.farm_id==lease.scope.farmId}")
                }
                suspend fun <T:ProductionTaskSnapshot> read(reader:ProductionTaskReads<T>):T {
                    val result=reader.task(lease,sample.id);assertEquals(DataSource.NETWORK,result.source)
                    return requireNotNull(result.value)
                }
                val detail:ProductionTaskSnapshot=when(kind){
                    ProductionTaskKind.ESTRUS->read(c.estrus)
                    ProductionTaskKind.MATING->read(c.mating)
                    ProductionTaskKind.RE_ESTRUS->read(c.reEstrus)
                    ProductionTaskKind.PREGNANCY->read(c.pregnancy)
                    ProductionTaskKind.FARROWING->read(c.farrowing)
                    ProductionTaskKind.PIGLET_PROCESSING->read(c.piglet)
                    ProductionTaskKind.POSTPARTUM->read(c.postpartum)
                    ProductionTaskKind.LACTATION->read(c.lactation)
                    ProductionTaskKind.NURSERY->read(c.nursery)
                    ProductionTaskKind.FATTENING->read(c.fattening)
                }
                assertEquals(sample.id,detail.id);assertEquals(sample.batch.id,detail.batchId);assertEquals(lease.scope.farmId,detail.farmId)
                assertEquals(sample.pigs.map{it.id}.toSet(),detail.pigIds.toSet())
                if(sampled==0) {
                    val batch=c.productionAuxiliary.batch(lease,sample.batch.id)
                    assertEquals(DataSource.NETWORK,batch.source);assertEquals(lease.scope.farmId,requireNotNull(batch.value).farmId)
                    val pig=c.pigProfiles.detail(lease,sample.pigs.first{!it.disabled}.id)
                    assertEquals(DataSource.NETWORK,pig.source)
                    val profile=requireNotNull(pig.value)
                    if(profile.currentBatchId==sample.batch.id)assertNotNull("Current batch must survive proven line ownership",profile.batch)
                    android.util.Log.i("SentriProductionRead","sharedBatchAndPig=NETWORK_OK")
                }
                sampled++
                android.util.Log.i("SentriProductionRead","$kind=NETWORK_OK members=${detail.pigIds.size}")
            }catch(cancelled:CancellationException){throw cancelled}
            catch(failure:Exception){failures+="$kind:${failure.javaClass.simpleName}";android.util.Log.i("SentriProductionRead","$kind=READ_FAILED category=${failure.javaClass.simpleName}")}
        }
        assertTrue("No active task sample was actually checked",sampled>0)
        assertTrue("Production read failures: ${failures.joinToString()}",failures.isEmpty())
    }
}
