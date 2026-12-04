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
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun PostpartumQuickForm(pig:PigProfile,task:TaskMetadata,callbacks:PostpartumQuickCallbacks) {
    val scope=rememberCoroutineScope()
    var facts by remember(task.id,pig.id){mutableStateOf<PostpartumQuickContext?>(null)}
    var saved by remember(task.id,pig.id){mutableStateOf<PostpartumQuickResult?>(null)}
    var draft by remember(task.id,pig.id){mutableStateOf(PostpartumQuickDraft(postpartumDefaultAssessment()))}
    var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)};var reload by remember{mutableIntStateOf(0)}
    var recovering by remember{mutableStateOf(false)};var recoverError by remember{mutableStateOf(false)}
    LaunchedEffect(task.id,pig.id,reload){
        loading=true;error=false
        try{
            val value=callbacks.context(task.id,pig.id);facts=value;saved=callbacks.record(task.id,pig.id)
            val result=value.row?.result
            val assessment=postpartumAssessment(result?.assessment)
            saved?.let{draft=it.input.draft}?:run{if(assessment!=null)draft=PostpartumQuickDraft(assessment,result?.description.orEmpty(),result?.obsoleted==true,if(result?.obsoleted==true)result.obsoletedReason.orEmpty() else "")}
        }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(task.id,pig.id){while(true){
        kotlinx.coroutines.delay(3000)
        if(!busy&&saved?.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN)){
            try{val latest=callbacks.record(task.id,pig.id);if(latest?.status!=saved?.status){saved=latest;reload++}}
            catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep the original intent. */}
        }
    }}
    val value=facts
    val editable=!loading&&!busy&&value?.editable==true&&saved==null&&!error
    val recorded=value?.row?.result
    val unknown=recorded!=null && (recorded.assessment!=null && postpartumAssessment(recorded.assessment)==null || recorded.checkedAt!=null && recorded.assessment==null)
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{SentriRow(pig.earTag?.takeIf(String::isNotBlank)?:pig.earNotch?:stringResource(R.string.inspection_no_tag),stringResource(R.string.connected_batch,task.batch.serial),"tag",null)}
        if(loading)Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        if(value?.cached==true)Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
        recorded?.farrowingAt?.let{Text(stringResource(R.string.pp_farrowed_at,matingDisplayTime(it)),color=SentriTheme.colors.muted)}
        if(unknown)Text(stringResource(R.string.pp_unknown),color=SentriTheme.colors.amber)
        else if(!loading&&value!=null){
            SowAssessmentEditor(draft,editable){draft=it}
        }
        if(recorded?.checkedAt!=null)Text(stringResource(R.string.pp_recorded_at,matingDisplayTime(recorded.checkedAt)),color=SentriTheme.colors.muted)
        saved?.let{result->Text(stringResource(when(result.status){CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.hrecord_synced;CommandStatus.UNCERTAIN->R.string.pp_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled}),color=SentriTheme.colors.muted)
            if(result.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))SentriButton(stringResource(R.string.pq_recover),{recovering=true;recoverError=false},primary=false)
        }
        if(!loading&&value!=null&&!value.editable&&saved==null)Text(stringResource(if(recorded?.assessment!=null||recorded?.checkedAt!=null)R.string.pp_readonly else R.string.pp_unavailable),color=SentriTheme.colors.muted)
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy&&!loading)}
        if(recorded?.assessment==null&&saved==null)SentriButton(stringResource(R.string.pp_save),{val snapshot=value?:return@SentriButton;busy=true;scope.launch{
            try{saved=callbacks.save(snapshot,draft);reload++}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}finally{busy=false}
        }},Modifier.fillMaxWidth().testTag("postpartum-save"),enabled=editable)
    }
    if(recovering)saved?.let{result->SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)recovering=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.pq_cancel_record),{busy=true;scope.launch{try{callbacks.cancel(task.id,pig.id,result.operationId);saved=null;recovering=false;reload++}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){recoverError=true}finally{busy=false}}},Modifier.weight(1f),enabled=!busy)
    }}){Text(stringResource(R.string.pp_cancel));if(recoverError)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}}
}
