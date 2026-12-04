package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.PigletSex
import kotlinx.coroutines.CancellationException

@Composable internal fun PigletTagMatchForm(rows:List<WeaningIdDraft>,nextKey:Int,total:Int,female:Int,male:Int,
    lookupTag:(suspend(String)->PigletTagAvailability)?,onApply:(List<WeaningIdDraft>,Boolean)->Unit){
    var code by remember{mutableStateOf<String?>(null)}
    var target by remember{mutableStateOf<Int?>(null)};var adding by remember{mutableStateOf(false)}
    var sex by remember{mutableStateOf<PigletSex?>(null)};var weight by remember{mutableStateOf("")}
    var availability by remember{mutableStateOf<PigletTagAvailability?>(null)};var checking by remember{mutableStateOf(false)};var error by remember{mutableStateOf(false)}
    var retry by remember{mutableIntStateOf(0)};var replacing by remember{mutableStateOf(false)}
    val lookup by rememberUpdatedState(lookupTag)
    LaunchedEffect(code,retry){
        val value=code?.let(::pigletMatchCode)?:return@LaunchedEffect
        checking=true;error=false;availability=null
        try{availability=lookup?.invoke(value)?:PigletTagAvailability.UNVERIFIED}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{checking=false}
    }
    val value=code
    if(value==null){PigletTagCapture{raw->code=raw;target=rows.singleOrNull{it.tag.trim()==raw.trim()||it.notch.trim()==raw.trim()}?.key};return}
    val validCode=pigletMatchCode(value)
    val matched=validCode?.let{v->rows.filter{it.tag.trim()==v||it.notch.trim()==v}}.orEmpty()
    val selected=rows.singleOrNull{it.key==target}
    val proposal=runCatching{require(target!=null||adding);matchWeaningPigletTag(rows,value,if(adding)null else target,nextKey,total,female,male,sex,weight,true)}
    val problem=(proposal.exceptionOrNull() as? PigletMatchFailure)?.problem
    val enabled=validCode!=null&&!checking&&!error&&availability!=null&&availability!=PigletTagAvailability.IN_USE&&proposal.isSuccess
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{SentriRow(stringResource(R.string.pm_code),value,"tag",null)}
        if(checking)Text(stringResource(R.string.pm_checking),color=SentriTheme.colors.muted)
        if(availability==PigletTagAvailability.UNVERIFIED)Text(stringResource(R.string.pm_unverified),color=SentriTheme.colors.muted)
        if(availability==PigletTagAvailability.IN_USE)Text(stringResource(R.string.pm_in_use),color=SentriTheme.colors.red)
        if(error){Text(stringResource(R.string.pm_lookup_failed),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{retry++},primary=false)}
        if(matched.isNotEmpty())Text(stringResource(R.string.pm_in_litter),color=SentriTheme.colors.muted)
        SentriPanel{Column{
            rows.forEachIndexed{index,row->
                val allowed=matched.isEmpty()||matched.singleOrNull()?.key==row.key
                SentriRow(row.tag.ifBlank{row.notch}.ifBlank{stringResource(R.string.pm_identity_row,index+1)},
                    listOfNotNull(row.sex?.let{stringResource(if(it==PigletSex.FEMALE)R.string.ph_female else R.string.ph_male)},row.weight.takeIf(String::isNotBlank)?.let{stringResource(R.string.ph_kg,it)}).joinToString(" · ").takeIf(String::isNotBlank),
                    "tag",if(allowed)({target=row.key;adding=false})else null,Modifier.testTag("piglet-match-row-${row.key}"),selected=!adding&&target==row.key)
            }
            if(rows.size<total&&matched.isEmpty())SentriRow(stringResource(R.string.pm_add_unidentified),stringResource(R.string.pm_unidentified_count,total-rows.size),"plus",{target=null;adding=true},Modifier.testTag("piglet-match-new"),selected=adding)
        }}
        if(adding){
            SentriSectionHeading(stringResource(R.string.ph_sex))
            SentriSegment(listOf(SentriSegmentOption("female",stringResource(R.string.ph_female)),SentriSegmentOption("male",stringResource(R.string.ph_male))),when(sex){PigletSex.FEMALE->"female";PigletSex.MALE->"male";else->""},stringResource(R.string.ph_sex),{sex=if(it=="female")PigletSex.FEMALE else PigletSex.MALE},Modifier.testTag("piglet-match-sex"))
            SentriField(weight,{weight=it},stringResource(R.string.ph_birth_weight),Modifier.testTag("piglet-match-weight"),unit="kg",optional=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal))
        }
        problem?.let{Text(stringResource(when(it){PigletMatchProblem.INVALID_CODE->R.string.pm_invalid;PigletMatchProblem.DUPLICATE_CODE->R.string.pm_duplicate;PigletMatchProblem.NO_CAPACITY->R.string.pm_capacity;PigletMatchProblem.SEX_REQUIRED->R.string.pm_sex_required;PigletMatchProblem.INVALID_WEIGHT->R.string.pm_invalid_weight;PigletMatchProblem.REPLACE_CONFIRMATION->R.string.pm_replace_title}),color=SentriTheme.colors.muted)}
        SentriButton(stringResource(R.string.pm_rescan),{code=null;target=null;adding=false;sex=null;weight=""},primary=false)
        SentriButton(stringResource(R.string.pm_apply),{
            if(selected!=null&&selected.tag.isNotBlank()&&selected.tag.trim()!=validCode)replacing=true
            else onApply(matchWeaningPigletTag(rows,value,if(adding)null else target,nextKey,total,female,male,sex,weight,false),adding)
        },Modifier.fillMaxWidth().testTag("piglet-match-apply"),enabled=enabled)
    }
    if(replacing&&selected!=null)SentriSheet(stringResource(R.string.pm_replace_title),stringResource(R.string.home_back),stringResource(R.string.home_close),{replacing=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false)
        SentriButton(stringResource(R.string.tm_confirm),{onApply(proposal.getOrThrow(),false)},Modifier.weight(1f).testTag("piglet-match-replace-confirm"),enabled=enabled)
    }}){Text(stringResource(R.string.pm_replace,selected.tag,value))}
}
