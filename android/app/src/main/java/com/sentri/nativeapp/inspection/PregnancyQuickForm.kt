package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.PregnancyStatus
import kotlinx.coroutines.launch

@Composable internal fun PregnancyQuickForm(onLoad:(suspend()->PregnancyQuickState)?=null,onRecover:(suspend(String)->Unit)?=null,onSave:suspend(PregnancyQuickDraft)->PregnancyQuickResult) {
    var choice by remember{mutableStateOf<PregnancyStatus?>(null)}
    var days by remember{mutableStateOf("")}
    var saved by remember{mutableStateOf<PregnancyQuickDraft?>(null)}
    var busy by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)}
    var confirmed by remember{mutableStateOf(false)}
    var confirming by remember{mutableStateOf(false)}
    var recovering by remember{mutableStateOf(false)}
    var recoverError by remember{mutableStateOf(false)}
    var result by remember{mutableStateOf<PregnancyQuickResult?>(null)}
    var loading by remember{mutableStateOf(onLoad!=null)}
    var awaitingInitial by remember{mutableStateOf(true)}
    LaunchedEffect(Unit){
        if(onLoad!=null) {
            try {
                val initial=onLoad();choice=initial.draft?.status;days=initial.draft?.recheckDays?.toString().orEmpty()
                saved=initial.draft;confirmed=initial.confirmed;result=initial.result
                if(initial.draft!=null)awaitingInitial=false
            }catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){error=true}
            finally{loading=false}
            while(true){
                kotlinx.coroutines.delay(3000)
                if(!busy)try{
                    val next=onLoad();result=next.result
                    if(awaitingInitial&&choice==null&&next.draft!=null){choice=next.draft?.status;days=next.draft?.recheckDays?.toString().orEmpty();saved=next.draft;confirmed=next.confirmed;awaitingInitial=false}
                }catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Preserve last known record. */}
            }
        }
    }
    val needsReview=result?.status in setOf(com.sentri.nativeapp.offline.CommandStatus.UNCERTAIN,com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED)
    val scope=rememberCoroutineScope()
    val draft=choice?.let{PregnancyQuickDraft(it,if(it==PregnancyStatus.NOT_SURE)days.toIntOrNull() else null)}
    fun save(confirm:Boolean) {
        val value=draft?:return
        if(busy)return
        busy=true;error=false
        scope.launch {
            try { result=onSave(value.copy(confirm=confirm));saved=value;confirmed=confirm }
            catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}
            catch(_:Exception){error=true}
            finally{busy=false;confirming=false}
        }
    }
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)) {
        SentriPanel { Column { PregnancyStatus.entries.forEach { status ->
            SentriRow(stringResource(when(status){PregnancyStatus.PREGNANT->R.string.pq_pregnant;PregnancyStatus.NOT_PREGNANT->R.string.pq_empty;PregnancyStatus.NOT_SURE->R.string.pq_unsure}),null,null,
                if(!busy&&!confirmed&&!loading&&!needsReview)({awaitingInitial=false;choice=status}) else null,selected=choice==status)
        } } }
        if(choice==PregnancyStatus.NOT_SURE)SentriField(days,{days=it.filter(Char::isDigit).take(4)},stringResource(R.string.pq_days),enabled=!busy&&!confirmed&&!loading&&!needsReview,
            keyboardOptions=androidx.compose.foundation.text.KeyboardOptions(keyboardType=androidx.compose.ui.text.input.KeyboardType.Number))
        if(error)Text(stringResource(R.string.pq_error),color=SentriTheme.colors.red)
        if(loading)Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        if(saved!=null)Text(stringResource(when(result?.status){
            com.sentri.nativeapp.offline.CommandStatus.SYNCED->R.string.pq_synced
            com.sentri.nativeapp.offline.CommandStatus.UNCERTAIN->R.string.pq_uncertain
            com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED->R.string.pq_review
            null->R.string.pq_existing
            else->if(confirmed)R.string.pq_confirm_queued else R.string.pq_saved}),color=SentriTheme.colors.muted)
        if(onRecover!=null&&result?.status in setOf(com.sentri.nativeapp.offline.CommandStatus.QUEUED,com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED))
            SentriButton(stringResource(R.string.pq_recover),{recoverError=false;recovering=true},Modifier.fillMaxWidth(),primary=false,enabled=!busy&&!loading)
        SentriButton(stringResource(R.string.pq_save),{save(false)},Modifier.fillMaxWidth(),enabled=draft?.valid==true&&!busy&&!confirmed&&!loading&&!needsReview)
        if(choice!=null&&choice!=PregnancyStatus.NOT_SURE)SentriButton(stringResource(R.string.pq_confirm),{confirming=true},Modifier.fillMaxWidth(),primary=false,
            enabled=saved==draft&&saved!=null&&!busy&&!confirmed&&!loading&&!needsReview)
    }
    if(recovering)SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)recovering=false},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.pq_cancel_record),{
                val id=result?.operationId
                if(id!=null&&onRecover!=null&&!busy){busy=true;error=false;scope.launch{
                    try{onRecover(id);result=null;saved=null;confirmed=false;recovering=false}
                    catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}
                    catch(_:Exception){recoverError=true}
                    finally{busy=false}
                }}
            },Modifier.weight(1f),enabled=!busy)
        }
    }){
        Text(stringResource(R.string.pq_recover_warning))
        if(recoverError)Text(stringResource(R.string.pq_recover_error),color=SentriTheme.colors.red)
    }
    if(confirming)SentriSheet(stringResource(R.string.pq_confirm),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)confirming=false},
        footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.pq_confirm),{save(true)},Modifier.weight(1f),enabled=!busy)
        }}){Text(stringResource(if(choice==PregnancyStatus.NOT_PREGNANT)R.string.pq_negative_warning else R.string.pq_positive_warning))}
}

@Composable internal fun PregnancyQuickTaskContent(pig:com.sentri.nativeapp.pigs.PigProfile,task:com.sentri.nativeapp.production.TaskMetadata,onSave:suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile,PregnancyQuickDraft)->PregnancyQuickResult,onLoad:(suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile)->PregnancyQuickState)?=null,onRecover:(suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile,String)->Unit)?=null) {
    SentriPanel { SentriRow(pig.earTag?:pig.earNotch?:stringResource(R.string.inspection_no_tag),
        stringResource(R.string.connected_batch,task.batch.serial),"tag",null) }
    PregnancyQuickForm(onLoad=onLoad?.let{load->{load(task,pig)}},onRecover=onRecover?.let{recover->{id->recover(task,pig,id)}}){onSave(task,pig,it)}
}
