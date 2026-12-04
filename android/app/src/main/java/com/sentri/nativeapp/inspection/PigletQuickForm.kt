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
import java.math.BigDecimal

@Composable internal fun PigletQuickForm(pig:PigProfile,task:TaskMetadata,callbacks:PigletQuickCallbacks,
    initialContext: PigletQuickContext? = null){
    val scope=rememberCoroutineScope()
    var facts by remember(task.id,pig.id){mutableStateOf(initialContext)}
    var records by remember(task.id,pig.id){mutableStateOf<List<PigletQuickResult>>(emptyList())}
    var selected by remember{mutableStateOf<Set<PigletHandlingItem>>(emptySet())}
    var expanded by remember{mutableStateOf<Set<Int>>(emptySet())}
    var initial by remember{mutableStateOf(false)}
    var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)};var refresh by remember{mutableIntStateOf(0)}
    var editor by remember{mutableStateOf<PigletQuickKind?>(null)}
    var recover by remember{mutableStateOf<PigletQuickResult?>(null)};var recoverError by remember{mutableStateOf(false)}
    LaunchedEffect(task.id,pig.id,refresh){
        loading=true;error=false
        try{
            val current=initialContext?.takeIf { refresh == 0 } ?: callbacks.context(task.id,pig.id);facts=current;records=callbacks.records(task.id,pig.id)
            if(!initial){val age=pigletAgeDays(current.row?.result?.lastFarrowingAt);expanded=current.row?.result?.todo.orEmpty().groupBy{it.planDays}
                .filter{(day,items)->items.any{it.completedAt==null}&&(age==null||day<=age)}.keys;initial=true}
        }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(task.id,pig.id){while(true){
        kotlinx.coroutines.delay(3000)
        if(!busy&&records.any{it.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN)}){
            try{val latest=callbacks.records(task.id,pig.id);if(latest.map{it.operationId to it.status}!=records.map{it.operationId to it.status}){
                records=latest;if(selected.isEmpty()&&editor==null)refresh++
            }}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep local records. */}
        }
    }}
    val current=facts
    val pending=records.filter{it.status!=CommandStatus.SYNCED}
    val blocked=pending.any{it.status in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN,CommandStatus.FAILED,CommandStatus.CONFLICTED)}
    val editable=!loading&&!busy&&current?.eligible==true&&!blocked
    val waitingItems=pending.flatMap{it.input.draft.items}.toSet()
    suspend fun save(draft:PigletQuickDraft){
        val snapshot=facts?:return
        busy=true;error=false
        try{callbacks.save(snapshot,draft);selected=emptySet();editor=null;refresh++}
        catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}finally{busy=false}
    }
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{SentriRow(pig.earTag?.takeIf(String::isNotBlank)?:pig.earNotch?:stringResource(R.string.inspection_no_tag),stringResource(R.string.connected_batch,task.batch.serial),"tag",null,
            trailing=current?.let{stringResource(R.string.ph_piglets,it.stock)})}
        current?.logicalStock?.let { com.sentri.nativeapp.farrowing.FarrowingLogicalStockPanel(it) }
        if(pig.lifecycle=="DEAD")Text(stringResource(R.string.ph_sow_died),color=SentriTheme.colors.red)
        if(loading)Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        current?.let { value->
            val result=value.row?.result
            if(value.cached)Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
            pigletAgeDays(result?.lastFarrowingAt)?.let{Text(stringResource(R.string.ph_age,it),color=SentriTheme.colors.muted)}
            SentriSectionHeading(stringResource(R.string.ph_whole_litter))
            if(result?.todo.isNullOrEmpty())Text(stringResource(R.string.ph_no_items),color=SentriTheme.colors.muted)
            result?.todo.orEmpty().groupBy{it.planDays}.toSortedMap().forEach{(day,items)->
                SentriPanel{Column{
                    SentriRow(if(day>=0)stringResource(R.string.ph_plan_day,day)else stringResource(R.string.ph_plan_unknown),null,"clock",
                        {expanded=if(day in expanded)expanded-day else expanded+day},trailing=stringResource(R.string.ph_progress,items.count{it.completedAt!=null},items.size))
                    if(day in expanded)items.forEach{item->
                        val info=item.type==PigletHandlingItem.INFO_SUBMISSION
                        val waiting=item.type in waitingItems
                        val detail=when{item.completedAt!=null->stringResource(R.string.ph_recorded_at,matingDisplayTime(item.completedAt));waiting->stringResource(R.string.hrecord_queued);else->null}
                        SentriRow(stringResource(if(info)R.string.ph_info else pigletItemLabel(item.type)),detail,if(item.completedAt!=null)"check"else null,
                            if(info)({editor=PigletQuickKind.INFO})else if(editable&&item.completedAt==null&&!waiting)({selected=if(item.type in selected)selected-item.type else selected+item.type})else null,
                            Modifier.testTag("piglet-item-${item.type.name}"),selected=item.type in selected)
                    }
                }}
            }
            SentriButton(stringResource(R.string.ph_submit),{scope.launch{save(PigletQuickDraft(PigletQuickKind.ITEMS,selected))}},Modifier.fillMaxWidth().testTag("piglet-items-save"),enabled=editable&&selected.isNotEmpty()&&selected.none(waitingItems::contains))
            SentriPanel{Column{
                SentriRow(stringResource(R.string.ph_info),stringResource(R.string.ph_identified,result?.identities?.size?:0,value.stock),"tag",{editor=PigletQuickKind.INFO},Modifier.testTag("piglet-info-open"))
                SentriRow(stringResource(R.string.ph_weight),result?.totalWeight?.takeIf{it.signum()>0}?.let{stringResource(R.string.ph_kg,it.stripTrailingZeros().toPlainString())}
                    ?:stringResource(R.string.ph_not_recorded),"chart",{editor=PigletQuickKind.WEIGHT},Modifier.testTag("piglet-weight-open"))
            }}
            if(!value.eligible)Text(stringResource(R.string.ph_unavailable),color=SentriTheme.colors.muted)
        }
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{refresh++},primary=false,enabled=!busy&&!loading)}
        if(records.isNotEmpty()){
            SentriSectionHeading(stringResource(R.string.fq_local_records))
            SentriPanel{Column{records.forEach{saved->SentriRow(stringResource(pigletKindLabel(saved.input.draft.kind)),stringResource(when(saved.status){
                CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.hrecord_synced
                CommandStatus.UNCERTAIN->R.string.fq_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled
            }),"clock",if(saved.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))({recover=saved;recoverError=false})else null)}}}
        }
    }
    val shown=current
    if(shown!=null&&editor!=null)SentriSheet(stringResource(pigletKindLabel(requireNotNull(editor))),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)editor=null}){
        if(editor==PigletQuickKind.WEIGHT)PigletWeightEditor(shown,editable,busy){draft->scope.launch{save(draft)}}
        else PigletInfoEditor(shown,editable&&pending.none{it.input.draft.kind==PigletQuickKind.INFO},busy){draft->scope.launch{save(draft)}}
    }
    recover?.let{saved->SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)recover=null},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.pq_cancel_record),{busy=true;scope.launch{
                try{callbacks.cancel(task.id,pig.id,saved.operationId);recover=null;refresh++}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){recoverError=true}finally{busy=false}
            }},Modifier.weight(1f),enabled=!busy)
        }
    }){Text(stringResource(R.string.ph_cancel_warning));if(recoverError)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}}
}
internal fun pigletKindLabel(kind:PigletQuickKind)=when(kind){PigletQuickKind.ITEMS->R.string.ph_whole_litter;PigletQuickKind.INFO->R.string.ph_info;PigletQuickKind.WEIGHT->R.string.ph_weight}
internal fun pigletItemLabel(type:PigletHandlingItem)=when(type){
    PigletHandlingItem.CASTRATION->R.string.biz_piglet_item_castration;PigletHandlingItem.HEALTH_CARE->R.string.biz_piglet_item_health_care
    PigletHandlingItem.INFO_SUBMISSION->R.string.ph_info;PigletHandlingItem.IRON_SUPPLEMENT->R.string.biz_piglet_item_iron_supplement
    PigletHandlingItem.LIGAMENT_CUTTING->R.string.biz_piglet_item_ligament_cutting;PigletHandlingItem.NASAL_DROPS->R.string.biz_piglet_item_nasal_drops
    PigletHandlingItem.TAIL_DOCKING->R.string.biz_piglet_item_tail_docking;PigletHandlingItem.TEETH_CLIPPING->R.string.biz_piglet_item_teeth_clipping
}
