package com.sentri.nativeapp.inspection

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile

internal fun PigProfile.hasWalkIdentity() = !earTag.isNullOrBlank() || !earNotch.isNullOrBlank()
internal fun splitWalkPigs(pigs:List<PigProfile>): Pair<List<PigProfile>,List<PigProfile>> =
    pigs.partition { it.hasWalkIdentity() }.let { (tagged,groups) -> tagged.sortedWith(compareBy({it.earTag?:it.earNotch},{it.id})) to groups }

@Composable internal fun UntaggedGroupRow(total:Int,selected:Int?,onToggle:()->Unit,onCount:()->Unit,conditions:List<String> = emptyList(),diseaseNames:Set<String> = emptySet()) {
    val c=SentriTheme.colors
    Row(Modifier.fillMaxWidth().heightIn(min = 72.dp)
        .background(if (selected != null) c.well else c.paper)
        .padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Checkbox(selected!=null,{onToggle()},Modifier.size(48.dp))
        Column(Modifier.weight(1f).clickable(onClick = onCount).heightIn(min = 48.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterVertically)) {
            Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(6.dp)) {
                Box(Modifier.size(18.dp)) {
                    SentriIcon("tag",null,Modifier.size(18.dp),c.muted)
                    androidx.compose.foundation.Canvas(Modifier.fillMaxSize()){drawLine(c.muted,androidx.compose.ui.geometry.Offset(0f,size.height),androidx.compose.ui.geometry.Offset(size.width,0f),1.5.dp.toPx())}
                }
                Text(stringResource(R.string.ir_group,total),fontFamily=SentriType.sans,fontSize=14.sp,color=c.ink)
            }
            if(conditions.isNotEmpty()) Row(horizontalArrangement=Arrangement.spacedBy(5.dp)) {
                conditions.take(2).forEach { label ->
                    val disease=label.substringBeforeLast(" · ") in diseaseNames
                    androidx.compose.material3.Surface(modifier=Modifier.weight(1f,fill=false),shape=androidx.compose.foundation.shape.RoundedCornerShape(5.dp),color=if(disease)c.redWash else c.paper,border=if(disease)null else androidx.compose.foundation.BorderStroke(1.dp,c.line)) {
                        Text(label,Modifier.padding(horizontal=5.dp,vertical=3.dp),maxLines=1,overflow=androidx.compose.ui.text.style.TextOverflow.Ellipsis,fontFamily=SentriType.sans,fontSize=12.sp,color=if(disease)c.red else c.ink)
                    }
                }
                if(conditions.size>2)Text("+${conditions.size-2}",fontSize=12.sp,color=c.muted)
            }
        }
        androidx.compose.material3.Surface(onClick=onCount,shape=androidx.compose.foundation.shape.RoundedCornerShape(8.dp),color=c.paper,border=androidx.compose.foundation.BorderStroke(1.dp,c.line),modifier=Modifier.padding(horizontal=12.dp)) {
            Box(Modifier.widthIn(min=54.dp).heightIn(min=48.dp).padding(horizontal=12.dp),contentAlignment=Alignment.Center) {
                Text((selected?:total).toString(),fontFamily=SentriType.mono,fontSize=16.sp,color=c.ink)
            }
        }
    }
}
@Composable internal fun UntaggedCountSheet(code:String,max:Int,current:Int?,onBack:()->Unit,onDone:(Int)->Unit) {
    var text by remember(code,max,current) { mutableStateOf((current?:max).toString()) }
    val count=text.toIntOrNull()
    var replace by remember(code,current){mutableStateOf(true)}
    SentriSheet(stringResource(R.string.move_no_id),stringResource(R.string.home_back),stringResource(R.string.home_close),onBack,avoidIme=true, centeredTitle=true, compactHeader=true,
        headerContent={ Text(code,fontFamily=SentriType.mono,fontSize=13.sp,color=SentriTheme.colors.muted) },
        footerContent={ close -> Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,leadingIcon="back")
            SentriButton(stringResource(R.string.ir_done),{count?.let(onDone)},Modifier.weight(1f),enabled=count!=null&&count in 0..max)
        } }) {
        Column(Modifier.fillMaxWidth(),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(10.dp)) {
            Text(stringResource(R.string.ir_how_many),fontFamily=SentriType.sans,fontSize=14.sp,color=SentriTheme.colors.muted)
            Text(text.ifEmpty{"0"},fontFamily=SentriType.mono,fontSize=40.sp,color=if(count!=null&&count>max)SentriTheme.colors.red else SentriTheme.colors.ink)
            Text(stringResource(R.string.ir_of,max),fontFamily=SentriType.sans,fontSize=12.sp,color=if(count!=null&&count>max)SentriTheme.colors.red else SentriTheme.colors.muted)
        }
        Column(verticalArrangement=Arrangement.spacedBy(8.dp)) {
            listOf(listOf("1","2","3"),listOf("4","5","6"),listOf("7","8","9"),listOf("all","0","backspace")).forEach{keys->
                Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) { keys.forEach { key ->
                    val label=when(key){"all"->stringResource(R.string.inspection_lens_all);"backspace"->"⌫";else->key}
                    androidx.compose.material3.Surface(onClick={
                        text=when(key){"all"->max.toString();"backspace"->text.dropLast(1);else->(if(replace)key else (text+key)).take(7).trimStart('0').ifEmpty { "0" }}
                        replace=key=="all"
                    },modifier=Modifier.weight(1f).height(52.dp),shape=androidx.compose.foundation.shape.RoundedCornerShape(10.dp),color=SentriTheme.colors.well) {
                        Box(Modifier.fillMaxSize(),contentAlignment=Alignment.Center){Text(label,fontFamily=SentriType.sans,fontSize=if(key=="all")14.sp else 23.sp,color=SentriTheme.colors.ink)}
                    }
                } }
            }
        }
    }
}
