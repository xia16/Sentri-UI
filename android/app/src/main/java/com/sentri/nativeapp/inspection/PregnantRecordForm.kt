package com.sentri.nativeapp.inspection

import android.app.DatePickerDialog
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.CommandStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.util.Calendar
import java.util.Locale

@Composable internal fun PregnantRecordForm(pig:PigProfile,callbacks:PregnantRecordCallbacks) {
    val scope=rememberCoroutineScope();val androidContext=LocalContext.current
    var facts by remember(pig.id){mutableStateOf<PregnantRecordContext?>(null)}
    var choice by remember{mutableStateOf<PregnancyStatus?>(null)}
    var join by remember{mutableStateOf(false)}
    var selectedBatch by remember{mutableStateOf<ProductionBatch?>(null)}
    var matingAt by remember{mutableStateOf<String?>(null)}
    var day by remember{mutableStateOf("")}
    var dateOnly by remember{mutableStateOf(false)}
    var dateConfirmed by remember{mutableStateOf(false)}
    var result by remember{mutableStateOf<PregnantRecordResult?>(null)}
    var loading by remember{mutableStateOf(true)}
    var busy by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)}
    var picking by remember{mutableStateOf(false)}
    var cancelling by remember{mutableStateOf(false)}
    var cancelError by remember{mutableStateOf(false)}
    var reload by remember{mutableIntStateOf(0)}
    var dateDialog by remember{mutableStateOf<DatePickerDialog?>(null)}
    DisposableEffect(Unit){onDispose{dateDialog?.dismiss()}}
    LaunchedEffect(pig.id,reload){
        loading=true;error=false
        try{
            val pending=callbacks.load(pig.id,null);result=pending
            val current=callbacks.context(pig.id);facts=current
            if(pending!=null){
                choice=PregnancyStatus.PREGNANT;join=pending.input.targetBatchId!=null
                matingAt=pending.input.matingAt;day=pending.input.matingDay;dateOnly=pending.input.dateOnly;dateConfirmed=true
            }else if(matingAt==null){
                matingAt=reliablePregnancyMatingAt(current.pig);day=matingAt?.let(::pregnancyMatingDay).orEmpty()
            }
        }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}
        finally{loading=false}
    }
    LaunchedEffect(pig.id){while(true){
        kotlinx.coroutines.delay(3000)
        if(!busy)result?.let{saved->try{callbacks.load(pig.id,saved.operationId)?.let{result=it}}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep original record. */}}
    }}
    val current=facts
    val editable=!loading&&!busy&&result==null
    val canSave=editable&&current?.eligible==true&&choice==PregnancyStatus.PREGNANT&&dateConfirmed&&matingAt!=null&&
        (!join||selectedBatch?.let(::pregnantJoinCandidate)==true)
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{SentriRow(pig.earTag?.takeIf(String::isNotBlank)?:pig.earNotch?:stringResource(R.string.inspection_no_tag),
            current?.productionBatch?.let{stringResource(R.string.connected_batch,it.serial)}?:if(current!=null)stringResource(R.string.inspection_production_no_batch)else null,"tag",null)}
        if(loading)Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        if(current?.productionBatch!=null)Text(stringResource(R.string.pregrecord_batch_gap),color=SentriTheme.colors.amber)
        SentriPanel{Column{PregnancyStatus.entries.forEach{status->
            SentriRow(stringResource(when(status){PregnancyStatus.PREGNANT->R.string.pq_pregnant;PregnancyStatus.NOT_PREGNANT->R.string.pq_empty;PregnancyStatus.NOT_SURE->R.string.pq_unsure}),
                null,null,if(editable)({choice=status})else null,selected=choice==status)
        }}}
        if(choice==PregnancyStatus.PREGNANT){
            SentriPanel{Column{
                SentriRow(stringResource(R.string.hrecord_only),stringResource(R.string.pregrecord_no_batch),null,
                    if(editable)({join=false;selectedBatch=null})else null,selected=!join)
                SentriRow(stringResource(R.string.hrecord_join),null,null,if(editable)({join=true})else null,selected=join)
            }}
            if(join)SentriPanel{SentriRow(selectedBatch?.let{stringResource(R.string.connected_batch,it.serial)}?:result?.input?.targetBatchId?:stringResource(R.string.hrecord_choose_batch),selectedBatch?.line?.name,"chart",if(editable&&current?.eligible==true)({picking=true})else null)}
            SentriPanel{SentriRow(stringResource(R.string.pregrecord_mating_date),day.ifBlank{stringResource(R.string.pregrecord_choose_date)},"clock",if(editable)({
                val calendar=Calendar.getInstance()
                if(day.isNotBlank())runCatching{val parts=day.split('-').map(String::toInt);calendar.set(parts[0],parts[1]-1,parts[2])}
                dateDialog=DatePickerDialog(androidContext,{_,year,month,date->
                    val value=String.format(Locale.ROOT,"%04d-%02d-%02d",year,month+1,date)
                    val resolved=pregnancyMatingAtForDay(value,current?.pig?.let{value->reliablePregnancyMatingAt(value)})
                    day=value;matingAt=resolved.first;dateOnly=resolved.second;dateConfirmed=false
                },calendar.get(Calendar.YEAR),calendar.get(Calendar.MONTH),calendar.get(Calendar.DAY_OF_MONTH)).apply{datePicker.maxDate=System.currentTimeMillis();show()}
            })else null,Modifier.testTag("pregnant-record-date"))}
            if(day.isBlank())Text(stringResource(R.string.pregrecord_date_needed),color=SentriTheme.colors.muted)
            else SentriRow(stringResource(R.string.pregrecord_confirm_date),null,"check",if(editable)({dateConfirmed=!dateConfirmed})else null,selected=dateConfirmed)
        }else if(choice!=null)Text(stringResource(R.string.pregrecord_outcome_gap),color=SentriTheme.colors.amber)
        result?.let{Text(stringResource(when(it.status){CommandStatus.SYNCED->R.string.hrecord_synced;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;
            CommandStatus.UNCERTAIN->R.string.pregrecord_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;
            CommandStatus.CANCELLED->R.string.hrecord_cancelled;else->R.string.hrecord_queued}),color=SentriTheme.colors.muted)}
        if(error){Text(stringResource(R.string.pregrecord_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy&&!loading)}
        if(result?.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))
            SentriButton(stringResource(R.string.pq_recover),{cancelling=true;cancelError=false},Modifier.fillMaxWidth(),primary=false,enabled=!busy)
        SentriButton(stringResource(if(join)R.string.pregrecord_save_join else R.string.pregrecord_save),{
            val snapshot=facts;val at=matingAt
            if(snapshot!=null&&at!=null&&!busy){busy=true;error=false;scope.launch{
                try{result=callbacks.save(snapshot,PregnantRecordDraft(at,day,dateOnly,selectedBatch?.id.takeIf{join}))}
                catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}
                finally{busy=false}
            }}
        },Modifier.fillMaxWidth(),enabled=canSave)
    }
    if(picking)InspectionProductionBatchPicker(callbacks.batches,{picking=false},accept=::pregnantJoinCandidate,statusKind=ProductionTaskKind.FARROWING){selectedBatch=it;join=true;picking=false}
    if(cancelling)SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)cancelling=false},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.pq_cancel_record),{
                val saved=result
                if(saved!=null&&!busy){busy=true;scope.launch{
                    try{callbacks.cancel(pig.id,saved.operationId);result=null;cancelling=false;dateConfirmed=false;reload++}
                    catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){cancelError=true}
                    finally{busy=false}
                }}
            },Modifier.weight(1f),enabled=!busy)
        }
    }){Text(stringResource(R.string.hrecord_cancel_warning));if(cancelError)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}
}
