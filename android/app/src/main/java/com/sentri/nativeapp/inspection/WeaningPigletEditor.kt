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
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.*

@Composable internal fun WeaningPigletEditor(facts:WeaningQuickContext,initial:WeaningQuickDraft?,editable:Boolean,lookupTag:(suspend(String)->PigletTagAvailability)?=null,onApply:(WeaningQuickDraft)->Unit) {
    val original=requireNotNull(facts.row?.result)
    var counts by remember{mutableStateOf(initial?.counts?:farrowingCounts(original.counts))}
    var female by remember{mutableIntStateOf(initial?.female?:original.femaleCount)};var male by remember{mutableIntStateOf(initial?.male?:original.maleCount)}
    var weight by remember{mutableStateOf(initial?.weight?.stripTrailingZeros()?.toPlainString().orEmpty())}
    var ids by remember{mutableStateOf((initial?.identities?:weaningIdentities(original)).mapIndexed{index,id->WeaningIdDraft(index,id.earTag.orEmpty(),id.earNotch.orEmpty(),id.sex,id.birthWeight?.stripTrailingZeros()?.toPlainString().orEmpty(),id.breeder)})}
    var next by remember{mutableIntStateOf(ids.size)}
    var matching by remember{mutableStateOf(false)}
    val total=runCatching{weaningTotal(counts)}.getOrNull()
    val parsed=runCatching{
        require(weight.isBlank()||pigletWeight(weight)!=null)
        val identities=ids.map{row->
            val w=row.weight.trim().replace(',','.').takeIf(String::isNotBlank)?.toBigDecimalOrNull()
            require(row.weight.isBlank()||w!=null&&w.signum()>=0)
            IdentityPigletInput(w,row.tag.trim().takeIf(String::isNotBlank),row.notch.trim().takeIf(String::isNotBlank),row.breeder,row.sex)
        }
        WeaningQuickDraft(counts,female,male,weight.takeIf(String::isNotBlank)?.let(::pigletWeight),identities,initial?.sow,false,initial?.countReason.orEmpty())
    }.getOrNull()
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            weaningAliveTypes.forEach{type->val count=counts.single{it.type==type}.count
                SentriStepper(stringResource(farrowingTypeLabel(type)),count,0,Int.MAX_VALUE,{n->counts=counts.map{if(it.type==type)it.copy(count=n)else it}},Modifier.testTag("weaning-count-${type.name}"),enabled=editable)
            }
            Text(stringResource(R.string.wq_total,total?:0),color=SentriTheme.colors.muted)
        }}
        SentriPanel{Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            SentriStepper(stringResource(R.string.ph_male),male,0,maxOf(total?:0,male),{male=it},Modifier.testTag("weaning-male"),enabled=editable)
            SentriStepper(stringResource(R.string.ph_female),female,0,maxOf(total?:0,female),{female=it},Modifier.testTag("weaning-female"),enabled=editable)
            if(male.toLong()+female.toLong()!=total?.toLong())Text(stringResource(R.string.ph_sex_total,total?:0),color=SentriTheme.colors.muted)
        }}
        SentriField(weight,{weight=it},stringResource(R.string.wq_total_weight),Modifier.testTag("weaning-weight"),unit="kg",optional=true,enabled=editable,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal))
        original.totalWeight?.let{Text(stringResource(R.string.wq_existing_weight,it.stripTrailingZeros().toPlainString()),color=SentriTheme.colors.muted)}
        SentriSectionHeading(stringResource(R.string.ph_identities),meta=stringResource(R.string.wq_kept,ids.count{it.breeder}))
        if(editable)SentriButton(stringResource(R.string.pm_open),{matching=true},Modifier.testTag("weaning-match-tag"),primary=false)
        ids.forEach{row->key(row.key){SentriPanel{Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            fun change(value:WeaningIdDraft){ids=ids.map{if(it.key==row.key)value else it}}
            SentriField(row.tag,{change(row.copy(tag=it))},stringResource(R.string.ph_tag),Modifier.testTag("weaning-id-tag-${row.key}"),enabled=editable)
            SentriField(row.notch,{change(row.copy(notch=it))},stringResource(R.string.ph_notch),enabled=editable)
            SentriSegment(listOf(SentriSegmentOption("male",stringResource(R.string.ph_male),enabled=editable),SentriSegmentOption("female",stringResource(R.string.ph_female),enabled=editable)),
                when(row.sex){PigletSex.MALE->"male";PigletSex.FEMALE->"female";else->""},stringResource(R.string.ph_sex),{change(row.copy(sex=if(it=="male")PigletSex.MALE else PigletSex.FEMALE))},Modifier.testTag("weaning-id-sex-${row.key}"))
            SentriField(row.weight,{change(row.copy(weight=it))},stringResource(R.string.ph_birth_weight),unit="kg",optional=true,enabled=editable,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal))
            SentriRow(stringResource(R.string.wq_keep_breeder),null,"tag",if(editable)({change(row.copy(breeder=!row.breeder))})else null,Modifier.testTag("weaning-breeder-${row.key}").semantics{selected=row.breeder},selected=row.breeder,trailing=stringResource(if(row.breeder)R.string.pp_yes else R.string.pp_no))
            if(editable)SentriButton(stringResource(R.string.ph_remove_id),{ids=ids.filter{it.key!=row.key}},primary=false)
        }}}}
        if(editable&&ids.size<(total?:0))SentriButton(stringResource(R.string.ph_add_id),{ids=ids+WeaningIdDraft(next++)},Modifier.testTag("weaning-add-id"),primary=false)
        SentriButton(stringResource(R.string.feed_adjust_apply),{parsed?.let(onApply)},Modifier.fillMaxWidth().testTag("weaning-piglets-apply"),enabled=editable&&parsed!=null)
    }
    if(matching)SentriSheet(stringResource(R.string.pm_title),stringResource(R.string.home_back),stringResource(R.string.home_close),{matching=false}){
        PigletTagMatchForm(ids,next,total?:0,female,male,lookupTag){updated,added->ids=updated;if(added)next++;matching=false}
    }
}
