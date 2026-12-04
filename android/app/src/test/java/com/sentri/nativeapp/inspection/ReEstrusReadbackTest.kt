package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test

class ReEstrusReadbackTest {
    private val at="2026-10-31T03:00:00Z"
    private val confirmed="2026-10-31T03:01:00Z"
    private fun row(status:ReEstrusStatus,checkAt:String=at,submitAt:String?=null,returnedAt:String?=null,inReturn:Boolean=false)=
        ReEstrusPig("p",null,null,false,TaskPigLocation(null,"U",null,null),ReEstrusResult(status,checkAt,inReturn,returnedAt,null,null,submitAt,null))
    @Test fun returnedConfirmationUsesItsEventTimeAfterCheckTimeIsRewritten() {
        val check=CheckReEstrusInput("t","p",ReEstrusStatus.RE_ESTRUS,at,"U")
        val submit=SubmitReEstrusInput("t",listOf("p"),confirmed,"U")
        val pig=row(ReEstrusStatus.RE_ESTRUS,confirmed,confirmed,confirmed,true)
        assertFalse(reEstrusCheckReflected(check,pig))
        assertTrue(reEstrusSubmitReflected(submit,ReEstrusTask("t","farm","batch","RUNNING",listOf(pig)),listOf(check)))
        assertFalse(reEstrusSubmitReflected(submit,ReEstrusTask("t","farm","batch","RUNNING",listOf(pig.copy(result=pig.result!!.copy(reEstrusAt=at)))),listOf(check)))
    }
    @Test fun signsAreNotAConfirmedReturnAndStillUseTheirCheckTime() {
        val check=CheckReEstrusInput("t","p",ReEstrusStatus.SIGNS_OF_RE_ESTRUS,at,"U")
        val submit=SubmitReEstrusInput("t",listOf("p"),confirmed,"U")
        val pig=row(ReEstrusStatus.SIGNS_OF_RE_ESTRUS,at,confirmed)
        assertTrue(reEstrusSubmitReflected(submit,ReEstrusTask("t","farm","batch","RUNNING",listOf(pig)),listOf(check)))
        assertFalse(pig.result!!.isInReEstrus)
        assertFalse(reEstrusCheckReflected(check,pig.copy(result=pig.result.copy(checkedAt=confirmed))))
    }
    @Test fun allThreeLegacyOutcomesBuildChecksWithoutPregnancyFields() {
        ReEstrusStatus.entries.forEach { status ->
            val input=ReEstrusQuickDraft(status).check("t","p","U",at)
            assertEquals(status,input.status);assertEquals("CheckReEstrusPig",input.operationName)
        }
    }
}
