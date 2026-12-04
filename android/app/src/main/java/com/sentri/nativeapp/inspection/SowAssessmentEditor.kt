package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.*

/** Android form shared by postpartum checks and the sow half of a weaning record. */
@Composable internal fun SowAssessmentEditor(draft:PostpartumQuickDraft,editable:Boolean,onChange:(PostpartumQuickDraft)->Unit) {
    var showNote by remember{mutableStateOf(draft.description.isNotEmpty())}
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)) {
            SentriPanel{Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(16.dp)){
                PostpartumChoice(stringResource(R.string.pp_body),BodyConditionScore.entries.map{it.name to stringResource(when(it){BodyConditionScore.SCORE_1->R.string.biz_body_condition_score_1;BodyConditionScore.SCORE_2->R.string.biz_body_condition_score_2;BodyConditionScore.SCORE_3->R.string.biz_body_condition_score_3;BodyConditionScore.SCORE_4->R.string.biz_body_condition_score_4;BodyConditionScore.SCORE_5->R.string.biz_body_condition_score_5})},draft.assessment.body.name,editable,"postpartum-body"){onChange(draft.copy(assessment=draft.assessment.copy(body=BodyConditionScore.valueOf(it))))}
                PostpartumChoice(stringResource(R.string.pp_mastitis),listOf(MastitisSeverity.NO_MASSTITIS to R.string.biz_mastitis_no_masstitis,MastitisSeverity.MILD to R.string.biz_mastitis_mild,MastitisSeverity.MODERATE to R.string.biz_mastitis_moderate,MastitisSeverity.SEVERE to R.string.biz_mastitis_severe).map{it.first.name to stringResource(it.second)},draft.assessment.mastitis.name,editable,"postpartum-mastitis"){onChange(draft.copy(assessment=draft.assessment.copy(mastitis=MastitisSeverity.valueOf(it))))}
                PostpartumChoice(stringResource(R.string.pp_milk),listOf(MilkProductionCapacity.POOR to R.string.biz_milk_poor,MilkProductionCapacity.MEDIUM to R.string.biz_milk_medium,MilkProductionCapacity.GOOD to R.string.biz_milk_good).map{it.first.name to stringResource(it.second)},draft.assessment.milk.name,editable,"postpartum-milk"){onChange(draft.copy(assessment=draft.assessment.copy(milk=MilkProductionCapacity.valueOf(it))))}
                PostpartumChoice(stringResource(R.string.pp_discharge),listOf(SecretionStatus.NORMAL to R.string.biz_secretion_normal,SecretionStatus.ABNORMAL to R.string.biz_secretion_abnormal).map{it.first.name to stringResource(it.second)},draft.assessment.secretion.name,editable,"postpartum-secretion"){onChange(draft.copy(assessment=draft.assessment.copy(secretion=SecretionStatus.valueOf(it))))}
                PostpartumChoice(stringResource(R.string.pp_feeding),listOf(FeedingSituation.NORMAL to R.string.biz_feeding_normal,FeedingSituation.REDUCED_INTAKE to R.string.biz_feeding_reduced_intake,FeedingSituation.REFUSAL_TO_EAT to R.string.biz_feeding_refusal_to_eat).map{it.first.name to stringResource(it.second)},draft.assessment.feeding.name,editable,"postpartum-feeding"){onChange(draft.copy(assessment=draft.assessment.copy(feeding=FeedingSituation.valueOf(it))))}
                PostpartumChoice(stringResource(R.string.pp_activity),listOf(ActivityLevel.NORMAL to R.string.biz_activity_normal,ActivityLevel.LAME to R.string.biz_activity_lame,ActivityLevel.UNWILLING_TO_MOVE to R.string.biz_activity_unwilling_to_move).map{it.first.name to stringResource(it.second)},draft.assessment.activity.name,editable,"postpartum-activity"){onChange(draft.copy(assessment=draft.assessment.copy(activity=ActivityLevel.valueOf(it))))}
                PostpartumChoice(stringResource(R.string.pp_backfat),listOf(BackfatThickness.THIN to R.string.biz_backfat_thin,BackfatThickness.MODERATE to R.string.biz_backfat_moderate,BackfatThickness.THICK to R.string.biz_backfat_thick).map{it.first.name to stringResource(it.second)},draft.assessment.backfat.name,editable,"postpartum-backfat"){onChange(draft.copy(assessment=draft.assessment.copy(backfat=BackfatThickness.valueOf(it))))}
            }}
            if(showNote||draft.description.isNotBlank())SentriField(draft.description,{onChange(draft.copy(description=it.take(500)))},stringResource(R.string.pp_observation),Modifier.testTag("postpartum-note"),singleLine=false,minLines=2,enabled=editable,optional=true)
            else if(editable)SentriOptionalAction(stringResource(R.string.pp_observation),{showNote=true})
            SentriPanel{Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                PostpartumChoice(stringResource(R.string.pp_cull),listOf("no" to stringResource(R.string.pp_no_cull),"yes" to stringResource(R.string.pp_recommend_cull)),if(draft.obsoleted)"yes" else "no",editable,"postpartum-cull"){
                    onChange(draft.copy(obsoleted=it=="yes",reason=if(it=="yes")draft.reason else ""))
                }
                if(draft.obsoleted)SentriField(draft.reason,{onChange(draft.copy(reason=it.take(500)))},stringResource(R.string.pp_cull_reason),Modifier.testTag("postpartum-reason"),singleLine=false,minLines=2,enabled=editable,optional=true)
            }}
            if(draft.assessment.prolapse!=null||draft.assessment.recurred!=null||draft.assessment.resolved!=null)PostpartumProlapseSummary(draft.assessment)
    }
}
@Composable private fun PostpartumChoice(title:String,options:List<Pair<String,String>>,selected:String,enabled:Boolean,tag:String,onSelect:(String)->Unit){
    Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
        Text(title)
        SentriSegment(options.map{SentriSegmentOption(it.first,it.second,enabled=enabled)},selected,title,onSelect,Modifier.testTag(tag))
    }
}
@Composable private fun PostpartumProlapseSummary(value:SowAssessment){
    SentriPanel{Column{
        value.prolapse?.let{SentriRow(stringResource(R.string.pp_prolapse),stringResource(when(it){ProlapseType.NONE->R.string.biz_prolapse_none;ProlapseType.RECTAL->R.string.biz_prolapse_rectal;ProlapseType.UTERINE->R.string.biz_prolapse_uterine;ProlapseType.VAGINAL->R.string.biz_prolapse_vaginal}),null,null)}
        value.recurred?.let{SentriRow(stringResource(R.string.pp_recurred),stringResource(if(it)R.string.pp_yes else R.string.pp_no),null,null)}
        value.resolved?.let{SentriRow(stringResource(R.string.pp_resolved),stringResource(if(it)R.string.pp_yes else R.string.pp_no),null,null)}
    }}
}
