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

@Composable internal fun WeaningQuickForm(pig:PigProfile,task:TaskMetadata,callbacks:WeaningQuickCallbacks,execute:Boolean=false) {
    val scope=rememberCoroutineScope()
    var executionOpen by remember{mutableStateOf(false)}
    var executionConfirm by remember{mutableStateOf(false)}
    var finalDraft by remember{mutableStateOf<WeaningQuickDraft?>(null)}
    var facts by remember(task.id,pig.id){mutableStateOf<WeaningQuickContext?>(null)}
    var saved by remember(task.id,pig.id){mutableStateOf<WeaningQuickResult?>(null)}
    var draft by remember(task.id,pig.id){mutableStateOf<WeaningQuickDraft?>(null)}
    var sow by remember{mutableStateOf<PostpartumQuickDraft?>(null)}
    var sowChange by remember{mutableStateOf<PostpartumQuickDraft?>(null)}
    var editor by remember{mutableStateOf<String?>(null)};var editing by remember{mutableStateOf(true)}
    var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)};var error by remember{mutableStateOf(false)}
    var reload by remember{mutableIntStateOf(0)};var initialized by remember{mutableStateOf(false)}
    var confirming by remember{mutableStateOf(false)};var countConfirmed by remember{mutableStateOf(false)};var countReason by remember{mutableStateOf("")}
    var recovering by remember{mutableStateOf(false)};var recoverError by remember{mutableStateOf(false)}
    LaunchedEffect(task.id,pig.id,reload){loading=true;error=false
        try{
            val current=callbacks.context(task.id,pig.id);facts=current;saved=callbacks.record(task.id,pig.id)
            if(!initialized){
                val original=requireNotNull(current.row?.result)
                draft=saved?.input?.draft?:runCatching{WeaningQuickDraft(farrowingCounts(original.counts),original.femaleCount,original.maleCount,null,weaningIdentities(original))}.getOrNull()
                sow=postpartumAssessment(original.sow.assessment)?.let{PostpartumQuickDraft(it,original.sow.description.orEmpty(),original.sow.obsoleted,if(original.sow.obsoleted)original.sow.obsoletedReason.orEmpty()else "")}
                editing=saved==null&&(execute||original.sow.checkedAt==null);initialized=true
            }
        }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(task.id,pig.id){while(true){kotlinx.coroutines.delay(3000)
        if(!busy&&saved?.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN)){
            try{val latest=callbacks.record(task.id,pig.id);if(latest?.status!=saved?.status){saved=latest;if(editor==null)reload++}}
            catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep local intent. */}
        }
    }}
    val current=facts;val original=current?.row?.result
    val pending=saved?.status.let{it!=null&&it!=CommandStatus.SYNCED}
    val editable=!loading&&!busy&&!error&&current?.eligible==true&&(!execute||current.executionReady)&&!pending&&editing
    suspend fun send(value:WeaningQuickDraft){val shown=facts?:return;busy=true;error=false
        try{saved=callbacks.save(shown,value);draft=value;editing=false;confirming=false;reload++}
        catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}finally{busy=false}
    }
    suspend fun submit(value:WeaningQuickDraft){if(execute){confirming=false;finalDraft=value;executionConfirm=true}else send(value)}
    val total=draft?.counts?.let(::weaningTotal)?:original?.counts?.let(::weaningTotal)?:0
    val shownSow=sowChange?:draft?.sow?:sow
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{SentriRow(pig.earTag?.takeIf(String::isNotBlank)?:pig.earNotch?:stringResource(R.string.inspection_no_tag),stringResource(R.string.connected_batch,task.batch.serial),"tag",null)}
        if(loading)Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        if(current?.cached==true)Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
        original?.sow?.farrowingAt?.let{Text(stringResource(R.string.pp_farrowed_at,matingDisplayTime(it)),color=SentriTheme.colors.muted)}
        if(pig.lifecycle=="DEAD")Text(stringResource(R.string.wq_sow_dead),color=SentriTheme.colors.muted)
        if(current!=null&&original!=null){
            SentriPanel{Column{
                SentriRow(stringResource(R.string.wq_piglets),stringResource(R.string.wq_litter_summary,total,draft?.female?:original.femaleCount,draft?.male?:original.maleCount),"tag",{editor="piglets"},Modifier.testTag("weaning-piglets"))
                SentriRow(stringResource(R.string.wq_total_weight),(draft?.weight?:original.totalWeight)?.let{stringResource(R.string.ph_kg,it.stripTrailingZeros().toPlainString())}?:stringResource(R.string.ph_not_recorded),"chart",{editor="piglets"})
                SentriRow(stringResource(R.string.wq_breeders),stringResource(R.string.wq_identity_summary,draft?.identities?.size?:original.identities.size,draft?.identities?.count{it.breeder}?:original.identities.count{it.breeder}),null,{editor="piglets"})
            }}
            SentriPanel{SentriRow(stringResource(R.string.wq_sow_check),if(shownSow!=null)stringResource(R.string.wq_entered)else if(original.sow.assessment!=null)stringResource(R.string.pp_unknown)else stringResource(R.string.ph_not_recorded),"check",
                if(pig.lifecycle=="ACTIVE"&&(original.sow.assessment==null||sow!=null))({editor="sow"})else null,Modifier.testTag("weaning-sow"))}
            saved?.let{result->Text(stringResource(when(result.status){CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->if(execute)R.string.we_event_synced else R.string.hrecord_synced;CommandStatus.UNCERTAIN->R.string.pp_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled}),color=SentriTheme.colors.muted)
                if(result.input.draft.countReason.isNotBlank())Text(stringResource(R.string.wq_reason_local,result.input.draft.countReason),color=SentriTheme.colors.muted)
                if(result.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))SentriButton(stringResource(R.string.pq_recover),{recovering=true;recoverError=false},primary=false)
            }
            original.sow.checkedAt?.let{Text(stringResource(R.string.pp_recorded_at,matingDisplayTime(it)),color=SentriTheme.colors.muted)}
            if(execute&&!current.executionReady)Text(stringResource(R.string.we_not_ready),color=SentriTheme.colors.muted)
            if(execute&&saved?.status==CommandStatus.SYNCED)Text(stringResource(R.string.we_generated_pending),color=SentriTheme.colors.muted)
            if(!current.eligible)Text(stringResource(R.string.wq_unavailable),color=SentriTheme.colors.muted)
            if(!execute&&!editing&&!pending&&current.eligible)SentriButton(stringResource(R.string.wq_edit),{draft=draft?.copy(sow=null,countConfirmed=false,countReason="");sowChange=null;editing=true},Modifier.testTag("weaning-edit"),primary=false)
        }
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy&&!loading)}
        if(editing&&!pending)SentriButton(stringResource(if(execute)R.string.we_execute else R.string.wq_save),{val value=draft?:return@SentriButton
            if(total!=current?.stock){countConfirmed=false;countReason=value.countReason;confirming=true}else scope.launch{submit(value.copy(countConfirmed=false,countReason=""))}
        },Modifier.fillMaxWidth().testTag("weaning-save"),enabled=editable&&draft!=null)
    }
    if(!execute&&callbacks.executionSave!=null&&callbacks.executionRecord!=null)SentriButton(stringResource(R.string.we_execute),{executionOpen=true},Modifier.fillMaxWidth().testTag("wean-execution-open"),primary=false)
    if(executionOpen)SentriSheet(stringResource(R.string.we_execute),stringResource(R.string.home_back),stringResource(R.string.home_close),{executionOpen=false}){
        WeaningQuickForm(pig,task,callbacks.copy(save=requireNotNull(callbacks.executionSave),record=requireNotNull(callbacks.executionRecord)),execute=true)
    }
    if(executionConfirm)SentriSheet(stringResource(R.string.we_confirm_title),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)executionConfirm=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.we_execute),{finalDraft?.let{value->scope.launch{send(value);if(!error)executionConfirm=false}}},Modifier.weight(1f).testTag("wean-execution-confirm"),enabled=!busy)
    }}){Text(stringResource(R.string.we_consequences));if(error)Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red)}
    if(editor!=null&&current!=null&&original!=null)SentriSheet(stringResource(if(editor=="sow")R.string.wq_sow_check else R.string.wq_piglets),stringResource(R.string.home_back),stringResource(R.string.home_close),{editor=null}){
        if(editor=="piglets")WeaningPigletEditor(current,draft,editable,callbacks.lookupTag){value->draft=value.copy(sow=sowChange?:value.sow);editor=null}
        else{
            var edited by remember{mutableStateOf(shownSow?:PostpartumQuickDraft(postpartumDefaultAssessment(),original.sow.description.orEmpty(),original.sow.obsoleted,if(original.sow.obsoleted)original.sow.obsoletedReason.orEmpty()else ""))}
            SowAssessmentEditor(edited,editable){edited=it}
            SentriButton(stringResource(R.string.feed_adjust_apply),{sow=edited;sowChange=edited;draft=draft?.copy(sow=edited);editor=null},Modifier.fillMaxWidth().testTag("weaning-sow-apply"),enabled=editable)
        }
    }
    if(confirming&&current!=null)SentriSheet(stringResource(R.string.wq_confirm_count),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)confirming=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(if(execute)R.string.we_execute else R.string.wq_save),{draft?.let{value->scope.launch{submit(value.copy(countConfirmed=true,countReason=countReason))}}},Modifier.weight(1f).testTag("weaning-confirm-save"),enabled=countConfirmed&&!busy)
    }}){
        SentriPanel{Column{SentriRow(stringResource(R.string.wq_system_count),current.stock.toString(),null,null);SentriRow(stringResource(R.string.wq_entered_count),total.toString(),null,null)}}
        SentriField(countReason,{countReason=it.take(500)},stringResource(R.string.wq_count_reason),optional=true,enabled=!busy,singleLine=false)
        SentriRow(stringResource(R.string.wq_count_ack),null,null,{countConfirmed=!countConfirmed},Modifier.testTag("weaning-count-ack"),selected=countConfirmed)
    }
    if(recovering)saved?.let{result->SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)recovering=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.pq_cancel_record),{busy=true;scope.launch{try{callbacks.cancel(task.id,pig.id,result.operationId);saved=null;initialized=false;recovering=false;reload++}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){recoverError=true}finally{busy=false}}},Modifier.weight(1f),enabled=!busy)
    }}){Text(stringResource(R.string.pp_cancel));if(recoverError)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}}
}
