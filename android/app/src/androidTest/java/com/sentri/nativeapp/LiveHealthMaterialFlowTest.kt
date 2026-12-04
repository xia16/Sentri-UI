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

/** Explicit dev-only writes against newly created, labelled fixtures. Never chooses an existing pig or stock lot. */
class LiveHealthMaterialFlowTest {
    @Test fun conditionMaterialLotExecutionAndRecovery(): Unit = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveHealthMaterialWrite") == "true")
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val c = (context.applicationContext as SentriApplication).container
        assertEquals("dev", c.config.environment)
        val account = c.farms.account()
        assertEquals("Only the authorised development farm may receive fixtures", "zz-dev", account.farm.id)
        val lease = c.scopeGate.lease(account)
        val run = UUID.randomUUID().toString().take(8)
        val manifest = JSONObject().put("run",run).put("steps",JSONArray())
        val client = OkHttpClient.Builder().callTimeout(45,TimeUnit.SECONDS).build()
        fun save() { File(context.cacheDir,"health-material-flow.json").writeText(manifest.toString(2)) }
        fun passed(step:String) { manifest.getJSONArray("steps").put(step); save(); println("HEALTH_DEV_STEP $step") }
        suspend fun api(query:String, variables:JSONObject=JSONObject()): JSONObject = withContext(Dispatchers.IO) {
            c.scopeGate.check(lease)
            val revision=c.auth.contextRevision
            val token=c.auth.token(revision)
            val request=Request.Builder().url(c.config.graphqlUrl).header("Authorization","Bearer $token")
                .header("sentri-language","zh-CN").post(JSONObject().put("query",query).put("variables",variables).toString().toRequestBody("application/json".toMediaType())).build()
            client.newCall(request).execute().use { r ->
                assertTrue("Dev request HTTP failure",r.isSuccessful)
                val body=JSONObject(requireNotNull(r.body).string())
                // The response contains fixture IDs only; credentials are never persisted or logged.
                if(body.has("errors")) error("Dev GraphQL error: "+body.getJSONArray("errors").toString())
                c.scopeGate.check(lease);body.getJSONObject("data")
            }
        }
        suspend fun load(pigs:List<String>)=c.health.load(lease,pigs)
        suspend fun accept(request:HealthRequest) {
            val result=c.health.submit(lease,request)
            assertEquals("Mutation ${request.operation}: ${result.errorCode}",HealthRequestStatus.ACCEPTED,result.status)
        }
        suspend fun lotQuantity(lot:String):java.math.BigDecimal {
            val d=api("query(\$lot:String!){farm_view_inventory_lot(where:{lot_id:{_eq:\$lot}}){on_hand_quantity}}",JSONObject().put("lot",lot))
            return d.getJSONArray("farm_view_inventory_lot").getJSONObject(0).getString("on_hand_quantity").toBigDecimal()
        }
        try {
            save()
            val materialInput=JSONObject().put("code","HEALTH-QA-$run").put("name","巡检治疗联调-$run")
                .put("materialTypeCode","VETERINARY_MEDICINE").put("materialTypeNameSnapshot","兽药").put("baseUnit","ml")
                .put("attributes",JSONObject().put("material_name_en","Health QA $run").put("remark","Android dev contract fixture; not real medicine"))
            val created=api("mutation(\$input:InventoryMaterialInput!){inventory{createMaterial(input:\$input){success errors operationId}}}",JSONObject().put("input",materialInput)).getJSONObject("inventory").getJSONObject("createMaterial")
            assertTrue("Create dev material: $created",created.getBoolean("success"))
            val material=created.getString("operationId");manifest.put("material",material);passed("inventory_only_material_created")
            val at=healthNow()
            val lines=JSONArray((1..2).map { n->JSONObject().put("operationLineId","health-qa-$run-$n").put("materialId",material)
                .put("quantity","50").put("receiveUnit","ml").put("location","Android QA cabinet $run")
                .put("brandNameZh","联调品牌$n").put("brandNameEn","QA Brand $n").put("lotDisplayName","QA-$run-$n")
                .put("specification","QA fixture").put("dosageForm","QA").put("withdrawalPeriodDays",if(n==1)5 else 7) })
            val received=api("mutation(\$at:InventoryDateTime!,\$lines:[InventoryReceiveLineInput!]!){inventory{receiveInventory(inventoryId:\"MAIN\",effectiveAt:\$at,lines:\$lines){success errors lotIds}}}",JSONObject().put("at",at).put("lines",lines)).getJSONObject("inventory").getJSONObject("receiveInventory")
            assertTrue("Receive dev lots: $received",received.getBoolean("success"));val lots=received.getJSONArray("lotIds")
            assertEquals(2,lots.length());val lot=lots.getString(0);manifest.put("lots",lots);passed("two_branded_lots_received")
            val pigs=(1..3).map { n->
                val input=JSONObject().put("ear_tag","HQ-$run-$n").put("birthday","2025-01-01T00:00:00Z")
                    .put("origin","PURCHASED").put("sex","FEMALE").put("role","PRODUCTION_SOW").put("lifecycle_status","ACTIVE")
                val result=api("mutation(\$input:ProductionAddPigCommandStrawberryInput!){production{add_pig(command_input:\$input){status recordId errors{code}}}}",JSONObject().put("input",input)).getJSONObject("production").getJSONObject("add_pig")
                assertEquals("Create dev fixture: $result","SUCCESS",result.getString("status"));result.getString("recordId")
            }
            manifest.put("pigs",JSONArray(pigs));passed("three_isolated_test_pigs_created")
            var snapshot=load(pigs);val entry=snapshot.catalogue.first { it.active&&it.kind==ConditionKind.SYMPTOM }
            accept(HealthRequests.record(pigs,listOf(entry),ConditionCare.MONITOR,"Android QA $run",healthNow()))
            snapshot=load(pigs);val originals=snapshot.pigs.map { it.conditions.single { c->c.status==ConditionStatus.ACTIVE } }
            assertEquals(3,originals.size);passed("record_conditions_read_back")
            accept(HealthRequests.record(pigs.take(2),listOf(entry),ConditionCare.MONITOR,"duplicate QA",healthNow()))
            assertEquals(originals.take(2).map { it.id }.toSet(),load(pigs.take(2)).pigs.flatMap { it.conditions }.map { it.id }.toSet())
            val first=load(listOf(pigs[0])).pigs.single().conditions.single()
            val other=snapshot.catalogue.first { it.active&&it.kind==entry.kind&&it.id!=entry.id }
            accept(HealthRequests.edit(first,other,first.care,first.note.orEmpty(),healthNow()))
            val corrected=load(listOf(pigs[0])).pigs.single().conditions.single()
            assertEquals(first.id,corrected.id)
            accept(HealthRequests.edit(corrected,entry,corrected.care,corrected.note.orEmpty(),healthNow()))
            passed("duplicate_preserves_case_and_correction_keeps_id")
            snapshot=load(pigs);val beforeCare=snapshot.pigs.flatMap { it.conditions }
            accept(HealthRequests.editCareMany(beforeCare,ConditionCare.TREAT_IN_PLACE,null,healthNow()))
            val afterCare=load(pigs).pigs.flatMap { it.conditions }
            assertTrue(afterCare.all { it.care==ConditionCare.TREAT_IN_PLACE })
            assertEquals(beforeCare.associate { it.id to it.note },afterCare.associate { it.id to it.note });passed("atomic_bulk_care_preserves_notes")
            // Intentionally stale A with current B: neither item may partially update.
            val rejected=c.health.submit(lease,HealthRequests.editCareMany(listOf(beforeCare[0],afterCare[1]),ConditionCare.NO_ACTION_NEEDED,null,healthNow()))
            assertEquals(HealthRequestStatus.REJECTED,rejected.status)
            assertTrue(rejected.conditionErrors.isNotEmpty())
            assertTrue(load(pigs).pigs.flatMap { it.conditions }.all { it.care==ConditionCare.TREAT_IN_PLACE });passed("bulk_version_conflict_rolls_back_all")
            val executor=GraphqlExecutor(c.graphql,c.auth){c.language.current().tag}
            val inventory=GraphqlTherapyReads(executor,c.scopeGate::check).inventory(lease)
            assertEquals(2,inventory.lots.count { it.materialId==material })
            val methods=GraphqlTherapyReads(executor,c.scopeGate::check).treatments(lease);val method=methods.first()
            val conditions=load(pigs).pigs.flatMap { it.conditions }.associateBy { it.pigId }
            val therapy=PrescriptionTherapyInput(method.id,material,null,"2.5".toBigDecimal(),"ml",healthNow())
            val treatment=HealthRequests.treatment(pigs.take(2),conditions.filterKeys { it in pigs.take(2) },therapy,healthNow(),"QA $run",lot,listOf(HealthTargetDose(pigs[1],"3".toBigDecimal(),"ml")))
            val stockBefore=lotQuantity(lot);accept(treatment)
            snapshot=load(pigs);val tasks=snapshot.pigs.flatMap { it.tasks }
            assertEquals(2,tasks.size);assertTrue(tasks.all { it.status=="Done"&&it.prescriptionId==null&&it.lotId==lot&&it.withdrawalDays==5&&it.withdrawalUntil!=null&&it.medicineCn.isNotBlank() })
            assertEquals("2.5".toBigDecimal(),tasks.single { it.targetId==pigs[0] }.dosage!!.stripTrailingZeros())
            assertEquals("3".toBigDecimal(),tasks.single { it.targetId==pigs[1] }.dosage!!.stripTrailingZeros())
            assertEquals(0,(stockBefore-"5.5".toBigDecimal()).compareTo(lotQuantity(lot)))
            assertTrue(snapshot.pigs.flatMap { it.conditions }.all { it.status==ConditionStatus.ACTIVE&&it.care==ConditionCare.TREAT_IN_PLACE })
            assertTrue(snapshot.pigs.take(2).all { it.withdrawal?.status=="ACTIVE" });passed("one_off_material_lot_unequal_doses_stock_and_withdrawal")
            // A new journal emulates response loss/process recovery; the exact request must confirm from the server receipt.
            val journalName="health-live-recovery-$run.db"
            try { HealthOutbox(context,journalName).use { journal->
                journal.save(lease.scope,SavedHealthRequest(treatment,HealthRequestStatus.PENDING))
                assertEquals(HealthRequestStatus.ACCEPTED,GraphqlHealthService(executor,journal,c.scopeGate::check).submit(lease,treatment).status)
            } } finally { context.deleteDatabase(journalName) }
            assertEquals(2,load(pigs).pigs.sumOf { it.tasks.size });assertEquals(0,(stockBefore-"5.5".toBigDecimal()).compareTo(lotQuantity(lot)));passed("response_loss_receipt_confirms_without_double_stock")
            val c3=conditions.getValue(pigs[2]);val plannedId=UUID.randomUUID().toString()
            val planned=JSONObject(treatment.inputJson).put("client_operation_id",plannedId).put("execute_immediately",false)
                .put("targets",JSONArray().put(JSONObject().put("target_id",pigs[2]).put("condition_id",c3.id)))
            planned.remove("target_doses");planned.getJSONObject("therapy").put("dosage","1").put("times",1)
            val pendingResult=api("mutation(\$input:BiosafetyCreateTherapyInput!){biosafety{create_therapy(command_input:\$input){success error_code therapy_id task_ids}}}",JSONObject().put("input",planned)).getJSONObject("biosafety").getJSONObject("create_therapy")
            assertTrue("Pending therapy: $pendingResult",pendingResult.getBoolean("success"))
            val pending=load(listOf(pigs[2])).pigs.single().tasks.single();assertTrue(pending.executable)
            val beforeResolve=lotQuantity(lot)
            accept(HealthRequests.resolve(listOf(c3),ConditionStatus.RECOVERED,"QA recovery",healthNow()))
            val resolved=load(listOf(pigs[2])).pigs.single();assertEquals(ConditionStatus.RECOVERED,resolved.conditions.single().status)
            assertTrue(resolved.tasks.single().executable);assertEquals(0,beforeResolve.compareTo(lotQuantity(lot)));passed("resolve_keeps_pending_task_and_does_not_return_stock")
            accept(HealthRequests.complete(resolved.tasks.single(),healthNow()))
            val finished=load(listOf(pigs[2])).pigs.single()
            assertEquals(ConditionStatus.RECOVERED,finished.conditions.single().status);assertEquals("Done",finished.tasks.single().status)
            passed("execute_original_task_after_recovery")
            accept(HealthRequests.resolve(load(pigs.take(2)).pigs.flatMap { it.conditions },ConditionStatus.ENTERED_IN_ERROR,"QA test fixture closure",healthNow()))
            passed("entered_in_error_supported")
            manifest.put("success",true);save()
        } catch(t:Throwable) { manifest.put("success",false).put("failure",t.javaClass.simpleName+": "+t.message);save();throw t }
        finally { client.connectionPool.evictAll();client.dispatcher.executorService.shutdown() }
    }
}
