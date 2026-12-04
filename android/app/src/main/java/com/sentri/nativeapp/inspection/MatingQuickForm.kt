package com.sentri.nativeapp.inspection

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.CommandStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.text.DateFormat
import java.util.Date

internal fun matingDisplayTime(at:String):String = runCatching { DateFormat.getDateTimeInstance(DateFormat.MEDIUM,DateFormat.SHORT)
    .format(Date(com.sentri.nativeapp.network.TimestampInstant.seconds(at).movePointRight(3).toLong())) }.getOrDefault(at)
@Composable private fun matingStatus(status:CommandStatus):String = stringResource(when(status){
    CommandStatus.SYNCED->R.string.hrecord_synced;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing
    CommandStatus.UNCERTAIN->R.string.mq_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review
    CommandStatus.CANCELLED->R.string.hrecord_cancelled;else->R.string.hrecord_queued})

@Composable internal fun MatingQuickForm(pig:PigProfile,task:TaskMetadata,callbacks:MatingQuickCallbacks) {
    val scope=rememberCoroutineScope()
    var facts by remember(pig.id,task.id){mutableStateOf<MatingQuickContext?>(null)}
    var records by remember(pig.id,task.id){mutableStateOf<List<MatingQuickResult>>(emptyList())}
    var source by remember{mutableStateOf<MatingSource?>(null)}
    var heat by remember{mutableStateOf(false)}
    var extra by remember{mutableStateOf(false)}
    var submitted by remember{mutableStateOf(false)}
    var loading by remember{mutableStateOf(true)}
    var busy by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)}
    var picking by remember{mutableStateOf(false)}
    var recovering by remember{mutableStateOf<MatingQuickResult?>(null)}
    var recoveryError by remember{mutableStateOf(false)}
    var reload by remember{mutableIntStateOf(0)}
    var shown by remember{mutableIntStateOf(10)}
    LaunchedEffect(pig.id,task.id,reload) {
        loading=true;error=false
        try {
            records=callbacks.records(task.id,pig.id)
            val value=callbacks.context(task.id,pig.id);facts=value
            if(source==null) {
                val previous=records.lastOrNull()?.input
                source=value.plannedSources.singleOrNull{candidate->if(previous!=null)candidate.type==previous.sourceType&&candidate.id==previous.sourceId else candidate.id==value.row?.summary?.lastWith}
            }
            if(reload==0&&records.any{it.status!=CommandStatus.SYNCED})submitted=true
        }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}
        finally{loading=false}
    }
    LaunchedEffect(pig.id,task.id) {
        while(true) {
            kotlinx.coroutines.delay(3000)
            if(!busy)try{records=callbacks.records(task.id,pig.id)}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep last state. */}
        }
    }
    LaunchedEffect(records.lastOrNull{it.status==CommandStatus.SYNCED}?.operationId) {
        if(facts!=null)try{facts=callbacks.context(task.id,pig.id)}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Preserve the known snapshot. */}
    }
    val pending=records.filter{it.status!=CommandStatus.SYNCED}
    val review=pending.firstOrNull{it.status in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN,CommandStatus.FAILED,CommandStatus.CONFLICTED)}
    val current=facts
    val row=current?.row
    val observedCount=row?.summary?.count?:row?.records?.size?:0
    val total=observedCount+pending.size
    val reached=current?.targetCount?.let{total>=it}==true
    val needHeat=row?.summary?.estrusAt==null&&pending.none{it.input.confirmHeat}
    val armed=(!reached||extra)&&!submitted
    val canSave=current?.eligible==true&&!loading&&!busy&&review==null&&armed&&source!=null&&
        (!needHeat||heat)&&(source?.type!=MatingSourceType.SEMEN||current.plannedSources.any{it.key==source?.key})
    val lastTime=pending.lastOrNull()?.input?.occurredAt?:row?.summary?.lastAt
    val hours=lastTime?.let{runCatching{(System.currentTimeMillis()/1000.0-com.sentri.nativeapp.network.TimestampInstant.seconds(it).toDouble())/3600}.getOrNull()}
    val colors=SentriTheme.colors
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)) {
        SentriPanel{SentriRow(pig.earTag?.takeIf(String::isNotBlank)?:pig.earNotch?:stringResource(R.string.inspection_no_tag),
            stringResource(R.string.connected_batch,task.batch.serial),"tag",null)}
        if(loading)Text(stringResource(R.string.inspection_loading),color=colors.muted)
        if(current!=null&&!current.eligible)Text(stringResource(R.string.mq_unavailable),color=colors.amber)
        if(current?.cached==true||pending.isNotEmpty())Text(stringResource(R.string.mq_time_gap),color=colors.amber)
        current?.targetCount?.let{Text(stringResource(R.string.mq_count,observedCount,it),color=colors.muted)}
        if(submitted&&records.lastOrNull()?.status==CommandStatus.SYNCED)Text(stringResource(R.string.hrecord_synced),color=colors.muted)
        val history=row?.records.orEmpty().sortedBy{it.times}
        val numbered=row?.summary?.count==history.size&&history.withIndex().all{(i,r)->r.times==i+1}
        if(history.size>shown)SentriButton(stringResource(R.string.mq_earlier),{shown+=10},primary=false)
        if(history.isNotEmpty()||pending.isNotEmpty())SentriPanel{Column {
            val visible=history.takeLast(shown)
            visible.forEachIndexed{i,record->
                val material=record.semen?.semenId?:record.boar?.boarEarTag?.takeIf(String::isNotBlank)?:record.boar?.boarEarNotch?:record.with
                MatingTimelineRow(stringResource(R.string.mq_number,record.times),listOfNotNull(record.at?.let(::matingDisplayTime),material).joinToString(" · "),
                    first=i==0,last=i==visible.lastIndex&&pending.isEmpty())
            }
            pending.forEachIndexed{i,local-> MatingTimelineRow(stringResource(R.string.mq_local),
                "${matingDisplayTime(local.input.occurredAt)} · ${local.input.sourceId}\n${matingStatus(local.status)}",
                first=history.isEmpty()&&i==0,last=i==pending.lastIndex,pending=true) }
        }}
        if(review?.status in setOf(CommandStatus.FAILED,CommandStatus.CONFLICTED)||pending.any{it.status==CommandStatus.QUEUED})
            SentriButton(stringResource(R.string.pq_recover),{recovering=review?:pending.firstOrNull();recoveryError=false},
                Modifier.fillMaxWidth(),primary=false,enabled=!busy&&!loading&&review?.status !in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN))
        if(current!=null&&armed) {
            Text(if(numbered)stringResource(R.string.mq_next_number,total+1)else stringResource(R.string.mq_next),color=colors.ink)
            SentriPanel{SentriRow(source?.label?:stringResource(R.string.mq_choose),source?.donor,"chart",{picking=true})}
            if(needHeat)SentriRow(stringResource(R.string.mq_confirm_heat),null,"check",if(!busy)({heat=!heat})else null,selected=heat)
            if(hours!=null&&hours>=0&&current.intervalHours?.let{hours<it}==true)
                Text(stringResource(R.string.mq_interval,current.intervalHours.toString()),color=colors.amber)
            SentriButton(if(needHeat)stringResource(R.string.mq_save_heat) else source?.let{stringResource(R.string.mq_save,it.label)}?:stringResource(R.string.mq_confirm),{
                val snapshot=facts;val selected=source
                if(snapshot!=null&&selected!=null&&!busy){busy=true;error=false;scope.launch{
                    try{callbacks.save(snapshot,MatingQuickDraft(selected,heat,extra));records=callbacks.records(task.id,pig.id);submitted=true;heat=false}
                    catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}
                    finally{busy=false}
                }}
            },Modifier.fillMaxWidth(),enabled=canSave)
        } else if(current?.eligible==true&&review==null&&!loading) {
            SentriButton(stringResource(if(reached)R.string.mq_extra else R.string.mq_another),{extra=true;submitted=false;reload++},
                Modifier.fillMaxWidth(),primary=false,enabled=!busy)
        }
        if(error) {
            Text(stringResource(R.string.mq_error),color=colors.red)
            SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy&&!loading)
        }
    }
    if(picking&&current!=null)MatingSourcePicker(current.plannedSources,callbacks.boars,callbacks.findBoar,{picking=false}){source=it;picking=false}
    recovering?.let{candidate->SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)recovering=null},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.pq_cancel_record),{
                if(!busy){busy=true;scope.launch{
                    try{callbacks.cancel(task.id,pig.id,candidate.operationId);recovering=null;submitted=false;extra=false;reload++}
                    catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){recoveryError=true}
                    finally{busy=false}
                }}
            },Modifier.weight(1f),enabled=!busy)
        }
    }){
        Text(stringResource(R.string.mq_cancel_warning))
        if(recoveryError)Text(stringResource(R.string.pq_recover_error),color=colors.red)
    }}
}
@Composable private fun MatingTimelineRow(title:String,detail:String,first:Boolean,last:Boolean,pending:Boolean=false) {
    val colors=SentriTheme.colors
    var titleHeight by remember{mutableFloatStateOf(18f)}
    Row(Modifier.height(IntrinsicSize.Min).padding(horizontal=14.dp)){
        Canvas(Modifier.width(20.dp).fillMaxHeight()){
            val y=12.dp.toPx()+titleHeight/2;val x=5.dp.toPx()
            drawLine(colors.line,Offset(x,if(first)y else 0f),Offset(x,if(last)y else size.height),1.dp.toPx())
            drawCircle(if(pending)colors.amber else colors.muted,3.dp.toPx(),Offset(x,y))
        }
        Column(Modifier.weight(1f).padding(vertical=12.dp),verticalArrangement=Arrangement.spacedBy(4.dp)){
            Text(title,color=colors.ink,onTextLayout={titleHeight=it.getLineBottom(0)-it.getLineTop(0)})
            Text(detail,color=colors.muted,style=androidx.compose.material3.MaterialTheme.typography.bodySmall)
        }
    }
}
