package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Test
class PregnancyReadbackTest {
    private val at="2026-10-31T03:00:00Z"
    @Test fun equalResultWithAnotherTimeDoesNotProveThisCommand() {
        val input=CheckPregnancyInput("t","p",PregnancyStatus.PREGNANT,at,null,"U")
        val row=PregnancyPig("p",null,null,false,TaskPigLocation(null,"U",null,null),PregnancyResult(PregnancyStatus.PREGNANT,"2026-10-30T03:00:00Z",null,null,null,null,null,null))
        assertFalse(pregnancyCheckReflected(input,row))
        assertTrue(pregnancyCheckReflected(input,row.copy(result=row.result!!.copy(checkedAt="2026-10-31T11:00:00.000+08:00"))))
    }
    @Test fun unclearChecksRequireTheOriginalRecheckInterval() {
        val input=CheckPregnancyInput("t","p",PregnancyStatus.NOT_SURE,at,2,"U")
        val result=PregnancyResult(PregnancyStatus.NOT_SURE,at,null,"2026-11-02T03:00:00Z",null,null,null,null)
        val row=PregnancyPig("p",null,null,false,TaskPigLocation(null,"U",null,null),result)
        assertTrue(pregnancyCheckReflected(input,row))
        assertFalse(pregnancyCheckReflected(input,row.copy(result=result.copy(reCheckAt="2026-11-01T03:00:00Z"))))
    }
    @Test fun negativeConfirmationIsProvenByTheRecordedOutcomeNotAnAssumedDisabledFlag() {
        val check=CheckPregnancyInput("t","p",PregnancyStatus.NOT_PREGNANT,at,null,"U")
        val submit=SubmitPregnancyInput("t",listOf("p"),"2026-10-31T03:01:00Z","U")
        val row=PregnancyPig("p",null,null,false,TaskPigLocation(null,"U",null,null),PregnancyResult(PregnancyStatus.NOT_PREGNANT,at,false,null,null,null,submit.submitAt,null))
        assertTrue(pregnancySubmitReflected(submit,PregnancyTask("t","farm","batch","RUNNING",listOf(row)),listOf(check)))
    }
}
