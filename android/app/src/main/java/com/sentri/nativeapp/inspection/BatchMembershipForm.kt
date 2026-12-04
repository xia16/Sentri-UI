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
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import com.sentri.nativeapp.offline.CommandStatus

/** Legacy batch changes preserve real production state and have an independent confirmation. */
@Composable internal fun BatchMembershipForm(pig:PigProfile,callbacks:BatchMembershipCallbacks){
    val scope=rememberCoroutineScope()
    var record by remember(pig.id){mutableStateOf<BatchMembershipResult?>(null)}
    var busy by remember{mutableStateOf(false)};var confirm by remember{mutableStateOf(false)};var cancelling by remember{mutableStateOf(false)}
    var facts by remember(pig.id){mutableStateOf<BatchMembershipContext?>(null)}
    var selected by remember(pig.id){mutableStateOf<ProductionBatch?>(null)}
    var removing by remember(pig.id){mutableStateOf(false)};var picking by remember{mutableStateOf(false)}
    var loading by remember{mutableStateOf(true)};var error by remember{mutableStateOf(false)};var reload by remember{mutableIntStateOf(0)}
    LaunchedEffect(pig.id,reload){loading=true;error=false
        try{facts=callbacks.context(pig.id);record=callbacks.record?.invoke(pig.id)}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(pig.id){while(true){kotlinx.coroutines.delay(3000)
        if(!busy&&record?.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN))try{
            val next=callbacks.record?.invoke(pig.id);if(next?.status!=record?.status){record=next;reload++}
        }catch(c:CancellationException){throw c}catch(_:Exception){/* Preserve the local intent. */}
    }}
    val editable=!loading&&!error&&!busy&&record?.status.let{it==null||it==CommandStatus.SYNCED}
    val current=facts
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        if(loading)Text(stringResource(R.string.inspection_loading))
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false)}
        current?.let{value->
            if(value.cached)Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
            SentriPanel{Column{
                SentriRow(stringResource(R.string.bm_current),value.productionBatch?.let{stringResource(R.string.connected_batch,it.serial)}?:stringResource(if(value.current!=null)R.string.bm_default else R.string.inspection_production_no_batch),"chart",null)
                value.current?.line?.name?.let{SentriRow(stringResource(R.string.bm_line),it,null,null)}
                SentriRow(stringResource(R.string.bm_current_tasks),batchMembershipTasks(value.current),null,null)
            }}
            SentriPanel{Column{
                SentriRow(stringResource(if(value.productionBatch==null)R.string.bm_join else R.string.bm_move),selected?.let{stringResource(R.string.connected_batch,it.serial)}?:stringResource(R.string.hrecord_choose_batch),"chart",if(editable)({picking=true})else null,Modifier.testTag("batch-membership-choose"))
                if(value.productionBatch!=null)SentriRow(stringResource(R.string.bm_remove),if(value.defaultBatch==null)stringResource(R.string.bm_default_missing)else null,"transfer",
                    if(editable&&value.defaultBatch!=null)({selected=null;removing=true})else null,Modifier.testTag("batch-membership-remove"),selected=removing)
            }}
            val target=if(removing)value.defaultBatch else selected
            target?.let{next->SentriPanel{Column{
                SentriRow(stringResource(R.string.bm_target),if(removing)stringResource(R.string.bm_default)else stringResource(R.string.connected_batch,next.serial),"chart",null)
                next.line?.name?.let{SentriRow(stringResource(R.string.bm_line),it,null,null)}
                SentriRow(stringResource(R.string.bm_current_tasks),batchMembershipTasks(next),null,null)
            }}}
            val valid=target?.let{runCatching{validateBatchMembership(PigIdentityBaseline.from(value.pig),BatchMembershipTarget.from(it),if(removing)BatchMembershipAction.LEAVE else BatchMembershipAction.JOIN,value.current?.lineId)}.isSuccess}==true
            if(batchMembershipProductionState(PigIdentityBaseline.from(value.pig))==null)Text(stringResource(R.string.bm_state_missing),color=SentriTheme.colors.muted)
            record?.let{saved->
                Text(stringResource(when(saved.status){CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.bm_synced;CommandStatus.UNCERTAIN->R.string.pp_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled}))
                if(saved.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED)&&callbacks.cancel!=null)SentriButton(stringResource(R.string.pq_cancel_record),{cancelling=true},primary=false)
            }
            if(callbacks.save==null)Text(stringResource(R.string.bm_policy_pending),color=SentriTheme.colors.muted)
            SentriButton(stringResource(R.string.wq_save),{confirm=true},Modifier.fillMaxWidth().testTag("batch-membership-save"),enabled=editable&&valid&&callbacks.save!=null)
        }
    }
    if(picking&&current!=null)InspectionProductionBatchPicker({callbacks.batches(it)},{picking=false},accept={it.id!=current.current?.id&&!it.isDefaultBatch&&it.status in setOf(ProductionBatchStatus.PLANNING,ProductionBatchStatus.STARTED)},statusKind=null){selected=it;removing=false;picking=false}
    if(confirm&&current!=null){
        val target=if(removing)current.defaultBatch else selected
        if(target!=null)SentriSheet(stringResource(R.string.bm_confirm),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)confirm=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.wq_save),{busy=true;scope.launch{try{record=requireNotNull(callbacks.save).invoke(current,target,removing);confirm=false;selected=null;removing=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("batch-membership-confirm"),enabled=!busy)
        }}){
            SentriRow(pig.earTag?:pig.earNotch?:pig.id,null,"tag",null)
            SentriRow(stringResource(R.string.bm_current),current.current?.let{stringResource(R.string.connected_batch,it.serial)}?:stringResource(R.string.inspection_production_no_batch),null,null)
            SentriRow(stringResource(R.string.bm_target),if(removing)stringResource(R.string.bm_default)else stringResource(R.string.connected_batch,target.serial),null,null)
            Text(stringResource(R.string.bm_preserve))
            if(error)Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red)
        }
    }
    if(cancelling)SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)cancelling=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.pq_cancel_record),{busy=true;scope.launch{try{record?.let{requireNotNull(callbacks.cancel).invoke(pig.id,it.operationId)};cancelling=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("batch-membership-cancel"),enabled=!busy)
    }}){Text(stringResource(R.string.pp_cancel));if(error)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}
}
@Composable private fun batchMembershipTasks(batch:ProductionBatch?):String {
    val kinds=batch?.tasks.orEmpty().filter{it.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED)}.map{it.kind}.distinct()
    return if(kinds.isEmpty())stringResource(R.string.bm_no_active_tasks)else kinds.map{stringResource(inspectionTaskLabel(it))}.joinToString(" · ")
}
