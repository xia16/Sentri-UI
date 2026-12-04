package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.production.PigletSex
import org.junit.Assert.*
import org.junit.Test

class PigletTagMatchRulesTest{
    private val row=WeaningIdDraft(7,"00012","Notch:A",PigletSex.FEMALE,"0",true)
    private fun problem(expected:PigletMatchProblem,block:()->Any){try{block();fail("Expected $expected")}catch(e:PigletMatchFailure){assertEquals(expected,e.problem)}}
    @Test fun replacingTagRequiresConfirmationAndPreservesAllOtherIdentityFacts(){
        problem(PigletMatchProblem.REPLACE_CONFIRMATION){matchWeaningPigletTag(listOf(row),"New:Case-1",7,8,2,1,1)}
        val changed=matchWeaningPigletTag(listOf(row),"  New:Case-1  ",7,8,2,1,1,replaceConfirmed=true)
        assertEquals(listOf(row.copy(tag="New:Case-1")),changed)
        assertEquals("00012",row.tag);assertTrue(changed.single().breeder);assertEquals("0",changed.single().weight)
    }
    @Test fun assigningAnUnidentifiedPigletRequiresSexAndCapacityButDoesNotInventMissingWeight(){
        problem(PigletMatchProblem.SEX_REQUIRED){matchWeaningPigletTag(listOf(row),"00001",null,8,2,1,1)}
        problem(PigletMatchProblem.INVALID_WEIGHT){matchWeaningPigletTag(listOf(row),"00001",null,8,2,1,1,PigletSex.MALE,"bad")}
        assertEquals("",matchWeaningPigletTag(listOf(row),"00001",null,8,2,1,1,PigletSex.MALE).last().weight)
        val result=matchWeaningPigletTag(listOf(row),"00001",null,8,2,1,1,PigletSex.MALE,"1,25")
        assertEquals(row,result.first());assertEquals("00001",result.last().tag);assertEquals("1.25",result.last().weight);assertFalse(result.last().breeder)
        problem(PigletMatchProblem.NO_CAPACITY){matchWeaningPigletTag(result,"Another",null,9,2,1,1,PigletSex.MALE,"1")}
        problem(PigletMatchProblem.NO_CAPACITY){matchWeaningPigletTag(listOf(row),"Another",null,8,3,1,2,PigletSex.FEMALE,"1")}
    }
    @Test fun duplicateCodesCannotMoveToAnotherRecordOrAddAnExtraPiglet(){
        val other=row.copy(key=8,tag="Another",notch="Notch:B",breeder=false)
        problem(PigletMatchProblem.DUPLICATE_CODE){matchWeaningPigletTag(listOf(row,other),"Notch:A",8,9,3,2,1,replaceConfirmed=true)}
        problem(PigletMatchProblem.DUPLICATE_CODE){matchWeaningPigletTag(listOf(row),"00012",null,8,2,1,1,PigletSex.MALE,"1")}
        assertEquals(listOf(row),matchWeaningPigletTag(listOf(row),"00012",7,8,2,1,1))
    }
    @Test fun captureRetainsLeadingZeroAndCaseAndNeverTruncatesAnInvalidCode(){
        assertEquals("000aB:01",pigletMatchCode(" 000aB:01 "))
        assertNull(pigletMatchCode("\n"));assertNull(pigletMatchCode("a\nb"));assertNull(pigletMatchCode("a".repeat(129)))
        problem(PigletMatchProblem.INVALID_CODE){matchWeaningPigletTag(listOf(row),"a".repeat(129),7,8,2,1,1)}
    }
    @Test fun copyingAnOldNotchIntoANewTagStillRequiresNetworkUniquenessCheck(){
        val before=listOf(com.sentri.nativeapp.production.IdentityPigletInput(null,"Old","Notch",true,PigletSex.FEMALE))
        val changed=before.single().copy(earTag="Notch")
        assertEquals(listOf(changed),weaningChangedIdentities(before,listOf(changed)))
        assertTrue(weaningChangedIdentities(before,listOf(before.single().copy(breeder=false))).isEmpty())
    }

}
