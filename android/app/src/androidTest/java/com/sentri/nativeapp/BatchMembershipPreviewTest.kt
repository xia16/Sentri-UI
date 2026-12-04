package com.sentri.nativeapp
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID

class BatchMembershipPreviewTest{
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val pig=PigProfileFixture.pig
    private val lease=PigProfileFixture.lease
    private val batch=AuxiliaryFixture.batch.copy(isDefault=false)
    private val default=batch.copy(id="line-default",serial="Default",tasks=emptyList(),isDefault=true)
    @Test fun targetWithoutMatingTaskCanBeSelectedButSubmissionStaysDisabled(){
        val target=batch.copy(id="target",serial="Target full SN",tasks=emptyList())
        val cb=BatchMembershipCallbacks({BatchMembershipContext(pig,batch,default)},{offset->BatchPage(BatchRequest.active().copy(offset=offset),listOf(target),false)})
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,emptyList(),batchMembership=cb)}}
        compose.onNodeWithTag("production-batch").performClick()
        compose.onNodeWithTag("batch-membership-choose").performClick()
        compose.onNodeWithText(ctx.getString(R.string.connected_batch,target.serial)).performClick()
        compose.onNodeWithTag("batch-membership-save").assertIsNotEnabled()
        compose.onNodeWithText(ctx.getString(R.string.bm_target)).assertExists()
        compose.onNodeWithTag("batch-membership-remove").performScrollTo().performClick()
        compose.onNodeWithText(ctx.getString(R.string.bm_target)).assertExists()
        compose.onNodeWithTag("batch-membership-save").assertIsNotEnabled()
    }
    @Test fun noBatchEmptyCandidatesAndMissingDefaultHaveHonestEmptyStates(){
        val noBatch=pig.copy(currentBatchId=null,batch=null)
        val cb=BatchMembershipCallbacks({BatchMembershipContext(noBatch,null,null)},{offset->BatchPage(BatchRequest.active().copy(offset=offset),emptyList(),false)})
        compose.setContent{SentriAppTheme{InspectionProductionActions(noBatch,emptyList(),batchMembership=cb)}}
        compose.onNodeWithTag("production-batch").performClick()
        compose.onNodeWithTag("batch-membership-remove").assertDoesNotExist()
        compose.onNodeWithTag("batch-membership-choose").performClick()
        compose.onNodeWithText(ctx.getString(R.string.hrecord_no_batches)).assertExists()
    }
    @Test fun contextRestoresOfflineAndMissingCurrentBatchDoesNotBecomeNoBatch()=runBlocking{
        val name="membership-read-${UUID.randomUUID()}";var offline=false;var missing=false
        try{SqliteSnapshotCache(ctx,name).use{cache->
            val profiles=PigProfileReads(object:PigProfileRemote{override suspend fun page(lease:ScopeLease,request:PigProfileRequest):PigProfilePage{
                if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()
                return PigProfilePage(request,listOf(pig),if(request.includeCount)1 else null)
            }},cache,{})
            val remote=object:ProductionAuxiliaryRemote by AuxiliaryFixture.remote(){override suspend fun batch(lease:ScopeLease,id:String):ProductionBatch?{
                if(offline)throw com.sentri.nativeapp.network.ApiFailure.Network()
                return if(missing)null else listOf(batch,default).firstOrNull{it.id==id}
            }}
            val reads=BatchMembershipReads(profiles,ProductionAuxiliaryReads(remote,cache,{}))
            val first=reads.context(lease,pig.id);assertEquals(default,first.defaultBatch);assertFalse(first.cached)
            offline=true
            assertEquals(first.copy(cached=true),reads.context(lease,pig.id))
            offline=false;missing=true
            assertTrue(runCatching{reads.context(lease,pig.id)}.isFailure)
        }}finally{ctx.deleteDatabase(name)}
    }
}
