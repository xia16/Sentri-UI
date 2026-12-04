package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.EstrusStatus
import kotlinx.coroutines.launch

@Composable internal fun EstrusQuickForm(onLoad:(suspend()->EstrusQuickState)?=null,onRecover:(suspend(String)->Unit)?=null,onSavedAndNext:(()->Unit)?=null,onSave:suspend(EstrusQuickDraft)->EstrusQuickResult) {
    var choice by remember{mutableStateOf<EstrusStatus?>(null)}
    var saved by remember{mutableStateOf<EstrusQuickDraft?>(null)}
    var busy by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)}
    var confirmed by remember{mutableStateOf(false)}
    var recovering by remember{mutableStateOf(false)}
    var recoverError by remember{mutableStateOf(false)}
    var result by remember{mutableStateOf<EstrusQuickResult?>(null)}
    var loading by remember{mutableStateOf(onLoad!=null)}
    var awaitingInitial by remember{mutableStateOf(true)}
    LaunchedEffect(Unit){
        if(onLoad!=null) {
            try {
                val initial=onLoad();choice=initial.draft?.status?.takeIf{it!=EstrusStatus.NOT_IN_ESTRUS};
                saved=initial.draft;confirmed=initial.confirmed;result=initial.result
                if(initial.draft!=null)awaitingInitial=false
            }catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){error=true}
            finally{loading=false}
            while(true){
                kotlinx.coroutines.delay(3000)
                if(!busy)try{
                    val next=onLoad();result=next.result;confirmed=next.confirmed
                    if(awaitingInitial&&choice==null&&next.draft!=null&&next.draft.status!=EstrusStatus.NOT_IN_ESTRUS){choice=next.draft?.status;saved=next.draft;confirmed=next.confirmed;awaitingInitial=false}
                }catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Preserve last known record. */}
            }
        }
    }
    val needsReview=result?.status in setOf(com.sentri.nativeapp.offline.CommandStatus.UNCERTAIN,com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED)
    val scope=rememberCoroutineScope()
    val draft=choice?.let{EstrusQuickDraft(it)}
    fun save(confirm:Boolean,advance:Boolean=false) {
        val value=draft?:return
        if(busy)return
        busy=true;error=false
        scope.launch {
            var success=false
            try { result=onSave(value.copy(confirm=confirm));saved=value;confirmed=confirm
                success=result?.status in setOf(com.sentri.nativeapp.offline.CommandStatus.QUEUED,com.sentri.nativeapp.offline.CommandStatus.SYNCED)
            }
            catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}
            catch(_:Exception){error=true}
            finally{busy=false}
            if(success&&advance)onSavedAndNext?.invoke()
        }
    }
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)) {
        SentriPanel { Column { listOf(EstrusStatus.SIGNS_OF_ESTRUS,EstrusStatus.IN_ESTRUS).forEach { status ->
            SentriRow(stringResource(when(status){EstrusStatus.NOT_IN_ESTRUS->R.string.ehq_not_in_heat;EstrusStatus.IN_ESTRUS->R.string.ehq_in_heat;EstrusStatus.SIGNS_OF_ESTRUS->R.string.ehq_signs}),null,null,
                if(!busy&&!confirmed&&!loading&&!needsReview)({awaitingInitial=false;choice=status}) else null,selected=choice==status)
        } } }
        if(error)Text(stringResource(R.string.ehq_error),color=SentriTheme.colors.red)
        if(loading)Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        if(saved!=null&&(saved?.status==choice||confirmed||needsReview))Text(stringResource(when(result?.status){
            com.sentri.nativeapp.offline.CommandStatus.SYNCED->R.string.ehq_synced
            com.sentri.nativeapp.offline.CommandStatus.UNCERTAIN->R.string.ehq_uncertain
            com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED->R.string.ehq_review
            null->R.string.ehq_existing
            else->if(confirmed)R.string.ehq_confirm_queued else R.string.ehq_saved}),color=SentriTheme.colors.muted)
        if(onRecover!=null&&result?.status in setOf(com.sentri.nativeapp.offline.CommandStatus.QUEUED,com.sentri.nativeapp.offline.CommandStatus.FAILED,com.sentri.nativeapp.offline.CommandStatus.CONFLICTED))
            SentriButton(stringResource(R.string.ehq_recover),{recoverError=false;recovering=true},Modifier.fillMaxWidth(),primary=false,enabled=!busy&&!loading)
        SentriButton(stringResource(if(choice==EstrusStatus.IN_ESTRUS)R.string.ht_confirm_heat else R.string.ht_save_observation),
            {save(choice==EstrusStatus.IN_ESTRUS)},Modifier.fillMaxWidth(),
            enabled=draft?.valid==true&&!busy&&!confirmed&&!loading&&!needsReview)
        if(onSavedAndNext!=null)SentriButton(stringResource(if(choice==EstrusStatus.IN_ESTRUS)R.string.ht_confirm_next else R.string.ht_save_next),
            {save(choice==EstrusStatus.IN_ESTRUS,true)},Modifier.fillMaxWidth(),primary=false,
            enabled=draft?.valid==true&&!busy&&!confirmed&&!loading&&!needsReview)
    }
    if(recovering)SentriSheet(stringResource(R.string.ehq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)recovering=false},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.ehq_cancel_record),{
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
        Text(stringResource(R.string.ehq_recover_warning))
        if(recoverError)Text(stringResource(R.string.ehq_recover_error),color=SentriTheme.colors.red)
    }

}

@Composable internal fun EstrusQuickTaskContent(pig:com.sentri.nativeapp.pigs.PigProfile,task:com.sentri.nativeapp.production.TaskMetadata,onSave:suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile,EstrusQuickDraft)->EstrusQuickResult,onLoad:(suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile)->EstrusQuickState)?=null,onRecover:(suspend(com.sentri.nativeapp.production.TaskMetadata,com.sentri.nativeapp.pigs.PigProfile,String)->Unit)?=null) {
    SentriPanel { SentriRow(pig.earTag?:pig.earNotch?:stringResource(R.string.inspection_no_tag),
        stringResource(R.string.connected_batch,task.batch.serial),"tag",null) }
    EstrusQuickForm(onLoad=onLoad?.let{load->{load(task,pig)}},onRecover=onRecover?.let{recover->{id->recover(task,pig,id)}}){onSave(task,pig,it)}
}
