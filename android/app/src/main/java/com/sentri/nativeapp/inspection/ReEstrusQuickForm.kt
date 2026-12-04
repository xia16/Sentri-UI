package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.ReEstrusStatus
import kotlinx.coroutines.launch

@Composable internal fun ReEstrusQuickForm(onLoad:(suspend()->ReEstrusQuickState)?=null,onRecover:(suspend(String)->Unit)?=null,onSave:suspend(ReEstrusQuickDraft)->ReEstrusQuickResult) {
    var choice by remember{mutableStateOf<ReEstrusStatus?>(null)}
    var saved by remember{mutableStateOf<ReEstrusQuickDraft?>(null)}
    var busy by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)}
    var confirmed by remember{mutableStateOf(false)}
    var confirming by remember{mutableStateOf(false)}
    var recovering by remember{mutableStateOf(false)}
    var recoverError by remember{mutableStateOf(false)}
    var result by remember{mutableStateOf<ReEstrusQuickResult?>(null)}
    var loading by remember{mutableStateOf(onLoad!=null)}
    var awaitingInitial by remember{mutableStateOf(true)}
    LaunchedEffect(Unit){
        if(onLoad!=null) {
            try {
                val initial=onLoad();choice=initial.draft?.status;
                saved=initial.draft;confirmed=initial.confirmed;result=initial.result
                if(initial.draft!=null)awaitingInitial=false
            }catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){error=true}
            finally{loading=false}
            while(true){
                kotlinx.coroutines.delay(3000)
                if(!busy)try{
                    val next=onLoad();result=next.result
                    if(awaitingInitial&&choice==null&&next.draft!=null){choice=next.draft?.status;saved=next.draft;confirmed=next.confirmed;awaitingInitial=false}
                }catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Preserve last known record. */}
            }
        }
    }
    val needsReview=result?.status in setOf(com.sentri.nativeapp.offline.CommandStatus.UNCERTAIN,com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED)
    val scope=rememberCoroutineScope()
    val draft=choice?.let{ReEstrusQuickDraft(it)}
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
        SentriPanel { Column { listOf(ReEstrusStatus.NOT_RE_ESTRUS,ReEstrusStatus.SIGNS_OF_RE_ESTRUS,ReEstrusStatus.RE_ESTRUS).forEach { status ->
            SentriRow(stringResource(when(status){ReEstrusStatus.NOT_RE_ESTRUS->R.string.rhq_not_returned;ReEstrusStatus.RE_ESTRUS->R.string.rhq_returned;ReEstrusStatus.SIGNS_OF_RE_ESTRUS->R.string.rhq_signs}),null,null,
                if(!busy&&!confirmed&&!loading&&!needsReview)({awaitingInitial=false;choice=status}) else null,selected=choice==status)
        } } }
        if(error)Text(stringResource(R.string.rhq_error),color=SentriTheme.colors.red)
        if(loading)Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        if(saved!=null)Text(stringResource(when(result?.status){
            com.sentri.nativeapp.offline.CommandStatus.SYNCED->R.string.rhq_synced
            com.sentri.nativeapp.offline.CommandStatus.UNCERTAIN->R.string.rhq_uncertain
            com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED->R.string.rhq_review
            null->R.string.rhq_existing
            else->if(confirmed)R.string.rhq_confirm_queued else R.string.rhq_saved}),color=SentriTheme.colors.muted)
        if(onRecover!=null&&result?.status in setOf(com.sentri.nativeapp.offline.CommandStatus.QUEUED,com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED))
            SentriButton(stringResource(R.string.rhq_recover),{recoverError=false;recovering=true},Modifier.fillMaxWidth(),primary=false,enabled=!busy&&!loading)
        if(confirmed&&choice!=ReEstrusStatus.RE_ESTRUS&&!needsReview)SentriButton(stringResource(R.string.rhq_another),{
            awaitingInitial=false;choice=null;saved=null;confirmed=false;result=null
        },Modifier.fillMaxWidth(),primary=false,enabled=!busy&&!loading)
        SentriButton(stringResource(R.string.rhq_save),{save(false)},Modifier.fillMaxWidth(),enabled=draft?.valid==true&&!busy&&!confirmed&&!loading&&!needsReview)
        if(choice!=null)SentriButton(stringResource(R.string.rhq_confirm),{confirming=true},Modifier.fillMaxWidth(),primary=false,
            enabled=saved==draft&&saved!=null&&!busy&&!confirmed&&!loading&&!needsReview)
    }
    if(recovering)SentriSheet(stringResource(R.string.rhq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)recovering=false},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.rhq_cancel_record),{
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
        Text(stringResource(R.string.rhq_recover_warning))
        if(recoverError)Text(stringResource(R.string.rhq_recover_error),color=SentriTheme.colors.red)
    }
    if(confirming)SentriSheet(stringResource(R.string.rhq_confirm),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)confirming=false},
        footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.rhq_confirm),{save(true)},Modifier.weight(1f),enabled=!busy)
        }}){Text(stringResource(if(choice==ReEstrusStatus.RE_ESTRUS)R.string.rhq_negative_warning else R.string.rhq_positive_warning))}
}

@Composable internal fun ReEstrusQuickTaskContent(pig:com.sentri.nativeapp.pigs.PigProfile,task:com.sentri.nativeapp.production.TaskMetadata,onSave:suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile,ReEstrusQuickDraft)->ReEstrusQuickResult,onLoad:(suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile)->ReEstrusQuickState)?=null,onRecover:(suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile,String)->Unit)?=null) {
    SentriPanel { SentriRow(pig.earTag?:pig.earNotch?:stringResource(R.string.inspection_no_tag),
        stringResource(R.string.connected_batch,task.batch.serial),"tag",null) }
    ReEstrusQuickForm(onLoad=onLoad?.let{load->{load(task,pig)}},onRecover=onRecover?.let{recover->{id->recover(task,pig,id)}}){onSave(task,pig,it)}
}
