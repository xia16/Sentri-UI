package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.*
import java.math.BigDecimal

internal fun pigletWeight(text:String):BigDecimal? = text.trim().replace(',','.').takeIf{it.matches(Regex("[0-9]+(?:\\.[0-9]+)?"))}?.toBigDecimalOrNull()?.takeIf{it.signum()>0}
@Composable internal fun PigletWeightEditor(facts:PigletQuickContext,editable:Boolean,busy:Boolean,onSave:(PigletQuickDraft)->Unit){
    var text by remember{mutableStateOf(facts.row?.result?.totalWeight?.takeIf{it.signum()>0}?.stripTrailingZeros()?.toPlainString().orEmpty())}
    val parsed=pigletWeight(text)
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriField(text,{text=it},stringResource(R.string.ph_weight),Modifier.testTag("piglet-weight"),unit="kg",enabled=editable&&!busy,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal))
        SentriButton(stringResource(R.string.feed_adjust_apply),{parsed?.let{onSave(PigletQuickDraft(PigletQuickKind.WEIGHT,weight=it))}},Modifier.fillMaxWidth().testTag("piglet-weight-save"),
            enabled=editable&&!busy&&parsed!=null&&parsed.compareTo(facts.row?.result?.totalWeight?:BigDecimal.ZERO)!=0)
    }
}
private data class PigletIdentityDraft(val key:Int,val tag:String="",val notch:String="",val sex:PigletSex?=null,val weight:String="")
@Composable internal fun PigletInfoEditor(facts:PigletQuickContext,editable:Boolean,busy:Boolean,onSave:(PigletQuickDraft)->Unit){
    val result=facts.row?.result
    val canEdit=editable&&!busy&&result?.identities.isNullOrEmpty()
    var female by remember{mutableIntStateOf(result?.femaleCount?:0)}
    var male by remember{mutableIntStateOf(result?.maleCount?:0)}
    var weight by remember{mutableStateOf("")}
    var showWeight by remember{mutableStateOf(false)}
    var rows by remember{mutableStateOf(result?.identities.orEmpty().mapIndexed{index,id->PigletIdentityDraft(index,id.earTag.orEmpty(),id.earNotch.orEmpty(),id.sex,id.birthWeight?.takeIf{it.signum()>0}?.stripTrailingZeros()?.toPlainString().orEmpty())})}
    var next by remember{mutableIntStateOf(rows.size)}
    val total=male.toLong()+female.toLong()
    val ids=runCatching{rows.map{row->
        require(row.weight.isBlank()||pigletWeight(row.weight)!=null)
        IdentityPigletInput(row.weight.takeIf(String::isNotBlank)?.let(::pigletWeight),row.tag.trim().takeIf(String::isNotBlank),row.notch.trim().takeIf(String::isNotBlank),false,row.sex)
    }}.getOrNull()
    val draft=if(total==facts.stock.toLong()&&ids!=null&&(weight.isBlank()||pigletWeight(weight)!=null))runCatching{
        PigletQuickDraft(PigletQuickKind.INFO,female=female,male=male,identities=ids,weight=weight.takeIf(String::isNotBlank)?.let(::pigletWeight))
    }.getOrNull()else null
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        if(!result?.identities.isNullOrEmpty())Text(stringResource(R.string.ph_existing_id_readonly),color=SentriTheme.colors.muted)
        SentriStepper(stringResource(R.string.ph_male),male,0,facts.stock.coerceAtLeast(male),{male=it},Modifier.testTag("piglet-male-count"),enabled=canEdit)
        SentriStepper(stringResource(R.string.ph_female),female,0,facts.stock.coerceAtLeast(female),{female=it},Modifier.testTag("piglet-female-count"),enabled=canEdit)
        if(total!=facts.stock.toLong())Text(stringResource(R.string.ph_sex_total,facts.stock),color=SentriTheme.colors.muted)
        SentriSectionHeading(stringResource(R.string.ph_identities),meta=stringResource(R.string.ph_identified,rows.size,facts.stock))
        rows.forEach{row->key(row.key){SentriPanel{Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            fun update(value:PigletIdentityDraft){rows=rows.map{if(it.key==row.key)value else it}}
            SentriField(row.tag,{update(row.copy(tag=it))},stringResource(R.string.ph_tag),Modifier.testTag("piglet-id-tag-${row.key}"),enabled=canEdit)
            SentriField(row.notch,{update(row.copy(notch=it))},stringResource(R.string.ph_notch),enabled=canEdit)
            SentriSegment(listOf(SentriSegmentOption("male",stringResource(R.string.ph_male),enabled=canEdit),SentriSegmentOption("female",stringResource(R.string.ph_female),enabled=canEdit)),
                when(row.sex){PigletSex.MALE->"male";PigletSex.FEMALE->"female";else->""},stringResource(R.string.ph_sex),{update(row.copy(sex=if(it=="male")PigletSex.MALE else PigletSex.FEMALE))},Modifier.testTag("piglet-id-sex-${row.key}"))
            SentriField(row.weight,{update(row.copy(weight=it))},stringResource(R.string.ph_birth_weight),unit="kg",optional=true,enabled=canEdit,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal))
            if(canEdit)SentriButton(stringResource(R.string.ph_remove_id),{rows=rows.filter{it.key!=row.key}},primary=false)
        }}}}
        if(canEdit&&rows.size<facts.stock)SentriButton(stringResource(R.string.ph_add_id),{rows=rows+PigletIdentityDraft(next++)},Modifier.fillMaxWidth().testTag("piglet-add-id"),primary=false)
        if(showWeight)SentriField(weight,{weight=it},stringResource(R.string.ph_weight),optional=true,unit="kg",enabled=canEdit,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal))
        else SentriOptionalAction(stringResource(R.string.ph_weight),{showWeight=true},enabled=canEdit)
        SentriButton(stringResource(R.string.feed_adjust_apply),{draft?.let(onSave)},Modifier.fillMaxWidth().testTag("piglet-info-save"),enabled=canEdit&&draft!=null&&pigletDraftAllowed(draft,facts))
    }
}
