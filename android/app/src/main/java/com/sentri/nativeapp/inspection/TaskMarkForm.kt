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
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.TaskMetadata
import com.sentri.nativeapp.offline.CommandStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun ProductionTaskMark(pig:PigProfile,task:TaskMetadata,callbacks:TaskMarkCallbacks){
    var open by remember(task.id,pig.id){mutableStateOf(false)}
    var opened by remember(task.id,pig.id){mutableStateOf(false)}
    var mark by remember(task.id,pig.id){mutableStateOf(task.pigs.singleOrNull{it.id==pig.id}?.mark)}
    LaunchedEffect(open){if(!open&&opened)try{mark=callbacks.context(task.id,pig.id).member?.mark}catch(c:CancellationException){throw c}catch(_:Exception){/* Keep the last known mark. */}}
    SentriPanel{SentriRow(stringResource(R.string.tm_title),mark,"note",{opened=true;open=true},Modifier.testTag("task-mark-open"))}
    if(open)SentriSheet(stringResource(R.string.tm_title),stringResource(R.string.home_back),stringResource(R.string.home_close),{open=false}){TaskMarkForm(task.id,pig.id,callbacks)}
}
@Composable internal fun TaskMarkForm(task:String,pig:String,callbacks:TaskMarkCallbacks){
    val scope=rememberCoroutineScope()
    var facts by remember{mutableStateOf<TaskMarkContext?>(null)};var record by remember{mutableStateOf<TaskMarkResult?>(null)}
    var text by remember{mutableStateOf("")};var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)};var error by remember{mutableStateOf(false)}
    var reload by remember{mutableIntStateOf(0)};var delete by remember{mutableStateOf(false)};var cancel by remember{mutableStateOf(false)}
    LaunchedEffect(task,pig,reload){loading=true;error=false
        try{facts=callbacks.context(task,pig);record=callbacks.record(task,pig);text=record?.takeIf{it.status!=CommandStatus.SYNCED}?.input?.mark?:facts?.member?.mark.orEmpty()}
        catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(task,pig){while(true){kotlinx.coroutines.delay(3000)
        if(!busy&&record?.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN))try{val latest=callbacks.record(task,pig);if(latest?.status!=record?.status){record=latest;reload++}}catch(c:CancellationException){throw c}catch(_:Exception){/* Preserve local text. */}
    }}
    val pending=record?.status.let{it!=null&&it!=CommandStatus.SYNCED}
    val existing=facts?.member?.mark
    val editable=!loading&&!busy&&!error&&facts?.eligible==true&&!pending
    suspend fun save(value:String?){val shown=facts?:return;busy=true;error=false
        try{record=callbacks.save(shown,value);delete=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}
    }
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        if(loading)Text(stringResource(R.string.inspection_loading))
        if(facts?.cached==true)Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
        SentriField(text,{text=it.take(500)},stringResource(R.string.tm_content),Modifier.testTag("task-mark-text"),singleLine=false,minLines=3,enabled=editable&&existing.isNullOrEmpty())
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy)}
        if(facts!=null&&facts?.eligible!=true)Text(stringResource(R.string.tm_unavailable),color=SentriTheme.colors.muted)
        record?.let{saved->Text(stringResource(when(saved.status){CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.hrecord_synced;CommandStatus.UNCERTAIN->R.string.pp_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled}),color=SentriTheme.colors.muted)
            if(saved.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))SentriButton(stringResource(R.string.pq_cancel_record),{cancel=true},primary=false)
        }
        if(!existing.isNullOrEmpty())SentriButton(stringResource(R.string.tm_delete),{delete=true},Modifier.testTag("task-mark-delete"),enabled=editable,primary=false)
        else SentriButton(stringResource(R.string.tm_save),{scope.launch{save(text)}},Modifier.fillMaxWidth().testTag("task-mark-save"),enabled=editable&&text.isNotBlank())
    }
    if(delete||cancel)SentriSheet(stringResource(if(delete)R.string.tm_delete else R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy){delete=false;cancel=false}},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.tm_confirm),{scope.launch{if(delete)save(null)else{busy=true;try{record?.let{callbacks.cancel(task,pig,it.operationId)};cancel=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}}},Modifier.weight(1f).testTag("task-mark-confirm"),enabled=!busy)
    }}){Text(stringResource(if(delete)R.string.tm_delete_confirm else R.string.pp_cancel))}
}
