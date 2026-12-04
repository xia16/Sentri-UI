package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.production.PigletSex

internal data class WeaningIdDraft(val key:Int,val tag:String="",val notch:String="",val sex:PigletSex?=null,val weight:String="",val breeder:Boolean=false)
enum class PigletTagAvailability { AVAILABLE, IN_USE, UNVERIFIED }
internal fun pigletMatchCode(raw:String):String?=raw.trim().takeIf{it.isNotEmpty()&&it.length<=128&&it.none(Char::isISOControl)}
internal enum class PigletMatchProblem { INVALID_CODE, DUPLICATE_CODE, NO_CAPACITY, SEX_REQUIRED, INVALID_WEIGHT, REPLACE_CONFIRMATION }
internal class PigletMatchFailure(val problem:PigletMatchProblem):IllegalArgumentException(problem.name)
/** Matching changes only an ear tag on the chosen draft row; it never moves a piglet between litters. */
internal fun matchWeaningPigletTag(rows:List<WeaningIdDraft>,raw:String,target:Int?,nextKey:Int,total:Int,female:Int,male:Int,
    newSex:PigletSex?=null,newWeight:String="",replaceConfirmed:Boolean=false):List<WeaningIdDraft>{
    fun check(ok:Boolean,problem:PigletMatchProblem){if(!ok)throw PigletMatchFailure(problem)}
    val code=pigletMatchCode(raw)?:throw PigletMatchFailure(PigletMatchProblem.INVALID_CODE)
    check(rows.map{it.key}.distinct().size==rows.size,PigletMatchProblem.DUPLICATE_CODE)
    val existing=rows.filter{it.tag.trim()==code||it.notch.trim()==code}
    check(existing.size<=1&&(existing.isEmpty()||existing.single().key==target),PigletMatchProblem.DUPLICATE_CODE)
    if(target!=null){
        val row=rows.singleOrNull{it.key==target}?:throw PigletMatchFailure(PigletMatchProblem.NO_CAPACITY)
        check(row.tag.isBlank()||row.tag.trim()==code||replaceConfirmed,PigletMatchProblem.REPLACE_CONFIRMATION)
        return rows.map{if(it.key==target)it.copy(tag=code)else it}
    }
    check(total>=0&&rows.size<total&&rows.none{it.key==nextKey},PigletMatchProblem.NO_CAPACITY)
    check(newSex!=null,PigletMatchProblem.SEX_REQUIRED)
    check(newSex!=PigletSex.FEMALE||rows.count{it.sex==PigletSex.FEMALE}<female,PigletMatchProblem.NO_CAPACITY)
    check(newSex!=PigletSex.MALE||rows.count{it.sex==PigletSex.MALE}<male,PigletMatchProblem.NO_CAPACITY)
    check(newWeight.isBlank()||pigletWeight(newWeight)!=null,PigletMatchProblem.INVALID_WEIGHT)
    return rows+WeaningIdDraft(nextKey,tag=code,sex=newSex,weight=newWeight.trim().replace(',','.'))
}
