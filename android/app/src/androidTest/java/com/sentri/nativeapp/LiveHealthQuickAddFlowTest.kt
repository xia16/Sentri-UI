package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.inspection.healthNow
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.therapy.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import okhttp3.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.util.UUID
import java.util.concurrent.TimeUnit

/** Opt-in ordinary app-session writes, restricted to the previously labelled dev QA fixture. */
class LiveHealthQuickAddFlowTest {
    @Test fun classifiedEnglishConditionAndBrandOnlyLotThroughRealTherapy(): Unit = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveHealthQuickAdd") == "true")
        val context=InstrumentationRegistry.getInstrumentation().targetContext
        val c=(context.applicationContext as SentriApplication).container
        assertEquals("dev",c.config.environment)
        val account=c.farms.account();assertEquals("zz-dev",account.farm.id)
        val lease=c.scopeGate.lease(account)
        val previous=JSONObject(File(context.cacheDir,"health-material-flow.json").readText())
        val material=previous.getString("material");val pig=previous.getJSONArray("pigs").getString(0)
        val run=UUID.randomUUID().toString().take(8)
        val manifest=JSONObject().put("run",run).put("material",material).put("pig",pig).put("steps",JSONArray())
        val client=OkHttpClient.Builder().callTimeout(45,TimeUnit.SECONDS).build()
        fun save(){File(context.cacheDir,"health-quick-add.json").writeText(manifest.toString(2))}
        fun passed(step:String){manifest.getJSONArray("steps").put(step);save();println("HEALTH_QUICK_ADD $step")}
        suspend fun api(query:String,variables:JSONObject=JSONObject()):JSONObject=withContext(Dispatchers.IO){
            c.scopeGate.check(lease);val token=c.auth.token(c.auth.contextRevision)
            val request=Request.Builder().url(c.config.graphqlUrl).header("Authorization","Bearer $token")
                .post(JSONObject().put("query",query).put("variables",variables).toString().toRequestBody("application/json".toMediaType())).build()
            client.newCall(request).execute().use { response->
                assertTrue(response.isSuccessful);val body=JSONObject(requireNotNull(response.body).string())
                assertFalse("GraphQL failed: ${body.optJSONArray("errors")}",body.has("errors"));c.scopeGate.check(lease);body.getJSONObject("data")
            }
        }
        suspend fun accept(request:HealthRequest):SavedHealthRequest {
            val result=c.health.submit(lease,request)
            assertEquals("${request.operation}: ${result.errorCode}",HealthRequestStatus.ACCEPTED,result.status)
            return result
        }
        suspend fun load()=c.health.load(lease,listOf(pig))
        suspend fun quantity(lot:String):java.math.BigDecimal {
            val rows=api("query(\$id:String!){farm_view_inventory_lot(where:{lot_id:{_eq:\$id}}){on_hand_quantity}}",JSONObject().put("id",lot)).getJSONArray("farm_view_inventory_lot")
            assertEquals(1,rows.length());return rows.getJSONObject(0).getString("on_hand_quantity").toBigDecimal()
        }
        try {
            save()
            val profile=c.pigProfiles.detail(lease,pig).value!!
            assertEquals("HQ-${previous.getString("run")}-1",profile.earTag)
            val executor=GraphqlExecutor(c.graphql,c.auth){c.language.current().tag}
            val reads=GraphqlTherapyReads(executor,c.scopeGate::check)
            val inventory=reads.inventory(lease)
            assertTrue(inventory.materials.single{it.medicine.id==material}.medicine.chinese.startsWith("巡检治疗联调-"))
            val snapshot=load()
            val category=availableConditionCategories(snapshot.catalogue).first{it.kind==ConditionKind.SYMPTOM&&it.en=="General"}
            val name="Android QA shivering $run"
            // Proves server bilingual normalization from English alone, with no admin/role/farm headers.
            val catalogueRequest=HealthRequests.catalogue(null,category.kind,"",name,lease.scope.farmId,false,healthNow(),category.copy(cn=""))
            val added=accept(catalogueRequest);manifest.put("catalogue",added.resultId)
            val entry=load().catalogue.single{it.id==added.resultId}
            assertEquals("",entry.nameCn);assertEquals(name,entry.nameEn)
            assertEquals(category.cn,entry.categoryCn);assertEquals(category.en,entry.categoryEn)
            passed("ordinary_session_english_condition_category_normalized")
            accept(HealthRequests.record(listOf(pig),listOf(entry),ConditionCare.TREAT_IN_PLACE,"Android quick-add QA $run",healthNow()))
            val condition=load().pigs.single().conditions.single{it.catalogueId==entry.id&&it.status==ConditionStatus.ACTIVE}
            manifest.put("condition",condition.id);passed("new_catalogue_recorded_as_pig_condition")
            val brandName="Android QA brand $run"
            val request=HealthRequests.brand(material,"",brandName,null,healthNow())
            val registered=accept(request);val lot=requireNotNull(registered.resultId)
            manifest.put("lot",lot);manifest.put("brand",brandName);manifest.put("brandRequest",JSONObject(request.inputJson))
            assertEquals(0,quantity(lot).signum())
            val fresh=reads.inventory(lease).lots.single{it.id==lot}
            assertEquals(brandName,fresh.brandEn);assertTrue(fresh.brandCn.isNullOrBlank());assertTrue(fresh.usable())
            passed("ordinary_session_brand_only_zero_balance_lot")
            val recoveryName="health-brand-recovery-$run.db"
            try { HealthOutbox(context,recoveryName).use { journal->
                journal.save(lease.scope,SavedHealthRequest(request,HealthRequestStatus.PENDING))
                val recovered=GraphqlHealthService(executor,journal,c.scopeGate::check).submit(lease,request)
                assertEquals(HealthRequestStatus.ACCEPTED,recovered.status);assertEquals(lot,recovered.resultId)
            } } finally { context.deleteDatabase(recoveryName) }
            assertEquals(1,reads.inventory(lease).lots.count{it.materialId==material&&it.brandEn==brandName})
            passed("lost_brand_response_recovers_same_lot_without_registration_replay")
            val method=reads.treatments(lease).first()
            val originalTasks=load().pigs.single().tasks.size
            val therapyRequests=mutableListOf<HealthRequest>()
            for((dose,balance) in listOf("2" to "-2","3" to "-5")) {
                val therapy=HealthRequests.treatment(listOf(pig),mapOf(pig to condition),PrescriptionTherapyInput(method.id,material,null,dose.toBigDecimal(),"ml",healthNow()),healthNow(),"Android quick-add QA $run",lot)
                therapyRequests+=therapy;accept(therapy)
                assertEquals(0,balance.toBigDecimal().compareTo(quantity(lot)))
                assertTrue(reads.inventory(lease).lots.single{it.id==lot}.usable())
                passed("therapy_dose_${dose}_same_lot_balance_$balance")
            }
            val workspace=load().pigs.single()
            val tasks=workspace.tasks.filter{it.conditionId==condition.id}
            assertEquals(2,tasks.size);assertEquals(originalTasks+2,workspace.tasks.size)
            assertEquals(setOf("2","3"),tasks.map{it.dosage!!.stripTrailingZeros().toPlainString()}.toSet())
            assertTrue(tasks.all{it.status=="Done"&&it.lotId==lot&&it.lotName==brandName&&it.withdrawalDays==0&&it.prescriptionId==null})
            assertEquals(ConditionStatus.ACTIVE,workspace.conditions.single{it.id==condition.id}.status)
            val replayName="health-quick-therapy-recovery-$run.db"
            try { HealthOutbox(context,replayName).use { journal->
                journal.save(lease.scope,SavedHealthRequest(therapyRequests.last(),HealthRequestStatus.PENDING))
                assertEquals(HealthRequestStatus.ACCEPTED,GraphqlHealthService(executor,journal,c.scopeGate::check).submit(lease,therapyRequests.last()).status)
            } } finally { context.deleteDatabase(replayName) }
            assertEquals(0,"-5".toBigDecimal().compareTo(quantity(lot)))
            assertEquals(originalTasks+2,load().pigs.single().tasks.size)
            passed("actual_tasks_and_therapy_retry_preserve_lot_and_no_double_deduction")
            accept(HealthRequests.resolve(listOf(condition),ConditionStatus.ENTERED_IN_ERROR,"Android QA fixture completed",healthNow()))
            passed("qa_case_closed_without_refunding_stock")
        } finally { save();client.connectionPool.evictAll();client.dispatcher.executorService.shutdown() }
    }
}
