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
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.CommandStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.math.BigDecimal

@Composable internal fun GrowingQuickForm(pig:PigProfile,task:TaskMetadata,callbacks:GrowingQuickCallbacks){
    val scope=rememberCoroutineScope()
    var ending by remember{mutableStateOf(false)};var discardCheck by remember{mutableStateOf(false)};var edited by remember{mutableStateOf(false)};var endRecord by remember{mutableStateOf<GrowingCompletionResult?>(null)}
    var facts by remember{mutableStateOf<GrowingQuickContext?>(null)};var record by remember{mutableStateOf<GrowingQuickResult?>(null)}
    var fields by remember{mutableStateOf(List(6){""})}
    var initialized by remember{mutableStateOf(false)};var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)};var error by remember{mutableStateOf(false)}
    var reload by remember{mutableIntStateOf(0)};var confirming by remember{mutableStateOf(false)};var recovering by remember{mutableStateOf(false)}
    LaunchedEffect(task.id,pig.id,reload){loading=true;error=false
        try{val value=callbacks.context(task.id,pig.id);facts=value;endRecord=callbacks.completion?.record?.invoke(task.id);record=value.location?.let{callbacks.record(task.id,it)}
            if(!initialized){record?.input?.assessment?.let{fields=listOf(it.healthyCount.toString(),it.weakCount.toString(),it.malformedCount.toString(),it.femaleCount.toString(),it.maleCount.toString(),it.totalWeight.stripTrailingZeros().toPlainString())};initialized=true}
        }catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(task.id,pig.id){while(true){kotlinx.coroutines.delay(3000)
        if(!busy&&record?.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN))try{facts?.location?.let{val latest=callbacks.record(task.id,it);if(latest?.status!=record?.status){record=latest;reload++}}}catch(c:CancellationException){throw c}catch(_:Exception){/* Keep local draft. */}
    }}
    val current=facts
    val pending=record?.status.let{it!=null&&it!=CommandStatus.SYNCED}
    val editable=!loading&&!busy&&!error&&current?.eligible==true&&!pending&&endRecord?.status.let{it==null||it==CommandStatus.SYNCED}
    val value=runCatching{
        val n=fields.take(5).map{require(it.matches(Regex("[0-9]+")));it.toInt()}
        val weight=if(fields[5].isBlank())current?.report?.totalWeight?:BigDecimal.ZERO else fields[5].trim().replace(',','.').toBigDecimal()
        GrowingAssessment(n[0],n[2],n[3],n[4],weight,n[1]).also{require(growingTotal(it)==Math.addExact(it.femaleCount,it.maleCount))}
    }.getOrNull()
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{SentriRow(stringResource(R.string.gq_pen,pig.location?.penLocation?:pig.locationCode.orEmpty()),stringResource(R.string.connected_batch,task.batch.serial),"chart",null)}
        if(loading)Text(stringResource(R.string.inspection_loading))
        if(current?.cached==true)Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
        current?.let{f->
            Text(stringResource(R.string.gq_members,f.members.size),color=SentriTheme.colors.muted)
            f.report?.let{r->SentriPanel{Column{SentriRow(stringResource(R.string.gq_last_total),r.totalCount.toString(),null,null)
                SentriRow(stringResource(R.string.gq_last_weight),r.totalWeight.takeIf{it.signum()>0}?.let{stringResource(R.string.ph_kg,it.stripTrailingZeros().toPlainString())}?:stringResource(R.string.ph_not_recorded),null,null)
                r.checkedAt?.let{SentriRow(stringResource(R.string.gq_last_check),matingDisplayTime(it),null,null)}
            }}}
        }
        val labels=listOf(R.string.gq_healthy,R.string.gq_weak,R.string.gq_malformed,R.string.ph_female,R.string.ph_male,R.string.gq_weight)
        SentriPanel{Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){labels.forEachIndexed{i,label->
            SentriField(fields[i],{v->edited=true;fields=fields.mapIndexed{j,old->if(i==j)v else old}},stringResource(label),Modifier.testTag("growing-field-$i"),enabled=editable,unit=if(i==5)"kg"else null,optional=i==5,
                keyboardOptions=KeyboardOptions(keyboardType=if(i==5)KeyboardType.Decimal else KeyboardType.Number))
        }}}
        if(!loading)Text(stringResource(R.string.gq_scope),color=SentriTheme.colors.muted)
        if(current!=null&&!current.eligible)Text(stringResource(R.string.gq_unavailable),color=SentriTheme.colors.muted)
        record?.let{saved->Text(stringResource(when(saved.status){CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.hrecord_synced;CommandStatus.UNCERTAIN->R.string.pp_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled}),color=SentriTheme.colors.muted)
            if(saved.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))SentriButton(stringResource(R.string.pq_recover),{recovering=true},primary=false)
        }
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy)}
        if(endRecord?.status.let{it!=null&&it!=CommandStatus.SYNCED})Text(stringResource(R.string.ge_pending),color=SentriTheme.colors.muted)
        SentriButton(stringResource(R.string.wq_save),{confirming=true},Modifier.fillMaxWidth().testTag("growing-save"),enabled=editable&&value!=null)
        if(callbacks.completion?.enabledStages?.contains(current?.task?.stage)==true)SentriButton(stringResource(R.string.ge_open),{if(edited)discardCheck=true else ending=true},Modifier.fillMaxWidth().testTag("growing-end-open"),primary=false,enabled=!busy&&!loading)
    }
    if(discardCheck)SentriSheet(stringResource(R.string.ge_unsaved_title),stringResource(R.string.home_back),stringResource(R.string.home_close),{discardCheck=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.ge_keep_editing),close,Modifier.weight(1f),primary=false)
        SentriButton(stringResource(R.string.ge_discard),{discardCheck=false;edited=false;fields=List(6){""};initialized=false;reload++;ending=true},Modifier.weight(1f).testTag("growing-discard-before-end"))
    }}){Text(stringResource(R.string.ge_unsaved))}
    if(ending&&callbacks.completion!=null)SentriSheet(stringResource(if(task.kind==ProductionTaskKind.NURSERY)R.string.ge_nursery_title else R.string.ge_fattening_title),stringResource(R.string.home_back),stringResource(R.string.home_close),{ending=false;reload++}){
        GrowingCompletionForm(task.id,callbacks.completion)
    }
    if(confirming&&current!=null&&value!=null)SentriSheet(stringResource(R.string.gq_confirm),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)confirming=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.wq_save),{busy=true;scope.launch{try{record=callbacks.save(current,value,true);edited=false;confirming=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("growing-confirm-save"),enabled=!busy)
    }}){Text(stringResource(R.string.gq_confirmation,growingTotal(value),current.members.size));if(error)Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red)}
    if(recovering&&record!=null)SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)recovering=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.pq_cancel_record),{busy=true;scope.launch{try{callbacks.cancel(requireNotNull(record).operationId);recovering=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f),enabled=!busy)
    }}){Text(stringResource(R.string.pp_cancel));if(error)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}
}
