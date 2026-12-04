package com.sentri.nativeapp.inspection

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.pigs.PigProfile

@Composable internal fun InspectionConditionSummary(pig:PigProfile,onFinding:(PigCondition)->Unit,onTasks:()->Unit, markedId: String? = null) {
    val chinese=LocalConfiguration.current.locales[0].language=="zh"
    val active = activeConditions(pig).orEmpty().sortedByDescending { it.id == markedId }
    Column(verticalArrangement=Arrangement.spacedBy(6.dp)) {
        active.filter{it.care!=ConditionCare.NO_ACTION_NEEDED}.forEach { condition ->
            val days=healthDay(condition.startedAt)
            Surface(color=SentriTheme.colors.amberWash,shape=RoundedCornerShape(9.dp),modifier=Modifier.fillMaxWidth().clickable{onFinding(condition)}) {
                Row(Modifier.padding(horizontal=12.dp,vertical=10.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(10.dp)) {
                    SentriIcon(when(condition.care){ConditionCare.MONITOR->"monitor";ConditionCare.TREAT_IN_PLACE->"treat";else->"hospital"},null,Modifier.size(18.dp),SentriTheme.colors.muted)
                    Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(3.dp)) {
                        Text(condition.label(chinese),fontFamily=SentriType.sans,fontSize=14.sp,fontWeight=FontWeight.SemiBold,color=SentriTheme.colors.ink)
                        HealthHint(listOfNotNull(stringResource(healthCareLabel(condition.care)),days?.let{stringResource(R.string.hu_day,it.toInt())}).joinToString(" · "))
                    }
                    SentriIcon("chevron",null,Modifier.size(14.dp),SentriTheme.colors.muted)
                }
            }
        }
    }
    val ongoing=active.filter{it.care==ConditionCare.NO_ACTION_NEEDED}
    if(ongoing.isNotEmpty()) SentriPanel(Modifier.fillMaxWidth()){Column{ongoing.forEach { condition ->
        SentriRow(condition.label(chinese),listOfNotNull(stringResource(healthCareLabel(condition.care)),condition.note?.takeIf(String::isNotBlank)).joinToString(" · "),
            null,{onFinding(condition)})
    }}}
    val closed=pig.conditions.orEmpty().filter{it.status!=ConditionStatus.ACTIVE}
    if(closed.isNotEmpty()) {
        HealthHint(stringResource(R.string.hu_closed_conditions))
        SentriPanel(Modifier.fillMaxWidth()){Column{closed.forEach { condition->
            SentriRow(condition.label(chinese),stringResource(healthStatusLabel(condition.status)),"check",{onFinding(condition)})
        }}}
    }
    SentriPanel(Modifier.fillMaxWidth()){SentriRow(stringResource(R.string.hu_treatments),null,"treat",onTasks)}
}

/** ConditionTag compact: act = red alert, watch = outline, ongoing = plain muted. Never infer care from disease kind. */
@Composable internal fun InspectionConditionTags(conditions:List<PigCondition>,modifier:Modifier=Modifier) {
    val c=SentriTheme.colors
    val chinese=LocalConfiguration.current.locales[0].language=="zh"
    val ordered=conditions.filter{it.status==ConditionStatus.ACTIVE}.sortedBy { when(it.care){ConditionCare.MOVE_TO_HOSPITAL_PEN->0;ConditionCare.TREAT_IN_PLACE->1;ConditionCare.MONITOR->2;else->3} }
    val first=ordered.firstOrNull()
    Row(modifier,verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(5.dp,Alignment.End)) {
        if(first!=null) {
            val act=first.care in setOf(ConditionCare.TREAT_IN_PLACE,ConditionCare.MOVE_TO_HOSPITAL_PEN)
            val watch=first.care==ConditionCare.MONITOR
            val description=ordered.map { it.label(chinese)+" · "+stringResource(healthCareLabel(it.care)) }.joinToString(" · ")
            Surface(Modifier.weight(1f,fill=false).semantics{contentDescription=description},
                color=if(act)c.redWash else androidx.compose.ui.graphics.Color.Transparent,
                border=if(watch)BorderStroke(1.dp,c.line)else null,shape=RoundedCornerShape(5.dp)) {
                Row(Modifier.padding(horizontal=if(act||watch)5.dp else 0.dp,vertical=3.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(3.dp)) {
                    if(act)SentriIcon("alert",null,Modifier.size(12.dp),c.red)
                    Text(first.label(chinese),fontFamily=SentriType.sans,fontSize=12.sp,fontWeight=if(act)FontWeight.SemiBold else FontWeight.Normal,
                        color=if(act)c.red else if(watch)c.ink else c.muted,maxLines=1,overflow=TextOverflow.Ellipsis)
                }
            }
            if(ordered.size>1)Text("+${ordered.size-1}",fontFamily=SentriType.sans,fontSize=12.sp,color=c.muted)
        }
    }
}
