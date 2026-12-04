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
import com.sentri.nativeapp.production.ProductionTaskStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun GrowingCompletionForm(task:String,callbacks:GrowingCompletionCallbacks){
    val scope=rememberCoroutineScope()
    var facts by remember(task){mutableStateOf<GrowingCompletionContext?>(null)};var record by remember(task){mutableStateOf<GrowingCompletionResult?>(null)}
    var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)};var error by remember{mutableStateOf(false)}
    var reload by remember{mutableIntStateOf(0)};var confirming by remember{mutableStateOf(false)};var cancelling by remember{mutableStateOf(false)}
    LaunchedEffect(task,reload){loading=true;error=false
        try{facts=callbacks.context(task);record=callbacks.record(task)}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(task){while(true){kotlinx.coroutines.delay(3000)
        if(!busy&&record?.status in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN))try{val latest=callbacks.record(task);if(latest?.status!=record?.status){record=latest;reload++}}
        catch(c:CancellationException){throw c}catch(_:Exception){/* No new ending attempt from polling. */}
    }}
    val current=facts
    val enabled=!loading&&!busy&&!error&&current?.ready==true&&record==null&&current.task.stage in callbacks.enabledStages
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        if(loading)Text(stringResource(R.string.inspection_loading))
        current?.let{value->
            SentriPanel{Column{
                SentriRow(stringResource(R.string.connected_batch,value.metadata.batch.serial),stringResource(R.string.ge_scope),"chart",null)
                if(value.membersValid)SentriRow(stringResource(R.string.ge_progress),stringResource(R.string.ge_checked,value.checked,value.pens.size),null,null)
                else SentriRow(stringResource(R.string.ge_progress),stringResource(R.string.ge_members_unknown),null,null)
            }}
            if(value.membersValid)SentriPanel{Column{value.pens.forEach{pen->SentriRow(listOfNotNull(pen.unitLabel?:pen.unit,pen.label?:pen.code).joinToString(" · "),stringResource(if(pen.checkedAt==null)R.string.ge_unchecked else R.string.ge_checked_pen),if(pen.checkedAt==null)"location"else "check",null)}}}
            if(value.cached||!value.online)Text(stringResource(R.string.ge_online),color=SentriTheme.colors.muted)
            if(value.metadata.status!=ProductionTaskStatus.RUNNING&&record?.status!=CommandStatus.SYNCED)Text(stringResource(if(value.metadata.status==ProductionTaskStatus.COMPLETED)R.string.ge_done else R.string.ge_start_first),color=SentriTheme.colors.muted)
            if(value.blocking>0)Text(stringResource(R.string.ge_blocking,value.blocking),color=SentriTheme.colors.muted)
        }
        record?.let{saved->Text(stringResource(when(saved.status){CommandStatus.QUEUED->R.string.ge_not_sent;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.ge_done;CommandStatus.UNCERTAIN->R.string.ge_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled}),color=SentriTheme.colors.muted)
            if(saved.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))SentriButton(stringResource(R.string.ge_cancel),{cancelling=true},primary=false)
        }
        if(error)Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red)
        SentriButton(stringResource(R.string.ge_refresh),{reload++},Modifier.testTag("growing-end-refresh"),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.ge_submit),{confirming=true},Modifier.fillMaxWidth().testTag("growing-end-submit"),enabled=enabled)
    }
    if(confirming&&current!=null)SentriSheet(stringResource(R.string.ge_submit),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)confirming=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.ge_confirm),{busy=true;scope.launch{try{record=callbacks.submit(current);confirming=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("growing-end-confirm"),enabled=!busy)
    }}){Text(stringResource(R.string.ge_confirmation,current.metadata.batch.serial,current.pens.size));if(error)Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red)}
    if(cancelling)SentriSheet(stringResource(R.string.ge_cancel),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)cancelling=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.tm_confirm),{busy=true;scope.launch{try{record?.let{callbacks.cancel(task,it.operationId)};cancelling=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("growing-end-cancel-confirm"),enabled=!busy)
    }}){Text(stringResource(R.string.pp_cancel));if(error)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}
}
