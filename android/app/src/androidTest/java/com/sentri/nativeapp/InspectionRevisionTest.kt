package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.inspection.*
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.*

class InspectionRevisionTest {
    @get:Rule val compose=createComposeRule()
    private val context get()=InstrumentationRegistry.getInstrumentation().targetContext
    @Test fun logHasDateGroupingAndCategoryDateFilters() {
        val day=java.util.GregorianCalendar(2026,9,30).timeInMillis
        compose.setContent { SentriAppTheme { InspectionActivityLog("Pen log",listOf(PenActivity("n","notes","Feeder checked","C1",day,"Tester"),PenActivity("h","health","Health recorded",null,null)),{}) } }
        compose.onNodeWithText(context.getString(R.string.ir_any_date)).assertExists()
        compose.onNodeWithText("Feeder checked").assertExists()
        compose.onNodeWithText(context.getString(R.string.ir_before)).performScrollTo().assertExists()
        screenshot("inspection-log-revision.png")
    }
    @Test fun untaggedQuantityCannotExceedGroupAndNeverChangesInventory() {
        var result:Int?=null
        compose.setContent { SentriAppTheme { UntaggedCountSheet("C1",14,null,{},{result=it}) } }
        compose.onNodeWithText("1").performClick()
        compose.onNodeWithText("5").performClick()
        compose.onNodeWithText(context.getString(R.string.ir_done)).assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.inspection_lens_all)).performClick()
        compose.onNodeWithText("4").performClick()
        compose.onNodeWithText(context.getString(R.string.ir_done)).performClick()
        compose.runOnIdle { assertEquals(4,result) }
    }
    @Test fun feedingShowsTheRecordedAmountAndOpensItsPlan() {
        compose.setContent { SentriAppTheme {
            androidx.compose.foundation.lazy.LazyColumn { item {
                InspectionPigRecord(PigProfileFixture.pig, emptyList(), {}, readFeed = { _, _ ->
                    com.sentri.nativeapp.pigs.PigFeedOverride("feed-1", "2.5", "A1", null)
                })
            } }
        } }
        val feeding = context.getString(R.string.ir_feeding)
        compose.onNodeWithText(feeding).performScrollTo()
        compose.onNodeWithText("2.5 kg").performScrollTo().assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.pig_view_feed)).performScrollTo().assertIsDisplayed().performClick()
        compose.onNodeWithText("feed-1", substring = true).assertIsDisplayed()
    }
    @Test fun profileOmitsFeedingWhenNoSinglePigPlanIsAvailable() {
        compose.setContent { SentriAppTheme {
            Column { InspectionPigRecord(PigProfileFixture.pig, emptyList(), {}, readFeed = { _, _ -> null }) }
        } }
        compose.onNodeWithText(context.getString(R.string.ir_feeding)).assertDoesNotExist()
    }
    @Test fun profileHasGeneralTypeFeedingAndReadingDestinations() {
        compose.setContent { SentriAppTheme { androidx.compose.foundation.lazy.LazyColumn { item { InspectionPigRecord(PigProfileFixture.pig.copy(role="PIGLET",birthday="2026-10-12T00:00:00Z",weight=java.math.BigDecimal("8.4"),health=PigProfileFixture.pig.health?.copy(temperature=java.math.BigDecimal("39.2"),prescriptions=emptyList())),emptyList(),{}) } } } }
        compose.onNodeWithText(context.getString(R.string.ir_general)).assertExists()
        compose.onNodeWithText(context.getString(R.string.ir_piglet)).performScrollTo().assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.ir_dam)).assertExists()
        compose.onNodeWithText(context.getString(R.string.ir_origin)).performScrollTo().assertIsDisplayed()
        screenshot("inspection-profile-revision.png")
    }
    @Test fun rosterGroupsAnonymousPigsAndKeepsTheirInternalIdsOffTheScreen() {
        val unit=com.sentri.nativeapp.pigs.FarmUnit("u",PigProfileFixture.scope.farmId,"七单元","Unit 7","U","AnimalHousing")
        val tagged=PigProfileFixture.pig.copy(id="tagged",earTag="B001",earNotch=null,role="PRODUCTION_BOAR",birthday=null,
            location=PigProfileFixture.pig.location!!.copy(unitId="u",penLocation="C1",penNumber=1))
        val pigs=listOf(tagged)+(1..14).map{tagged.copy(id="hidden-id-$it",earTag=null,earNotch=null,extendedEarTag=null)}
        val roster=com.sentri.nativeapp.pigs.UnitPigProfileRoster("u",pigs,pigs.size)
        val state=InspectionWalkState(unit=unit,lease=PigProfileFixture.lease,
            completeRoster=com.sentri.nativeapp.pigs.CachedResult(roster,com.sentri.nativeapp.pigs.DataSource.NETWORK,1),
            pigDetailId=tagged.id,pigDetail=com.sentri.nativeapp.pigs.CachedResult(tagged,com.sentri.nativeapp.pigs.DataSource.NETWORK,1))
        compose.setContent { SentriAppTheme { InspectionWalkScreen(unit,state,{},{},{},{},{}) } }
        compose.onNodeWithText("hidden-id-1").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.ir_group,14)).performScrollTo().assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.ir_group,14)).performClick()
        compose.onNodeWithText("4").performClick()
        compose.onNodeWithText(context.getString(R.string.ir_done)).performClick()
        compose.onNodeWithTag("walk-selection").assertExists()
        screenshot("inspection-untagged-revision.png")
        compose.onNodeWithText("B001").performClick()
        compose.onNodeWithTag("inspection-pig-page").assertIsDisplayed()
        screenshot("inspection-pig-page-revision.png")
        compose.onNodeWithText(context.getString(R.string.ir_log)).performScrollTo().performClick()
        compose.onNodeWithTag("inspection-pig-log-page").assertIsDisplayed()
        screenshot("inspection-pig-log-page.png")
        compose.onNodeWithContentDescription(context.getString(R.string.home_back)).performClick()
        compose.waitForIdle()
        compose.onNodeWithTag("inspection-pig-log-page").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.ir_log)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_actions_title)).performClick()
        compose.onNodeWithTag("actions-everyday").assertExists()
    }
    @Test fun scanAndSelectedKeepIdentifiedPigsAndCountsByPen() {
        val unit = com.sentri.nativeapp.pigs.FarmUnit("u", PigProfileFixture.scope.farmId, "七单元", "Unit 7", "U", "AnimalHousing")
        val tagged = PigProfileFixture.pig.copy(earTag = "B001", location = PigProfileFixture.pig.location!!.copy(unitId = "u", penLocation = "A1"))
        val group = (1..4).map { tagged.copy(id = "anon-$it", earTag = null, earNotch = null, extendedEarTag = null,
            location = tagged.location!!.copy(penLocation = "B2")) }
        val roster = com.sentri.nativeapp.pigs.UnitPigProfileRoster("u", listOf(tagged) + group, 5)
        val state = InspectionWalkState(unit = unit, lease = PigProfileFixture.lease, selectedPigs = mapOf(tagged.id to tagged),
            completeRoster = com.sentri.nativeapp.pigs.CachedResult(roster, com.sentri.nativeapp.pigs.DataSource.CACHE, 1))
        val pens = com.sentri.nativeapp.home.HomeUnitPenRoster("u", 5, 0, listOf(com.sentri.nativeapp.home.HomePenCount("A1", 1, 1), com.sentri.nativeapp.home.HomePenCount("B2", 2, 4)), listOf("A1","B2","C1").mapIndexed { n, code ->
            com.sentri.nativeapp.home.HomeRegisteredPen(n + 1, code, n + 1)
        })
        compose.setContent { SentriAppTheme {
            InspectionWalkScreen(unit, state, {}, {}, {}, {}, {}, readMoveRoster = { _, _ -> pens })
        } }
        compose.onNodeWithText(context.getString(R.string.ir_group, 4)).performScrollTo().performClick()
        compose.onNodeWithText("3").performClick()
        compose.onNodeWithText(context.getString(R.string.ir_done)).performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_scan_button)).performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_selected_count, 4)).performClick()
        compose.onNodeWithText("B001").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.ir_selected_group, 3)).assertIsDisplayed()
        screenshot("pr318-mixed-selected.png")
        compose.onNodeWithText(context.getString(R.string.inspection_actions_title)).performClick()
        compose.onNodeWithTag("verify-action-TRANSFER").performClick()
        compose.onNodeWithTag("pen-map-C1").performClick()
        compose.onNodeWithText(context.getString(R.string.move_review)).performClick()
        compose.onNodeWithText("B001").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.ir_selected_group, 3)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_scan_transfer_submit)).assertIsNotEnabled()
        screenshot("pr318-mixed-review.png")
    }

    private fun screenshot(name:String) {
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { b ->
            context.openFileOutput(name,0).use{b.compress(android.graphics.Bitmap.CompressFormat.PNG,100,it)};b.recycle()
        }
    }
}
