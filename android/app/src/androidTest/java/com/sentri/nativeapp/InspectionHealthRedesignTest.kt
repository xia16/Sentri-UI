package com.sentri.nativeapp

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.home.HomeUnitOverviewState
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.therapy.*
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/** Isolated UI and receipts; never submits livestock or inventory writes to a real service. */
class InspectionHealthRedesignTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val at = "2026-11-09T01:02:03Z"
    private val entry = ConditionCatalogueItem("cough",null,ConditionKind.SYMPTOM,"咳嗽","Coughing","呼吸","Breathing","BUILTIN",true,1)
    private val other = entry.copy(id="lame",nameCn="跛行",nameEn="Lame",categoryCn="腿和脚",categoryEn="Legs and feet")
    private val case = PigCondition("case-1","pig-1",entry.id,entry.kind,entry.nameCn,entry.nameEn,ConditionCare.MONITOR,"Check tomorrow",ConditionStatus.ACTIVE,3,at,null,null,"G. Hansen")
    private val pigs = (1..3).map { n->PigProfileFixture.pig.copy(id="pig-$n",earTag="A10$n",role="PRODUCTION_SOW",breederProductionStatus="PREGNANT",conditions=emptyList()) }
    private val task = HealthTask("task","therapy","pig-1",case.id,null,3,5,"InProgress",false,null,at,"阿莫西林","Amoxicillin","2.5".toBigDecimal(),"mL")
    private fun sample() = HealthSnapshot(listOf(
        PigHealthWorkspace("pig-1",listOf(case),listOf(task),"ACTIVE"),
        PigHealthWorkspace("pig-2",listOf(case.copy(id="case-2",pigId="pig-2",care=ConditionCare.TREAT_IN_PLACE)),emptyList(),"ACTIVE"),
        PigHealthWorkspace("pig-3",listOf(case.copy(id="case-3",pigId="pig-3",catalogueId=other.id,nameCn=other.nameCn,nameEn=other.nameEn)),emptyList(),"ACTIVE")
    ),listOf(entry,other),emptyList())
    private class Fake(var snapshot:HealthSnapshot) {
        val writes=mutableListOf<HealthRequest>()
        var failLoad=false
        var failSubmit=false
        var changed=0
        val callbacks=InspectionHealthCallbacks(
            load={if(failLoad)error("network") else snapshot},saved={snapshot.requests},
            submit={request->writes+=request;if(failSubmit)error("network")
                var resultId:String?=null
                if(request.operation==HealthOperation.ADD_CATALOGUE) {
                    val input=JSONObject(request.inputJson);resultId="new-condition"
                    snapshot=snapshot.copy(catalogue=snapshot.catalogue+ConditionCatalogueItem(resultId,snapshot.pigs.first().pigId.let { PigProfileFixture.pig.farmId },
                        ConditionKind.valueOf(input.getString("kind")),if(input.isNull("name_cn"))"" else input.getString("name_cn"),if(input.isNull("name_en"))"" else input.getString("name_en"),
                        input.optString("category_cn"),input.optString("category_en"),"FARM",true,1))
                }
                if(request.operation==HealthOperation.ADD_BRAND)resultId="new-brand-lot"
                val result=SavedHealthRequest(request,HealthRequestStatus.ACCEPTED,resultId=resultId)
                snapshot=snapshot.copy(requests=listOf(result));result},changed={changed++})
    }
    private val directory get()=MedicineDirectoryState(
        medications=CachedResult(listOf(TherapyMedication("medicine",pigs[0].farmId,"阿莫西林","Amoxicillin")),DataSource.NETWORK,1),
        treatments=CachedResult(listOf(TherapyTreatment("method","肌肉注射","Intramuscular injection","","")),DataSource.NETWORK,1),
        inventory=CachedResult(TherapyInventory(listOf(TherapyMaterial(TherapyMedication("medicine",pigs[0].farmId,"阿莫西林","Amoxicillin"),"mL",listOf("mL"))), emptyList()),DataSource.NETWORK,1))
    private fun text(cn:String,en:String)=if(context.resources.configuration.locales[0].language=="zh")cn else en
    private var dismissIme: () -> Unit = {}
    @Composable private fun TestTheme(content: @Composable () -> Unit) {
        val focus = androidx.compose.ui.platform.LocalFocusManager.current
        val keyboard = androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
        SideEffect { dismissIme = { focus.clearFocus(); keyboard?.hide() } }
        SentriAppTheme(content=content)
    }
    private fun capture(name:String) {
        compose.runOnIdle { dismissIme() }
        compose.waitForIdle()
        android.os.SystemClock.sleep(400) // Allow the separate keyboard window and press feedback to finish drawing.
        InstrumentationRegistry.getInstrumentation().uiAutomation.waitForIdle(200,2000)
        InstrumentationRegistry.getInstrumentation().runOnMainSync {
            androidx.test.runner.lifecycle.ActivityLifecycleMonitorRegistry.getInstance()
                .getActivitiesInStage(androidx.test.runner.lifecycle.Stage.RESUMED).forEach { activity ->
                    androidx.core.view.WindowCompat.getInsetsController(activity.window, activity.window.decorView).isAppearanceLightStatusBars = true
                }
        }
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap->
            context.openFileOutput("health-redesign-$name.png",0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG,100,it) }
            bitmap.recycle()
        } ?: error("Screenshot unavailable")
    }
    private fun show(draft:InspectionHealthDraft,fake:Fake,count:Int=1,onSaved:()->Unit={},onBack:()->Unit={},
        medicines:MedicineDirectoryState=directory) {
        val state=InspectionHealthState(fake.callbacks)
        compose.setContent { TestTheme { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            InspectionHealthRoute(pigs.take(count),draft,state,medicines,{},pigs[0].farmId,onBack,onSaved,{_,_->})
        } } }
        compose.waitUntil(5000){state.snapshot!=null&&!state.loading}
    }

    @Test fun addConditionSearchCategoryAndReadbackRetainParentAndTickCreatedEntry() {
        val fake=Fake(sample());val draft=InspectionHealthDraft(InspectionHealthAction.RECORD,listOf("pig-1"))
        show(draft,fake)
        compose.onNodeWithTag("health-condition-field").performClick()
        compose.onNodeWithTag("health-catalogue-search").performTextReplacement("Bitten ear QA")
        compose.onNodeWithTag("health-add-condition").performClick()
        compose.onNodeWithTag("health-page").assertExists()
        compose.onNodeWithTag("health-add-condition-name").assertTextContains("Bitten ear QA")
        compose.onNodeWithTag("health-add-condition-save").assertIsNotEnabled()
        capture("condition-add")
        compose.onNodeWithTag("health-add-condition-category").performClick()
        compose.onAllNodesWithTag("row-chevron",useUnmergedTree=true).assertCountEquals(0)
        capture("condition-category")
        compose.onNodeWithTag("health-category-SYMPTOM-Breathing").performClick()
        compose.onNodeWithTag("health-add-condition-save").performClick()
        compose.waitUntil(5000){fake.writes.size==1&&draft.catalogueDraft.contains("SYMPTOM:new-condition")}
        compose.onNodeWithTag("health-catalogue-new-condition").assertIsOn()
        capture("condition-added")
        val input=JSONObject(fake.writes.single().inputJson)
        assertTrue(input.isNull("name_cn"));assertEquals("Bitten ear QA",input.getString("name_en"))
        assertEquals("Breathing",input.getString("category_en"));assertEquals("呼吸",input.getString("category_cn"))
        compose.onNodeWithTag("health-picker-done").performClick()
        compose.runOnIdle{assertEquals(setOf("SYMPTOM:new-condition"),draft.catalogueKeys)}
        compose.onNodeWithTag("health-page").assertExists()
    }
    @Test fun brandZeroAndNegativeLotsRemainSelectableAndAddNeedsOnlyName() {
        val fake=Fake(sample());val draft=InspectionHealthDraft(InspectionHealthAction.TREAT,listOf("pig-1")).apply{medicineId="medicine";dose="2";unit="mL";methodId="method"}
        val zero=TherapyLot("zero","medicine","Zero batch",null,"Zero brand",null,null,null,"0".toBigDecimal(),"0".toBigDecimal())
        val neg=zero.copy(id="negative",displayName="Negative batch",brandEn="Negative brand",available="-5".toBigDecimal(),onHand="-5".toBigDecimal())
        val meds=directory.copy(inventory=directory.inventory!!.copy(value=directory.inventory!!.value.copy(lots=listOf(zero,neg))))
        show(draft,fake,medicines=meds)
        compose.onNodeWithTag("health-brand").performClick()
        compose.onNodeWithTag("health-lot-zero").assertExists();compose.onNodeWithTag("health-lot-negative").performClick()
        compose.runOnIdle{assertEquals("negative",draft.lotId)}
        compose.onNodeWithTag("health-brand").performClick()
        compose.onNodeWithTag("health-brand-search").performTextReplacement("Moxylan QA")
        compose.onNodeWithTag("health-add-brand").performClick()
        compose.onNodeWithTag("health-page").assertExists()
        compose.onNodeWithTag("health-add-brand-save").assertIsEnabled()
        capture("brand-details")
        compose.onNodeWithTag("health-add-brand-days").performTextReplacement("-1")
        compose.onNodeWithTag("health-add-brand-save").assertIsNotEnabled()
        compose.onNodeWithTag("health-add-brand-days").performTextClearance()
        compose.onNodeWithTag("health-add-brand-save").performClick()
        compose.waitUntil(5000){draft.lotId=="new-brand-lot"}
        val input=JSONObject(fake.writes.single().inputJson)
        assertEquals("Moxylan QA",input.getString("brand_en"));assertFalse(input.has("quantity"));assertFalse(input.has("withdrawal_days"))
        assertEquals("2",draft.dose);assertEquals("method",draft.methodId)
        // Reopening must not auto-select or dismiss from a stale accepted add receipt.
        compose.onNodeWithTag("health-brand").performClick();compose.onNodeWithTag("health-brand-search").assertIsDisplayed()
    }
    @Test fun methodPickerGroupsRepeatedNamesAndSavesTheChosenSpecificRoute() {
        val im=TherapyTreatment("im","注射","Injection","肌肉注射","Intramuscular injection")
        val methods=listOf(im,im.copy(id="im-copy"),
            im.copy(id="sc",detailChinese="皮下注射",detailEnglish="Subcutaneous injection"),
            TherapyTreatment("water","口服","Oral","饮水","Drinking water"),
            TherapyTreatment("vein","输液","Infusion","耳静脉","Ear vein"),
            TherapyTreatment("spray","外用","Topical","喷雾","Spray"),
            TherapyTreatment("warm","物理","Physical","热敷","Hot compress"),
            TherapyTreatment("clean","手术","Surgical","清创","Wound cleaning"))
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.TREAT,listOf("pig-1")).apply {
            medicineId="medicine";methodId="im-copy";dose="2.5";unit="mL";note="Keep this draft"
        }
        show(draft,fake,medicines=directory.copy(treatments=CachedResult(methods,DataSource.NETWORK,1)))
        compose.onNodeWithTag("health-method").assert(hasAnyDescendant(hasText(text("肌肉注射","Intramuscular injection")))).performClick()
        compose.onNodeWithTag("health-page").assertExists()
        compose.onAllNodesWithText(text("注射","Injection"),substring=false).assertCountEquals(1)
        capture("method-groups")
        compose.onNodeWithText(text("注射","Injection")).performClick()
        compose.onAllNodesWithText(text("肌肉注射","Intramuscular injection"),substring=false).assertCountEquals(1)
        compose.onNodeWithText(text("皮下注射","Subcutaneous injection")).assertIsDisplayed()
        compose.onAllNodesWithTag("row-chevron",useUnmergedTree=true).assertCountEquals(0)
        capture("method-specific-routes")
        compose.onNodeWithText(text("肌肉注射","Intramuscular injection")).performClick()
        compose.runOnIdle { assertEquals("im-copy",draft.methodId) } // Preserve the selected alias, rather than silently replacing its ID.
        compose.onNodeWithTag("health-method").performClick()
        compose.onNodeWithText(text("注射","Injection")).performClick()
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithTag("treatment-method-groups").assertExists()
        compose.onNodeWithText(text("注射","Injection")).performClick()
        compose.onNodeWithText(text("皮下注射","Subcutaneous injection")).performClick()
        compose.onNodeWithTag("health-method").assert(hasAnyDescendant(hasText(text("皮下注射","Subcutaneous injection"))))
        compose.onNodeWithTag("health-dose").assertTextContains("2.5")
        compose.onNodeWithTag("health-note").assertTextContains("Keep this draft")
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil { fake.writes.size==1 }
        assertEquals("sc",JSONObject(fake.writes.single().inputJson).getJSONObject("therapy").getString("treatment_id"))
    }
    @Test fun medicinePickerRestoresCategoriesSearchAndKeepsTheTreatmentDraft() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.TREAT,listOf("pig-1")).apply {
            dose="2.5";unit="mL";note="Keep this draft"
        }
        show(draft,fake)
        compose.onNodeWithTag("health-medicine").performClick()
        compose.onNodeWithTag("health-page").assertExists()
        compose.onNodeWithTag("treatment-medicine-search").assertIsDisplayed()
        compose.onNodeWithTag("treatment-recent-group").assertDoesNotExist()
        compose.onNodeWithTag("treatment-categories-group").assertExists()
        capture("medicine-categories")
        compose.onNodeWithText(context.getString(R.string.treatment_category_antibiotics_full)).performClick()
        compose.onNodeWithText(text("阿莫西林","Amoxicillin")).assertIsDisplayed()
        compose.onNodeWithText(text("氨苄西林","Ampicillin")).assertDoesNotExist()
        compose.onAllNodesWithTag("row-chevron",useUnmergedTree=true).assertCountEquals(0)
        capture("medicine-antibiotics")
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithTag("treatment-categories-group").assertExists()
        compose.onNodeWithTag("treatment-medicine-search").performTextReplacement("Amoxicillin")
        compose.onNode(hasText(text("阿莫西林","Amoxicillin")) and hasClickAction() and !hasSetTextAction()).performClick()
        compose.runOnIdle { assertEquals("medicine",draft.medicineId);assertEquals("2.5",draft.dose);assertEquals("Keep this draft",draft.note) }
        compose.onNodeWithTag("health-medicine").performClick()
        compose.onNodeWithTag("treatment-recent-group").assertDoesNotExist() // Picking alone is not a saved treatment.
        compose.onNodeWithTag("treatment-medicine-search").performTextReplacement("Ampicillin")
        compose.onNodeWithText(context.getString(R.string.treatment_draft_no_medicine)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.med_add_named,"Ampicillin")).assertDoesNotExist()
        compose.onNodeWithContentDescription(context.getString(R.string.home_close)).performClick()
        compose.onNodeWithTag("health-dose").assertTextContains("2.5")
        assertTrue(fake.writes.isEmpty())
    }
    @Test fun medicinePickerRestoresThreeDistinctAcceptedRecentsFromTheFarmJournal() {
        val medicines=listOf(TherapyMedication("amox",pigs[0].farmId,"阿莫西林","Amoxicillin"),
            TherapyMedication("tula",pigs[0].farmId,"泰拉霉素","Tulathromycin"),
            TherapyMedication("melo",pigs[0].farmId,"美洛昔康","Meloxicam"),
            TherapyMedication("pen",pigs[0].farmId,"青霉素","Penicillin"),
            TherapyMedication("foreign","another-farm","异厂药品","Foreign medicine"))
        fun saved(id:String,status:HealthRequestStatus=HealthRequestStatus.ACCEPTED)=SavedHealthRequest(
            HealthRequests.treatment("pig-1",null,PrescriptionTherapyInput("method",id,null,"2.5".toBigDecimal(),"mL",at),at),status)
        val name="health-medicine-recents-ui-test.db"
        context.deleteDatabase(name)
        HealthOutbox(context,name).use { db->
            listOf(saved("pen"),saved("tula"),saved("amox"),saved("melo"),saved("tula"),saved("removed"),saved("foreign"),
                saved("pen",HealthRequestStatus.REJECTED),saved("pen",HealthRequestStatus.PENDING)).forEach{db.save(PigProfileFixture.scope,it)}
        }
        val recent=HealthOutbox(context,name).use { db->
            assertTrue(db.list(PigProfileFixture.scope.copy(farmId="another-farm")).isEmpty())
            db.list(PigProfileFixture.scope)
        }
        assertEquals(listOf("tula","melo","amox"),recentHealthMedicineIds(recent,medicines.filter{it.farmId==pigs[0].farmId}.map{it.id}.toSet()))
        // Keep the pending request out of the form's write guard; it was tested above as not recent.
        val fake=Fake(sample().copy(requests=recent.filter{it.status!=HealthRequestStatus.PENDING}))
        val draft=InspectionHealthDraft(InspectionHealthAction.TREAT,listOf("pig-1"))
        show(draft,fake,medicines=directory.copy(medications=CachedResult(medicines,DataSource.NETWORK,1)))
        compose.onNodeWithTag("health-medicine").performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_picker_recent)).assertIsDisplayed()
        compose.onNodeWithTag("treatment-recent-group").assertIsDisplayed()
        compose.onNodeWithTag("treatment-categories-group").assertExists()
        listOf("泰拉霉素" to "Tulathromycin","美洛昔康" to "Meloxicam","阿莫西林" to "Amoxicillin").forEach{(cn,en)->
            compose.onNode(hasText(text(cn,en),substring=false) and hasAnyAncestor(hasTestTag("treatment-recent-group"))).assertIsDisplayed()
        }
        compose.onNodeWithText(text("青霉素","Penicillin")).assertDoesNotExist()
        compose.onNodeWithText(text("异厂药品","Foreign medicine")).assertDoesNotExist()
        capture("medicine-recent-categories")
        compose.onNode(hasText(text("美洛昔康","Meloxicam"),substring=false) and hasAnyAncestor(hasTestTag("treatment-recent-group"))).performClick()
        compose.runOnIdle{assertEquals("melo",draft.medicineId)}
        assertTrue(fake.writes.isEmpty())
        context.deleteDatabase(name)
    }
    @Test fun sharedHealthEntryWorksWithoutPreviewAndReturnsAnAcceptedReceipt() {
        val fake = Fake(sample())
        val pig = pigs[0].copy(conditions = listOf(case))
        val unit = FarmUnit("unit", pig.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
        val walk = InspectionWalkState(PigProfileFixture.lease, unit, selectedPigs = mapOf(pig.id to pig))
        var closed by mutableStateOf(false)
        var received by mutableStateOf<SavedHealthRequest?>(null)
        compose.setContent { TestTheme { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            InspectionWalkScreen(unit, walk, {}, {}, {}, {}, {}, healthCallbacks = fake.callbacks,
                actionEntry = InspectionActionEntry("farrowing-entry", unit.id, setOf(pig.id), InspectionVerifyAction.RESOLVE),
                onActionEntryClosed = { closed = true }, enableActionVerification = false,
                onActionEntryHealthSaved = { id, receipt ->
                    assertEquals("farrowing-entry", id)
                    received = receipt
                })
        } } }
        compose.waitUntil(5_000) { compose.onNodeWithTag("health-target").isDisplayed() }
        compose.onNodeWithTag("health-target").performClick()
        compose.onNode(hasText(text("咳嗽", "Coughing")) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-outcome").performClick()
        compose.onNode(hasText(context.getString(healthStatusLabel(ConditionStatus.RECOVERED))) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil(5_000) { received != null && closed }
        assertEquals(1, fake.writes.size)
        assertEquals(HealthRequestStatus.ACCEPTED, received?.status)
        assertEquals(fake.writes.single().operationId, received?.request?.operationId)
        assertEquals(listOf(pig.id), received?.request?.pigIds)
        assertEquals(HealthOperation.RESOLVE, received?.request?.operation)
    }
    @Test fun externalSowProfileUsesSharedPageAndReturnsToHost() {
        val pig = pigs[0]
        val unit = FarmUnit("unit", pig.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
        val walk = InspectionWalkState(PigProfileFixture.lease, unit, pigDetailId = pig.id,
            pigDetail = CachedResult(pig, DataSource.CACHE, 1))
        var opened: String? = null
        var returned by mutableStateOf(false)
        var rosterLoads = 0
        compose.setContent { TestTheme { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            InspectionWalkScreen(unit, walk, {}, {}, {}, {}, {}, profileEntry = pig,
                onPigOpen = { opened = it }, onExternalProfileClosed = { returned = true },
                onFilterOpen = { rosterLoads++ })
        } } }
        compose.onNodeWithTag("inspection-pig-page").assertIsDisplayed()
        compose.runOnIdle { assertEquals(pig.id, opened); assertEquals(0, rosterLoads) }
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.waitUntil(5_000) { returned }
        // Content remains visible while the enclosing host animates back to the sow sheet.
        compose.onNodeWithTag("inspection-pig-page").assertIsDisplayed()
    }
    @Test fun markedHomePigOpensProfileAndOnlyOpensFindingOnTap() {
        val fake = Fake(sample())
        val pig = pigs.first().copy(conditions = listOf(case))
        val unit = FarmUnit("unit", pig.farmId, "七单元", "Unit 7", "Z-S-U", "AnimalHousing")
        val walk = InspectionWalkState(PigProfileFixture.lease, unit, pigDetailId = pig.id,
            pigDetail = CachedResult(pig, DataSource.CACHE, 1))
        var returned = false
        compose.setContent { TestTheme { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            InspectionWalkScreen(unit, walk, {}, {}, {}, {}, {}, profileEntry = pig, initialFindingId = case.id,
                healthCallbacks = fake.callbacks, onExternalProfileClosed = { returned = true })
        } } }
        compose.onNodeWithTag("inspection-pig-page").assertIsDisplayed()
        val condition = text("咳嗽", "Coughing")
        compose.onNodeWithText(condition).assertIsDisplayed()
        capture("pr318-marked-profile")
        compose.onNodeWithText(condition).performClick()
        compose.waitForIdle()
        compose.onAllNodesWithText(context.getString(R.string.home_back)).onLast().performClick()
        compose.onNodeWithTag("inspection-pig-page").assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.runOnIdle { assertTrue(returned); assertTrue(fake.writes.isEmpty()) }
    }
    @Test fun recordRequiresExplicitCareAndUsesCascadeDraft() {
        val fake=Fake(sample().copy(pigs=sample().pigs.map{it.copy(conditions=emptyList())}))
        val draft=InspectionHealthDraft(InspectionHealthAction.RECORD,listOf("pig-1"))
        show(draft,fake)
        compose.onNodeWithTag("health-save").assertIsNotEnabled()
        capture("condition-empty")
        compose.onNodeWithTag("health-condition-field").performClick()
        compose.onNodeWithText(text("呼吸","Breathing")).performClick()
        compose.onNodeWithTag("health-catalogue-cough").performClick()
        capture("condition-picker")
        val backBounds = compose.onNodeWithText(context.getString(R.string.home_back), useUnmergedTree = true).fetchSemanticsNode().boundsInRoot
        assertTrue(backBounds.height <= 28 * context.resources.displayMetrics.density)
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithTag("health-catalogue-cough").assertDoesNotExist()
        compose.onNodeWithText(text("呼吸","Breathing")).performClick()
        compose.onNodeWithTag("health-catalogue-cough").assertIsOn()
        compose.onNodeWithTag("health-picker-done").performClick()
        compose.onNodeWithTag("health-save").assertIsNotEnabled()
        compose.onNodeWithTag("health-care").performClick()
        compose.onNode(hasText(context.getString(R.string.inspection_verify_monitor)) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-note").performTextInput("Morning check")
        capture("condition-ready")
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil { fake.writes.size==1 }
        val input=JSONObject(fake.writes.single().inputJson)
        assertEquals("MONITOR",input.getJSONArray("conditions").getJSONObject(0).getString("care"))
        assertEquals("Morning check",input.getJSONArray("conditions").getJSONObject(0).getString("note"))
    }
    @Test fun recordPageStaysMountedUnderConditionAndCarePickers() {
        val breathing=listOf(entry,entry.copy(id="breathing-hard",nameCn="呼吸困难",nameEn="Breathing hard"),
            entry.copy(id="sneeze",nameCn="打喷嚏",nameEn="Sneezing"),entry.copy(id="nasal",nameCn="流鼻涕",nameEn="Nasal discharge"),
            entry.copy(id="fast-breath",nameCn="呼吸急促",nameEn="Rapid breathing"))
        val fake=Fake(sample().copy(catalogue=breathing+other))
        val draft=InspectionHealthDraft(InspectionHealthAction.RECORD,listOf("pig-1"))
        show(draft,fake)
        compose.onNodeWithTag("health-note").performTextReplacement("Retain this page")
        compose.onNodeWithTag("health-condition-field").performClick()
        compose.onNodeWithTag("health-page").assertExists()
        compose.onNodeWithTag("health-group-health",useUnmergedTree=true).assertExists()
        compose.onNodeWithText(context.getString(R.string.hu_on_pigs)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.hu_catalogue)).assertDoesNotExist()
        capture("condition-root-retained")
        compose.onNodeWithText(text("呼吸","Breathing")).performClick()
        compose.onNodeWithTag("health-catalogue-cough").performClick()
        capture("condition-category-retained")
        compose.onNodeWithTag("health-picker-done").performClick()
        compose.onNodeWithTag("health-note").assertTextContains("Retain this page")
        compose.onNodeWithTag("health-care").performClick()
        compose.onNodeWithTag("health-page").assertExists()
        compose.onAllNodesWithTag("row-chevron",useUnmergedTree=true).assertCountEquals(0)
        compose.onAllNodesWithTag("choice-divider",useUnmergedTree=true).assertCountEquals(4)
        capture("care-choices-retained")
        compose.onNode(hasText(context.getString(R.string.inspection_verify_treat)) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-note").assertTextContains("Retain this page")
        assertEquals(ConditionCare.TREAT_IN_PLACE,draft.care)
    }
    @Test fun recentConditionsUseOnlyAcceptedRecordsPersistAndKeepThreeDistinctActiveItems() {
        val third=entry.copy(id="fever",nameEn="Fever",nameCn="发热")
        val fourth=entry.copy(id="pale",nameEn="Pale",nameCn="苍白")
        val retired=entry.copy(id="retired",active=false)
        val name="health-recents-ui-test.db"
        context.deleteDatabase(name)
        val all=listOf(entry,other,third,fourth,retired)
        fun saved(e:ConditionCatalogueItem,status:HealthRequestStatus)=SavedHealthRequest(
            HealthRequests.record(listOf("pig-1"),listOf(e.copy(active=true)),ConditionCare.MONITOR,"",at),status)
        HealthOutbox(context,name).use { db->
            listOf(saved(entry,HealthRequestStatus.ACCEPTED),saved(other,HealthRequestStatus.ACCEPTED),
                saved(third,HealthRequestStatus.ACCEPTED),saved(fourth,HealthRequestStatus.ACCEPTED),
                saved(other,HealthRequestStatus.ACCEPTED),saved(retired,HealthRequestStatus.ACCEPTED),
                saved(entry,HealthRequestStatus.REJECTED),saved(entry,HealthRequestStatus.PENDING)).forEach{db.save(PigProfileFixture.scope,it)}
        }
        val recent=HealthOutbox(context,name).use { db->
            assertTrue(recentHealthConditions(db.list(PigProfileFixture.scope.copy(farmId="another-farm")),all).isEmpty())
            db.list(PigProfileFixture.scope).filter{it.status==HealthRequestStatus.ACCEPTED}
        }
        assertEquals(listOf(other.id,fourth.id,third.id),recentHealthConditions(recent,all).map{it.id})
        val fake=Fake(sample().copy(catalogue=all,requests=recent))
        show(InspectionHealthDraft(InspectionHealthAction.RECORD,listOf("pig-1")),fake)
        compose.onNodeWithTag("health-condition-field").performClick()
        compose.onNodeWithTag("health-group-clock",useUnmergedTree=true).assertExists()
        listOf(other,fourth,third).forEach{compose.onNodeWithTag("health-catalogue-${it.id}").assertExists()}
        compose.onNodeWithTag("health-catalogue-cough").assertDoesNotExist()
        capture("condition-recent-three")
        context.deleteDatabase(name)
    }
    @Test fun anyCareCanBeSavedForTheOnlyCaseWithoutACatalogueLookup() {
        val fake=Fake(sample().copy(catalogue=emptyList()))
        val draft=InspectionHealthDraft(InspectionHealthAction.CARE,listOf("pig-1"))
        show(draft,fake)
        compose.waitUntil{draft.target==entry.referenceKey()}
        ConditionCare.entries.forEach { care->
            compose.onNodeWithTag("health-care").performClick()
            compose.onNode(hasText(context.getString(healthCareLabel(care))) and hasClickAction()).performClick()
            compose.onNodeWithTag("health-save").assertIsEnabled()
        }
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil{fake.writes.size==1}
        val input=JSONObject(fake.writes.single().inputJson)
        assertEquals(case.id,input.getString("condition_id"))
        assertFalse(input.getJSONObject("patch").has("catalogue_ref"))
        assertEquals("MOVE_TO_HOSPITAL_PEN",input.getJSONObject("patch").getString("care"))
    }
    @Test fun unchangedCareCanFinishWithoutWritingOrInventingAnAcceptedReceipt() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.CARE,listOf("pig-1")).apply{care=ConditionCare.MONITOR}
        var returned=false
        var saved=0
        show(draft,fake,onSaved={saved++},onBack={returned=true})
        compose.onNodeWithTag("health-save").assertIsEnabled().performClick()
        compose.waitUntil{returned}
        assertTrue(fake.writes.isEmpty())
        assertEquals(0,saved)
    }
    @Test fun careNoteSheetDiscardsBackAppliesDoneAndCanClearAnExistingNote() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.CARE,listOf("pig-1")).apply{care=ConditionCare.MONITOR;note="Existing note"}
        show(draft,fake)
        compose.onNodeWithText("Existing note").performClick()
        compose.onNodeWithTag("health-note").performTextReplacement("Discard this")
        capture("care-note-editor")
        compose.onNodeWithText(context.getString(R.string.home_back)).performClick()
        assertEquals("Existing note",draft.note)
        compose.onNodeWithText("Existing note").performClick()
        compose.onNodeWithTag("health-note").performTextReplacement("")
        compose.onNodeWithTag("health-note-done").performClick()
        compose.waitUntil(5000){!draft.noteOpen}
        assertEquals("",draft.note)
        compose.onNodeWithTag("health-save").assertIsEnabled().performClick()
        compose.waitUntil{fake.writes.size==1}
        assertEquals("",JSONObject(fake.writes.single().inputJson).getJSONObject("patch").getString("note"))
    }
    @Test fun resolveChoicesHaveOnlySelectedCheckAndNoteUsesASeparateSheet() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.RESOLVE,listOf("pig-1"))
        show(draft,fake)
        compose.onNodeWithTag("health-target").performClick()
        compose.onAllNodesWithTag("row-chevron",useUnmergedTree=true).assertCountEquals(0)
        compose.onNodeWithText(context.getString(R.string.hu_condition)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.treatment_draft_condition)).assertDoesNotExist()
        capture("resolve-condition-choice")
        compose.onNode(hasText(text("咳嗽","Coughing")) and hasClickAction()).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_verify_note)).performClick()
        compose.onNodeWithTag("health-note").performTextReplacement("Rechecked today")
        capture("resolve-note-editor")
        compose.onNodeWithTag("health-note-done").performClick()
        compose.onNodeWithTag("health-note").assertDoesNotExist()
        assertEquals("Rechecked today",draft.note)
    }
    @Test fun doseEntryFollowsSharedAmountAndRemovalKeepsRemainingDraft() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.TREAT,pigs.map{it.id}).apply{
            medicineId="medicine";methodId="method";unit="mL"
        }
        show(draft,fake,3)
        compose.onNodeWithTag("health-adjust-doses").assertDoesNotExist()
        capture("refine-treat-no-dose")
        compose.onNodeWithTag("health-dose").performTextReplacement("2.5")
        compose.onNodeWithTag("health-adjust-doses").performScrollTo().assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.hu_dose_each_summary,3,"2.5 mL")).assertIsDisplayed()
        capture("refine-treat-shared-dose")
        compose.onNodeWithTag("health-adjust-doses").performClick()
        capture("refine-dose-shared")
        compose.onNodeWithTag("health-own-dose-pig-2").performTextReplacement("3")
        compose.onNodeWithText(context.getString(R.string.hu_dose_adjusted)).assertIsDisplayed()
        capture("refine-dose-adjusted")
        compose.onNodeWithTag("health-own-dose-pig-2").performTextReplacement("")
        compose.onNodeWithTag("health-own-dose-pig-2").assert(hasText("2.5"))
        compose.runOnIdle { assertFalse("pig-2" in draft.ownDoses) }
        compose.onNodeWithTag("health-own-dose-pig-2").performTextReplacement("3")
        compose.onNodeWithContentDescription(context.getString(R.string.treatment_draft_search_pigs))
            .performTextReplacement("A102")
        compose.onNodeWithTag("health-own-dose-pig-1").assertDoesNotExist()
        compose.onNodeWithTag("health-own-dose-pig-2").assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.treatment_draft_search_pigs))
            .performTextReplacement("")
        compose.onNodeWithTag("health-dose-remove-mode").performClick()
        compose.onNodeWithTag("health-own-dose-pig-2").assertDoesNotExist()
        compose.onNodeWithTag("health-dose-remove-pig-2").assertIsDisplayed()
        capture("refine-remove-pigs")
        compose.onNodeWithTag("health-dose-remove-pig-2").performClick()
        compose.runOnIdle { assertEquals(setOf("pig-2"),draft.excluded);assertTrue(draft.ownDoses.isEmpty()) }
        compose.onNodeWithTag("health-dose-remove-mode").performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithTag("health-save").assertIsEnabled()
        compose.onNodeWithTag("health-dose").performTextReplacement("4")
        compose.onNodeWithTag("health-adjust-doses").performScrollTo().performClick()
        compose.onNodeWithTag("health-own-dose-pig-1").assert(hasText("4"))
        compose.onNodeWithTag("health-own-dose-pig-3").assert(hasText("4"))
        compose.onNodeWithTag("health-dose-remove-mode").performClick()
        compose.onNodeWithTag("health-dose-remove-pig-1").performClick()
        compose.onNodeWithTag("health-dose-remove-mode").assertDoesNotExist()
        compose.onNodeWithTag("health-own-dose-pig-3").assertIsDisplayed()
        compose.runOnIdle { assertTrue(fake.writes.isEmpty()) }
    }

    @Test fun treatmentDosePageSavesUnequalDosesInOneAtomicWrite() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.TREAT,pigs.take(2).map{it.id}).apply{
            medicineId="medicine";methodId="method";dose="2.5";unit="mL";target=entry.referenceKey()
        }
        show(draft,fake,2)
        compose.onNodeWithTag("health-save").assertIsEnabled()
        capture("treat-ready")
        compose.onNodeWithTag("health-adjust-doses").performScrollTo().performClick()
        compose.onNodeWithTag("health-own-dose-pig-2").performTextReplacement("3")
        capture("dose-per-pig")
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.onNodeWithTag("health-save").assertIsEnabled()
        capture("treat-unequal-ready")
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil{fake.writes.size==1}
        val input=JSONObject(fake.writes.single().inputJson)
        assertEquals(2,input.getJSONArray("targets").length())
        assertEquals("case-2",input.getJSONArray("targets").getJSONObject(1).getString("condition_id"))
        assertEquals(1,input.getJSONObject("therapy").getInt("times"))
        assertTrue(input.getBoolean("execute_immediately"))
        val overrides=input.getJSONArray("target_doses")
        assertEquals(1,overrides.length())
        assertEquals("pig-2",overrides.getJSONObject(0).getString("target_id"))
        assertEquals("3",overrides.getJSONObject(0).getString("dosage"))
    }
    @Test fun careUnionPreviewLeavesNonMatchesUnchangedAndExcludesExistingCare() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.CARE,pigs.map{it.id}).apply{target=entry.referenceKey();care=ConditionCare.MOVE_TO_HOSPITAL_PEN}
        show(draft,fake,3)
        compose.onNodeWithTag("health-save").assertIsEnabled()
        compose.onNodeWithText(context.getString(R.string.hu_no_matching_condition)).assertIsDisplayed()
        capture("care-bulk-ready")
        compose.onNodeWithTag("health-include-pig-2").performClick()
        compose.onNodeWithTag("health-save").assertIsEnabled()
        capture("care-bulk-one-change")
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil{fake.writes.size==1}
        assertEquals("case-1",JSONObject(fake.writes.single().inputJson).getString("condition_id"))
    }
    @Test fun bulkResolveSavesOnlyMatchingIncludedCases() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.RESOLVE,pigs.map{it.id}).apply{target=entry.referenceKey();outcome=ConditionStatus.RECOVERED}
        show(draft,fake,3)
        compose.onNodeWithTag("health-save").assertTextContains(context.getString(R.string.hu_save_pigs,2))
        capture("resolve-bulk")
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil{fake.writes.size==1}
        val input=JSONObject(fake.writes.single().inputJson)
        assertEquals(2,input.getJSONArray("items").length())
        assertEquals("RECOVERED",input.getString("outcome"))
        assertEquals(HealthOperation.RESOLVE,fake.writes.single().operation)
    }
    @Test fun findingEditPreservesCaseIdentity() {
        val fake=Fake(sample())
        val state=InspectionHealthState(fake.callbacks)
        var draft by mutableStateOf(InspectionHealthDraft(InspectionHealthAction.FINDING,listOf("pig-1"),case.id))
        compose.setContent { TestTheme { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            key(draft){InspectionHealthRoute(pigs.take(1),draft,state,directory,{},pigs[0].farmId,{}, {}, {action,id->draft=InspectionHealthDraft(action,listOf("pig-1"),id)})}
        } } }
        compose.waitUntil{state.snapshot!=null&&!state.loading}
        capture("finding")
        compose.onNode(hasText(context.getString(R.string.hu_edit_finding)) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-note").assertDoesNotExist()
        compose.onNodeWithText("Check tomorrow").performClick()
        compose.onNodeWithTag("health-note").performTextReplacement("Rechecked")
        capture("finding-note-editor")
        compose.onNodeWithTag("health-note-done").performClick()
        capture("finding-edit")
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil{fake.writes.size==1}
        assertEquals(case.id,JSONObject(fake.writes.single().inputJson).getString("condition_id"))
    }
    @Test fun closedCaseStillShowsExecutableTaskWithoutPrescription() {
        val fake=Fake(sample().let{s->s.copy(pigs=s.pigs.map{p->p.copy(conditions=p.conditions.map{it.copy(status=ConditionStatus.RECOVERED)})})})
        show(InspectionHealthDraft(InspectionHealthAction.TASKS,listOf("pig-1"),case.id),fake)
        compose.onNodeWithTag("health-execute-task").performScrollTo().assertIsEnabled()
        capture("closed-case-task")
        compose.onNodeWithTag("health-execute-task").performClick()
        compose.waitUntil{fake.writes.size==1}
        assertEquals(3,JSONObject(fake.writes.single().inputJson).getJSONArray("rounds").getJSONObject(0).getInt("expected_round"))
        assertEquals(HealthOperation.COMPLETE_TASK,fake.writes.single().operation)
    }
    @Test fun singleCareAndResolveFollowDrawerPresentation() {
        val fake=Fake(sample())
        val state=InspectionHealthState(fake.callbacks)
        var draft by mutableStateOf(InspectionHealthDraft(InspectionHealthAction.CARE,listOf("pig-1")).apply{target=entry.referenceKey();care=ConditionCare.TREAT_IN_PLACE})
        compose.setContent { TestTheme { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            key(draft){InspectionHealthRoute(pigs.take(1),draft,state,directory,{},pigs[0].farmId,{}, {}, {_,_->})}
        } } }
        compose.waitUntil{state.snapshot!=null&&!state.loading}
        compose.onNodeWithTag("health-page").assertDoesNotExist()
        capture("care-single")
        compose.runOnIdle{draft=InspectionHealthDraft(InspectionHealthAction.RESOLVE,listOf("pig-1")).apply{target=entry.referenceKey();outcome=ConditionStatus.ENTERED_IN_ERROR}}
        compose.waitForIdle()
        capture("resolve-single")
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil{fake.writes.size==1}
        assertEquals("ENTERED_IN_ERROR",JSONObject(fake.writes.single().inputJson).getString("outcome"))
    }
    @Test fun acceptedRefreshFailureNeverOffersWriteRetry()=runBlocking {
        val fake=Fake(sample())
        val state=InspectionHealthState(fake.callbacks)
        state.refresh(listOf("pig-1"))
        fake.failLoad=true
        val request=HealthRequests.resolve(listOf(case),ConditionStatus.RECOVERED,"",at)
        assertFalse(state.send(request,listOf("pig-1")))
        assertTrue(state.acceptedAwaitingRefresh)
        assertTrue(state.retryable(listOf("pig-1")).isEmpty())
        assertFalse(state.send(request,listOf("pig-1")))
        assertEquals(1,fake.writes.size)
        fake.failLoad=false
        assertTrue(state.refresh(listOf("pig-1")))
        assertFalse(state.acceptedAwaitingRefresh)
    }
    @Test fun unknownRetryKeepsFrozenInputAndCanRecoverWithoutCurrentReads()=runBlocking {
        val fake=Fake(sample())
        val state=InspectionHealthState(fake.callbacks)
        state.refresh(listOf("pig-1"))
        fake.failSubmit=true
        val request=HealthRequests.complete(task,at)
        assertFalse(state.send(request,listOf("pig-1")))
        assertEquals(request,state.retryable(listOf("pig-1")).single().request)
        fake.failSubmit=false
        assertTrue(state.send(state.retryable(listOf("pig-1")).single().request,listOf("pig-1")))
        assertEquals(listOf(request,request),fake.writes)
        assertTrue(state.writable)
    }
    @Test fun unionUsesIdentityAndSkipsUnchangedAndExcludedPigs() {
        val snapshot=sample()
        assertEquals(setOf(entry.referenceKey(),other.referenceKey()),healthFindingOptions(snapshot,pigs.map{it.id}.toSet()).map{it.referenceKey()}.toSet())
        val draft=InspectionHealthDraft(InspectionHealthAction.CARE,pigs.map{it.id}).apply{target=entry.referenceKey();care=ConditionCare.MONITOR}
        assertEquals(listOf("case-2"),healthChangedFindings(snapshot,draft).map{it.id})
        draft.excluded=setOf("pig-2")
        assertTrue(healthChangedFindings(snapshot,draft).isEmpty())
    }
    @Test fun inspectionProfileNavigatesIntoFindingAndTreatmentPage() {
        val fake=Fake(sample())
        val pig=pigs[0].copy(conditions=listOf(case))
        val unit=FarmUnit("unit",pig.farmId,"七单元","Unit 7","Z-S-U","AnimalHousing")
        val request=PigProfileRequest(unitId=unit.id)
        val walk=InspectionWalkState(PigProfileFixture.lease,unit,
            page=CachedResult(PigProfilePage(request,listOf(pig),1),DataSource.NETWORK,1),
            completeRoster=CachedResult(UnitPigProfileRoster(unit.id,listOf(pig),1),DataSource.NETWORK,1),
            pigDetailId=pig.id,pigDetail=CachedResult(pig,DataSource.NETWORK,1))
        compose.setContent { TestTheme { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            InspectionWalkScreen(unit,walk,{},{},{},{},{},healthCallbacks=fake.callbacks,
                medicineDirectory=directory,enableActionVerification=false)
        } } }
        compose.onNodeWithText("A101").performScrollTo().performClick()
        compose.onNodeWithTag("inspection-pig-page").assertIsDisplayed()
        capture("profile")
        compose.onNode(hasText(text("咳嗽","Coughing")) and hasClickAction()).performScrollTo().performClick()
        compose.onNode(hasText(context.getString(R.string.hu_edit_finding)) and hasClickAction()).assertIsDisplayed()
        capture("profile-finding")
        compose.onNode(hasText(context.getString(R.string.treatment_draft_title)) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-medicine").assertIsDisplayed()
        compose.onNodeWithTag("health-page").assertIsDisplayed()
        capture("profile-treat")
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.onNode(hasText(context.getString(R.string.hu_edit_finding)) and hasClickAction()).assertIsDisplayed()
        assertTrue(fake.writes.isEmpty())
        compose.onNode(hasText(context.getString(R.string.treatment_draft_title)) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-medicine").performClick()
        compose.onNodeWithText(context.getString(R.string.treatment_category_antibiotics_full)).performClick()
        compose.onNode(hasText(text("阿莫西林","Amoxicillin")) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-method").performClick()
        compose.onNode(hasText(text("肌肉注射","Intramuscular injection")) and hasClickAction()).performClick()
        compose.onNodeWithTag("health-dose").performTextReplacement("2.5")
        compose.onNodeWithTag("health-unit").performClick()
        compose.onNode(hasText("mL") and hasClickAction()).performClick()
        compose.waitUntil(5000) { compose.onAllNodesWithTag("health-save").fetchSemanticsNodes().size == 1 }
        compose.onNodeWithTag("health-save").performClick()
        compose.waitUntil { fake.writes.size == 1 }
        compose.onNodeWithText(context.getString(R.string.hu_treatment_recorded)).assertIsDisplayed()
        compose.onNodeWithTag("health-saved-feedback").assertIsDisplayed()
        val feedbackBounds = compose.onNodeWithTag("health-saved-feedback").fetchSemanticsNode().boundsInRoot
        val backButtonBounds = compose.onNodeWithText(context.getString(R.string.home_back)).fetchSemanticsNode().boundsInRoot
        assertTrue("Receipt must not be covered by the Back button", feedbackBounds.bottom <= backButtonBounds.top)
        compose.onNode(hasText(context.getString(R.string.hu_edit_finding)) and hasClickAction()).assertIsDisplayed()
        compose.mainClock.autoAdvance = false
        try { capture("treat-saved") } finally { compose.mainClock.autoAdvance = true }
        assertEquals(case.id, JSONObject(fake.writes.single().inputJson).getJSONArray("targets").getJSONObject(0).getString("condition_id"))
    }
    @Test fun acceptedButRefreshFailedSurfaceHasOnlyQueryRetry() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.RESOLVE,listOf("pig-1")).apply{target=entry.referenceKey();outcome=ConditionStatus.RECOVERED}
        show(draft,fake)
        compose.runOnIdle { fake.failLoad=true }
        compose.onNodeWithTag("health-save").performClick()
        compose.onNodeWithText(context.getString(R.string.hu_saved_refresh_failed)).assertIsDisplayed()
        compose.onNodeWithTag("health-retry-original").assertDoesNotExist()
        capture("accepted-refresh-failed")
        compose.runOnIdle { fake.failLoad=false }
        compose.onNodeWithText(context.getString(R.string.inspection_retry)).performClick()
        compose.waitForIdle()
        assertEquals(1,fake.writes.size)
    }
    @Test fun staleTreatmentConditionCannotBecomeUnlinkedTreatment() {
        val fake=Fake(sample().copy(pigs=sample().pigs.map{it.copy(conditions=emptyList())}))
        val draft=InspectionHealthDraft(InspectionHealthAction.TREAT,listOf("pig-1"),case.id).apply{
            medicineId="medicine";methodId="method";dose="2.5";unit="mL"
        }
        show(draft,fake)
        compose.onNodeWithTag("health-save").assertIsNotEnabled()
        assertTrue(fake.writes.isEmpty())
    }

    @Test fun unknownSurfaceRetainsFrozenInputForManualRetry() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.RESOLVE,listOf("pig-1"),case.id).apply{outcome=ConditionStatus.ENTERED_IN_ERROR}
        show(draft,fake)
        capture("finding-resolve")
        compose.runOnIdle{fake.failSubmit=true}
        compose.onNodeWithTag("health-save").performClick()
        compose.onNodeWithTag("health-retry-original").assertIsDisplayed()
        capture("unknown-original-retry")
        compose.runOnIdle{fake.failSubmit=false}
        compose.onNodeWithTag("health-retry-original").performClick()
        compose.waitUntil{fake.writes.size==2}
        assertEquals(fake.writes[0],fake.writes[1])
    }

    @Test fun newHealthLensAndCareFilterIgnoreClosedLegacyFacts() {
        val active=pigs[0].copy(conditions=listOf(case))
        val closed=pigs[1].copy(conditions=listOf(case.copy(pigId="pig-2",status=ConditionStatus.RECOVERED)))
        val unknown=pigs[2].copy(conditions=null)
        assertTrue(hasRecordedCondition(active))
        assertFalse(hasRecordedCondition(closed))
        assertTrue(hasRecordedCondition(unknown))
        val unit=FarmUnit("unit",active.farmId,"七单元","Unit 7","Z-S-U","AnimalHousing")
        val state=InspectionWalkState(PigProfileFixture.lease,unit,lens=InspectionLens.HEALTH,careFilter="monitor",
            completeRoster=CachedResult(UnitPigProfileRoster(unit.id,listOf(active,closed,unknown),3),DataSource.NETWORK,1))
        assertEquals(listOf(active.id),visibleWalkPigs(state)?.map{it.id})
        assertTrue(matchesWalkFilters(active,null,entry.referenceKey()))
        assertFalse(matchesWalkFilters(closed,null,entry.referenceKey()))
    }

    @Test fun batchCareSendsBothChangedCasesInOneRequest() {
        val fake=Fake(sample())
        val draft=InspectionHealthDraft(InspectionHealthAction.CARE,pigs.map{it.id}).apply{target=entry.referenceKey();care=ConditionCare.MOVE_TO_HOSPITAL_PEN}
        show(draft,fake,3)
        compose.onNodeWithTag("health-save").assertIsEnabled().performClick()
        compose.waitUntil{fake.writes.size==1}
        assertEquals(HealthOperation.EDIT_MANY,fake.writes.single().operation)
        assertEquals(setOf("case-1","case-2"),JSONObject(fake.writes.single().inputJson).getJSONArray("items").let { a->(0 until a.length()).map { a.getJSONObject(it).getString("condition_id") }.toSet() })
    }

}
