package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class InspectionPenPageTest {
    @get:Rule val compose = createComposeRule()
    private val context get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val unit=FarmUnit("pen-unit",PigProfileFixture.scope.farmId,"七单元","Unit 7","Z-S-U","AnimalHousing")
    private val code="Z-S-U-C1"
    private val a=PigProfileFixture.pig.copy(id="a",earTag="A001",location=PigProfileFixture.pig.location!!.copy(unitId=unit.id,penLocation=code,penNumber=1))
    private val b=a.copy(id="b",earTag="A002")
    private fun state(pigs:List<PigProfile> = listOf(a,b)):InspectionWalkState {
        val request=PigProfileRequest(PigFilter(penLocation=code,pageSize=100),unitId=unit.id)
        val page=CachedResult(PigProfilePage(request,pigs,pigs.size),DataSource.NETWORK,1)
        val inventory=LocationInventorySnapshot(code,pigs.map{LocationInventoryPig(it.id,unit.farmId,code,"ACTIVE",it.earTag,null,null)})
        return InspectionWalkState(lease=PigProfileFixture.lease,unit=unit,page=page,penCode=code,penPage=page,
            penInventory=CachedResult(inventory,DataSource.NETWORK,1))
    }
    @Test fun currentPenPageHasFiveVerbsAttentionNowAndLocalObservationLog() {
        val fault=DeviceInspection("fault",unit.farmId,code,"Water",null,"Fault","Low water pressure","2026-10-21T09:41:00+08:00",null,null,null)
        val s=state().copy(penDevices=CachedResult(listOf(fault),DataSource.NETWORK,1),
            penNoteDrafts=mapOf(code to PenNoteEditor("Check feeder",PenNoteDraft("Check feeder",System.currentTimeMillis()),loaded=true)))
        compose.setContent { SentriAppTheme { InspectionWalkScreen(unit,s,{}, {}, {}, {}, {},onPenNoteOpen={}) } }
        listOf("note","feed","observe","fault","tick").forEach{compose.onNodeWithTag("pen-action-$it").assertIsDisplayed()}
        compose.onNodeWithTag("pen-needs-attention").assertIsDisplayed()
        compose.onNodeWithText("Low water pressure").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_pen_read_only)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.inspection_pen_profiles)).assertDoesNotExist()
        screenshot("pen-page-latest.png")
        compose.onNodeWithTag("pen-action-observe").performClick()
        compose.onNodeWithText(context.getString(R.string.pen_page_observe_save)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.pen_page_cough)).performClick()
        compose.onNodeWithText(context.getString(R.string.pen_page_observe_save)).performClick()
        compose.onNodeWithText(context.getString(R.string.pen_page_looked)).performScrollTo().assertIsDisplayed()
        compose.onNodeWithTag("pen-log-entry").performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.pen_page_cough)).performScrollTo().assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.ir_any_date)).assertExists()
    }
    @Test fun tickAllAddsShownPigsWithoutDeselectingExistingOnes() {
        var s by mutableStateOf(state().copy(selectedPigs=mapOf(a.id to a)))
        val selected=mutableListOf<String>();var backs=0
        compose.setContent { SentriAppTheme { InspectionWalkScreen(unit,s,{}, {}, {}, {}, {},
            onPigSelection={selected+=it;s=s.copy(selectedPigs=s.selectedPigs+(it to b))},onPenBack={backs++},onPenNoteOpen={}) } }
        compose.onNodeWithTag("pen-action-tick").performClick()
        compose.runOnIdle{assertEquals(listOf("b"),selected);assertEquals(1,backs);assertEquals(setOf("a","b"),s.selectedPigs.keys)}
    }
    @Test fun incompletePenCannotAdjustOnlyFirstPageAndEmptyPenStillAllowsObserveAndFault() {
        var s by mutableStateOf(state().copy(penPage=state().penPage!!.copy(value=state().penPage!!.value.copy(total=3))))
        compose.setContent { SentriAppTheme { InspectionWalkScreen(unit,s,{}, {}, {}, {}, {},onPenNoteOpen={}) } }
        compose.onNodeWithTag("pen-action-feed").assertIsNotEnabled()
        compose.runOnIdle{assertNull(penFeedTargets(unit,s,code));s=state(emptyList())}
        compose.onNodeWithTag("pen-action-feed").assertIsNotEnabled()
        compose.onNodeWithTag("pen-action-tick").assertIsNotEnabled()
        compose.onNodeWithTag("pen-action-observe").assertIsEnabled()
        compose.onNodeWithTag("pen-action-fault").assertIsEnabled()
        compose.onNodeWithTag("pen-needs-attention").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.pen_page_targets_pending)).assertDoesNotExist()
        screenshot("pen-page-empty.png")
    }
    @Test fun wholePenFeedUsesAllConfirmedPigsAndInventoryMismatchIsRejected() {
        val s=state()
        assertEquals(listOf("a","b"),penFeedTargets(unit,s,code)!!.map{it.id})
        val mismatch=s.copy(penInventory=s.penInventory!!.copy(value=s.penInventory!!.value.copy(pigs=s.penInventory!!.value.pigs.take(1))))
        assertNull(penFeedTargets(unit,mismatch,code))
        compose.setContent { SentriAppTheme { InspectionWalkScreen(unit,s,{}, {}, {}, {}, {},onPenNoteOpen={},enableActionVerification=true) } }
        compose.onNodeWithTag("pen-action-feed").performClick()
        compose.onNodeWithTag("feed-pig-card").assertExists()
        compose.onNodeWithText("A001").assertExists()
        compose.onNodeWithText("A002").assertExists()
    }
    private fun screenshot(name:String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let{bitmap->
            context.openFileOutput(name,0).use{bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG,100,it)};bitmap.recycle()
        }
    }
}
