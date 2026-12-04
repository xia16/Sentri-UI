package com.sentri.nativeapp

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.pigs.DataSource
import com.sentri.nativeapp.therapy.*
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import java.io.File

/** Real dev reads of this run's labelled fixtures; UI inspection never presses Save. */
class LiveHealthMaterialUiTest {
    @get:Rule val compose=createComposeRule()
    @Test fun renderMaterialBrandAndActualExecutionHistory():Unit=runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveHealthMaterialUi")=="true")
        val context=InstrumentationRegistry.getInstrumentation().targetContext
        val c=(context.applicationContext as SentriApplication).container
        assertEquals("dev",c.config.environment)
        val fixture=JSONObject(File(context.cacheDir,"health-material-flow.json").readText())
        assertTrue(fixture.getBoolean("success"))
        val lease=c.scopeGate.lease(c.farms.account())
        val pigIds=fixture.getJSONArray("pigs").let { a->(0 until a.length()).map(a::getString) }
        val materialId=fixture.getString("material")
        val pigs=pigIds.take(2).map { requireNotNull(c.pigProfiles.detail(lease,it).value) }
        val reads=GraphqlTherapyReads(GraphqlExecutor(c.graphql,c.auth){c.language.current().tag},c.scopeGate::check)
        val inventory=reads.inventory(lease);val methods=reads.treatments(lease)
        val directory=MedicineDirectoryState(medications=CachedResult(inventory.materials.map { it.medicine },DataSource.NETWORK,1),
            treatments=CachedResult(methods,DataSource.NETWORK,1),inventory=CachedResult(inventory,DataSource.NETWORK,1))
        val callbacks=InspectionHealthCallbacks(load={c.health.load(lease,it)},saved={c.health.saved(lease)},submit={error("Read-only screenshot flow")},changed={})
        val state=InspectionHealthState(callbacks)
        var draft by mutableStateOf(InspectionHealthDraft(InspectionHealthAction.TREAT,pigs.map { it.id }).apply {
            medicineId=materialId;methodId=methods.first().id;dose="2.5";unit="ml";ownDoses=mapOf(pigs[1].id to "3")
        })
        compose.setContent { SentriAppTheme { Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            key(draft){InspectionHealthRoute(pigs,draft,state,directory,{},lease.scope.farmId,{}, {}, {_,_->})}
        } } }
        compose.waitUntil(15000){state.snapshot!=null&&!state.loading}
        fun capture(name:String) {
            compose.waitForIdle()
            InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap->
                File(context.filesDir,"health-material-$name.png").outputStream().use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG,100,it) };bitmap.recycle()
            } ?: error("Screenshot unavailable")
        }
        compose.onNodeWithTag("health-brand").performScrollTo().performClick()
        val lot=inventory.lots.first { it.materialId==materialId }
        compose.onNodeWithTag("health-lot-${lot.id}").assertExists()
        compose.onAllNodesWithTag("row-chevron").assertCountEquals(0)
        capture("real-brand-picker")
        compose.onNodeWithTag("health-lot-${lot.id}").performClick()
        compose.waitUntil(5000){draft.lotId==lot.id}
        compose.onNodeWithTag("health-save").assertIsEnabled()
        capture("real-treat-ready")
        compose.runOnIdle { draft=InspectionHealthDraft(InspectionHealthAction.TASKS,pigs.map { it.id }) }
        compose.waitForIdle()
        compose.waitUntil(15000){state.snapshot!=null&&!state.loading}
        compose.onAllNodesWithText(context.getString(R.string.hu_task_done)).onFirst().assertExists()
        capture("real-execution-history")
    }
    @Test fun renderQuickAddAgainstRealCatalogueAndOverdrawnBrand():Unit=runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveHealthQuickAddUi")=="true")
        val context=InstrumentationRegistry.getInstrumentation().targetContext
        val c=(context.applicationContext as SentriApplication).container
        assertEquals("dev",c.config.environment)
        val lease=c.scopeGate.lease(c.farms.account());assertEquals("zz-dev",lease.scope.farmId)
        val fixture=JSONObject(File(context.cacheDir,"health-quick-add.json").readText())
        val pig=requireNotNull(c.pigProfiles.detail(lease,fixture.getString("pig")).value)
        assertTrue(pig.earTag.orEmpty().startsWith("HQ-"))
        val reads=GraphqlTherapyReads(GraphqlExecutor(c.graphql,c.auth){c.language.current().tag},c.scopeGate::check)
        val inventory=reads.inventory(lease);val methods=reads.treatments(lease)
        val lot=inventory.lots.single{it.id==fixture.getString("lot")}
        assertEquals(0,"-5".toBigDecimal().compareTo(lot.onHand));assertTrue(lot.usable())
        val directory=MedicineDirectoryState(medications=CachedResult(inventory.materials.map { it.medicine },DataSource.NETWORK,1),
            treatments=CachedResult(methods,DataSource.NETWORK,1),inventory=CachedResult(inventory,DataSource.NETWORK,1))
        val state=InspectionHealthState(InspectionHealthCallbacks(load={c.health.load(lease,it)},saved={c.health.saved(lease)},submit={error("Screenshots are read-only")},changed={}))
        var draft by mutableStateOf(InspectionHealthDraft(InspectionHealthAction.TREAT,listOf(pig.id)).apply{
            medicineId=fixture.getString("material");lotId=lot.id;methodId=methods.first().id;dose="2";unit="ml"
        })
        var hideIme:()->Unit={}
        compose.setContent { SentriAppTheme {
            val focus=androidx.compose.ui.platform.LocalFocusManager.current
            val keyboard=androidx.compose.ui.platform.LocalSoftwareKeyboardController.current
            SideEffect{hideIme={focus.clearFocus();keyboard?.hide()}}
            Box(Modifier.fillMaxSize().safeDrawingPadding()) {
                key(draft){InspectionHealthRoute(listOf(pig),draft,state,directory,{},lease.scope.farmId,{}, {}, {_,_->})}
            }
        } }
        fun ready(){compose.waitUntil(15000){state.snapshot!=null&&!state.loading}}
        fun capture(name:String){
            compose.runOnIdle{hideIme()};compose.waitForIdle();android.os.SystemClock.sleep(400)
            InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap->
                File(context.filesDir,"health-quick-$name.png").outputStream().use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG,100,it) };bitmap.recycle()
            }?:error("Screenshot unavailable")
        }
        ready()
        compose.onNodeWithTag("health-save").assertIsEnabled()
        compose.onNodeWithTag("health-brand").performClick()
        compose.onNodeWithTag("health-lot-${lot.id}").assertExists()
        capture("real-negative-brand")
        compose.onNodeWithTag("health-brand-search").performTextReplacement("Visual preview brand")
        compose.onNodeWithTag("health-add-brand").performClick()
        compose.onNodeWithTag("health-add-brand-save").assertIsEnabled()
        capture("real-brand-add")
        compose.onNodeWithContentDescription(context.getString(R.string.home_close)).performClick()
        compose.runOnIdle{draft=InspectionHealthDraft(InspectionHealthAction.RECORD,listOf(pig.id))}
        ready()
        compose.onNodeWithTag("health-condition-field").performClick()
        compose.onNodeWithTag("health-catalogue-search").performTextReplacement("Visual preview symptom")
        compose.onNodeWithTag("health-add-condition").performClick()
        compose.onNodeWithTag("health-add-condition-category").performClick()
        capture("real-condition-categories")
        compose.onNodeWithTag("health-category-SYMPTOM-General").performClick()
        compose.onNodeWithTag("health-add-condition-save").assertIsEnabled()
        capture("real-condition-add")
        // No Save/Add here: all write evidence comes from the separately opted-in fixture flow.
    }

}
