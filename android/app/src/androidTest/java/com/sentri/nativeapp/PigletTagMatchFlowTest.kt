package com.sentri.nativeapp
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.offline.*
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.math.BigDecimal

class PigletTagMatchFlowTest{
    @get:Rule val compose=createComposeRule()
    private val ctx get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val row=WeaningIdDraft(0,"00012","Notch:A",PigletSex.FEMALE,"0",true)
    private val pig=PigProfileFixture.pig.copy(role="PRODUCTION_SOW",sex="FEMALE",productionStatus="LACTATING",lastLactationAt=null,semen=null)
    private val meta=TaskCatalogFixture.metadata.copy(kind=ProductionTaskKind.LACTATION,pigs=listOf(TaskCatalogFixture.metadata.pigs.single().copy(id=pig.id)))
    private val original=LactationResult(SowCheckResult(false,null,null,null,"2026-10-25T00:00:00Z",true,false,null,null),1,1,1,2,BigDecimal("8.5"),
        listOf(LactationIdentity(IdentityPiglet(1,BigDecimal.ZERO,row.tag,row.notch,row.sex),true)),listOf(PigletCount(FarrowingPigletType.HEALTHY,2)))
    private fun facts()=WeaningQuickContext(meta,LactationTask(meta.id,pig.farmId,"batch","RUNNING",listOf(LactationPig(pig.id,pig.earTag,pig.earNotch,false,TaskPigLocation(pig.locationCode,pig.location?.unitId,null,null),original))),pig)
    private fun capture(code:String){compose.onNodeWithTag("piglet-match-code").performTextInput(code);compose.onNodeWithTag("piglet-match-capture").performClick()}
    @Test fun actualWeaningFlowMatchesDraftThenOnlyParentSaveCreatesOperation(){
        var saved:WeaningQuickResult?=null
        val cb=WeaningQuickCallbacks({_,_->facts()},{_,draft->WeaningQuickResult("op",CommandStatus.QUEUED,RecordWeaningCheckInput(meta.id,pig.id,"batch",pig.role,pig.lifecycle,pig.locationCode,pig.location?.unitId,"2026-11-02T05:00:00Z",draft,original)).also{saved=it}},
            {_,_->saved},{_,_,_->},lookupTag={PigletTagAvailability.AVAILABLE})
        compose.setContent{SentriAppTheme{InspectionProductionActions(pig,listOf(meta),weaningQuick=cb)}}
        compose.onNodeWithTag("production-task-${meta.id}").performClick();compose.onNodeWithTag("weaning-piglets").performClick()
        compose.onNodeWithTag("weaning-match-tag").performScrollTo().performClick();capture("000-New:1")
        compose.onNodeWithTag("piglet-match-row-0").performClick();compose.onNodeWithTag("piglet-match-apply").performScrollTo().performClick()
        assertNull(saved);compose.onNodeWithText(ctx.getString(R.string.pm_replace_title)).assertExists()
        compose.onNodeWithTag("piglet-match-replace-confirm").performClick()
        compose.onNodeWithTag("weaning-id-tag-0").assertTextContains("000-New:1")
        compose.onNodeWithTag("weaning-breeder-0").assertIsSelected();assertNull(saved)
        compose.onNodeWithTag("weaning-piglets-apply").performScrollTo().performClick();assertNull(saved)
        compose.onNodeWithTag("weaning-save").performScrollTo().performClick();compose.waitForIdle()
        val id=saved!!.input.draft.identities.single();assertEquals("000-New:1",id.earTag);assertEquals("Notch:A",id.earNotch);assertEquals(BigDecimal.ZERO,id.birthWeight);assertTrue(id.breeder)
        assertEquals(2,weaningTotal(saved!!.input.draft.counts));assertFalse(saved!!.input.execute)
    }
    @Test fun occupiedCodeCannotBeAppliedToALitterDraft(){
        var applied=false
        compose.setContent{SentriAppTheme{SentriSheet("Match","Back","Close",{}){PigletTagMatchForm(listOf(row),1,2,1,1,{PigletTagAvailability.IN_USE}){_,_->applied=true}}}}
        capture("Used-Code");compose.onNodeWithText(ctx.getString(R.string.pm_in_use)).assertExists()
        compose.onNodeWithTag("piglet-match-row-0").performClick();compose.onNodeWithTag("piglet-match-apply").assertIsNotEnabled();assertFalse(applied)
    }
    @Test fun offlineNewIdentityUsesExistingUnidentifiedSlotAndExplicitSex(){
        var result:List<WeaningIdDraft>?=null;var added=false
        compose.setContent{SentriAppTheme{SentriSheet("Match","Back","Close",{}){PigletTagMatchForm(listOf(row),1,2,1,1,{PigletTagAvailability.UNVERIFIED}){rows,new->result=rows;added=new}}}}
        capture("00001");compose.onNodeWithText(ctx.getString(R.string.pm_unverified)).assertExists()
        compose.onNodeWithTag("piglet-match-new").performClick();compose.onNodeWithTag("piglet-match-apply").performScrollTo().assertIsNotEnabled()
        compose.onNodeWithText(ctx.getString(R.string.ph_male)).performClick()
        compose.onNodeWithTag("piglet-match-apply").assertIsEnabled()
        compose.onNodeWithTag("piglet-match-weight").performTextInput("1.25")
        compose.onNodeWithTag("piglet-match-apply").performScrollTo().performClick();compose.waitForIdle()
        assertTrue(added);assertEquals(2,result!!.size);assertEquals(row,result!!.first());assertEquals("00001",result!!.last().tag);assertEquals(PigletSex.MALE,result!!.last().sex);assertFalse(result!!.last().breeder)
    }
    @Test fun codeAlreadyInLitterOnlyMatchesItsOwnRecordAndDoesNotIncreaseCount(){
        var result:List<WeaningIdDraft>?=null
        compose.setContent{SentriAppTheme{SentriSheet("Match","Back","Close",{}){PigletTagMatchForm(listOf(row),1,2,1,1,{PigletTagAvailability.AVAILABLE}){rows,added->assertFalse(added);result=rows}}}}
        capture("00012");compose.onNodeWithText(ctx.getString(R.string.pm_in_litter)).assertExists()
        compose.onNodeWithTag("piglet-match-new").assertDoesNotExist()
        compose.onNodeWithTag("piglet-match-apply").performScrollTo().performClick();compose.waitForIdle();assertEquals(listOf(row),result)
    }
    @Test fun closingMatchDoesNotChangeTheEditorOrSaveIt(){
        var applied:WeaningQuickDraft?=null
        compose.setContent{SentriAppTheme{Column(Modifier.verticalScroll(rememberScrollState())){WeaningPigletEditor(facts(),null,true,lookupTag={PigletTagAvailability.AVAILABLE}){applied=it}}}}
        compose.onNodeWithTag("weaning-match-tag").performScrollTo().performClick();capture("Different")
        compose.onAllNodesWithContentDescription(ctx.getString(R.string.home_close)).onLast().performClick()
        compose.onNodeWithTag("weaning-id-tag-0").assertTextContains("00012");assertNull(applied)
    }
}
