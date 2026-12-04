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
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.util.Calendar
import java.util.Locale

@Composable internal fun FarrowingEntryForm(pig:PigProfile,callbacks:FarrowingEntryCallbacks,quick:FarrowingQuickCallbacks) {
    val scope=rememberCoroutineScope();val context=LocalContext.current
    var facts by remember(pig.id){mutableStateOf<FarrowingEntryContext?>(null)}
    var pending by remember(pig.id){mutableStateOf<FarrowingEntryResult?>(null)}
    var batch by remember(pig.id){mutableStateOf<ProductionBatch?>(null)}
    var boar by remember(pig.id){mutableStateOf<MatingSource?>(null)}
    var matingAt by remember(pig.id){mutableStateOf<String?>(null)}
    var day by remember(pig.id){mutableStateOf("")};var dateOnly by remember{mutableStateOf(false)}
    var dateConfirmed by remember{mutableStateOf(false)}
    var counts by remember(pig.id){mutableStateOf(farrowingCounts(emptyList()))}
    var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)};var reload by remember{mutableIntStateOf(0)}
    var pickBatch by remember{mutableStateOf(false)};var pickBoar by remember{mutableStateOf(false)}
    var selectedTask by remember{mutableStateOf<String?>(null)}
    var cancel by remember{mutableStateOf(false)};var cancelError by remember{mutableStateOf(false)}
    var dateDialog by remember{mutableStateOf<DatePickerDialog?>(null)}
    DisposableEffect(Unit){onDispose{dateDialog?.dismiss()}}
    LaunchedEffect(pig.id,reload){
        loading=true;error=false
        try {
            val saved=callbacks.load(pig.id,pending?.joinOperationId);pending=saved
            val current=callbacks.context(pig.id);facts=current
            if(saved!=null){
                matingAt=saved.input.matingAt;day=saved.input.matingDay;dateOnly=saved.input.dateOnly;dateConfirmed=true;counts=saved.counts
                val selection=try { callbacks.selection(saved.input) }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){null}
                selection?.let { selection ->
                    batch=selection.batch
                    selection.boar?.let { value -> boar=MatingSource(MatingSourceType.BOAR,value.id,value.earTag?.takeIf(String::isNotBlank)?:value.earNotch.orEmpty()) }
                }
            }
            else if(matingAt==null){matingAt=reliablePregnancyMatingAt(current.pig);day=matingAt?.let(::pregnancyMatingDay).orEmpty()}
        }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(pig.id){while(true){
        kotlinx.coroutines.delay(3000)
        val saved=pending
        if(!busy && saved!=null && (saved.joinStatus!=CommandStatus.SYNCED || saved.recordStatus!=CommandStatus.SYNCED)){
            try {
                val latest=callbacks.load(pig.id,saved.joinOperationId)
                if(latest!=null && (latest.joinStatus!=saved.joinStatus || latest.recordStatus!=saved.recordStatus)){pending=latest;reload++}
            }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){/* Keep the saved sequence. */}
        }
    }}
    val current=facts
    if(current?.productionBatch!=null && (pending==null || pending?.joinStatus==CommandStatus.SYNCED)){
        val refs=current.tasks
        val id=selectedTask?:refs.singleOrNull()?.id
        if(id!=null){FarrowingEntryTask(current.pig,id,quick);return}
        Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
            if(refs.isEmpty())Text(stringResource(R.string.fe_no_task),color=SentriTheme.colors.muted)
            else SentriPanel{Column{refs.forEach{task->SentriRow(stringResource(R.string.home_task_farrowing),task.plan?.startedAt?.let(::matingDisplayTime),"chart",{selectedTask=task.id})}}}
        }
        return
    }
    val editable=!loading && !busy && pending==null && current?.joinAllowed==true
    val total=farrowingTotal(counts)
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{SentriRow(pig.earTag?.takeIf(String::isNotBlank)?:pig.earNotch?:stringResource(R.string.inspection_no_tag),
            current?.productionBatch?.serial?:stringResource(R.string.fe_no_batch),"tag",null)}
        if(loading)Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        if(pending!=null){
            val saved=requireNotNull(pending)
            Text(stringResource(R.string.fe_join_state,entryStateLabel(saved.joinStatus)),color=SentriTheme.colors.muted)
            Text(stringResource(R.string.fe_record_state,entryStateLabel(saved.recordStatus)),color=SentriTheme.colors.muted)
            if(saved.joinStatus in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))
                SentriButton(stringResource(R.string.pq_recover),{cancel=true;cancelError=false},primary=false,enabled=!busy)
        }
        SentriPanel{SentriRow(stringResource(R.string.hrecord_choose_batch),batch?.serial?:if(pending!=null)stringResource(R.string.fe_batch_saved)else null,null,if(editable)({pickBatch=true})else null,Modifier.testTag("farrowing-entry-batch"))}
        SentriPanel{SentriRow(stringResource(R.string.pregrecord_mating_date),day.ifBlank{stringResource(R.string.pregrecord_choose_date)},"clock",if(editable)({
            val calendar=Calendar.getInstance()
            if(day.isNotBlank())runCatching{val parts=day.split('-').map(String::toInt);calendar.set(parts[0],parts[1]-1,parts[2])}
            dateDialog=DatePickerDialog(context,{_,year,month,date->
                val value=String.format(Locale.ROOT,"%04d-%02d-%02d",year,month+1,date)
                val resolved=pregnancyMatingAtForDay(value,current?.pig?.let { reliablePregnancyMatingAt(it) })
                day=value;matingAt=resolved.first;dateOnly=resolved.second;dateConfirmed=false
            },calendar.get(Calendar.YEAR),calendar.get(Calendar.MONTH),calendar.get(Calendar.DAY_OF_MONTH)).apply{datePicker.maxDate=System.currentTimeMillis();show()}
        })else null,Modifier.testTag("farrowing-entry-date"))}
        if(day.isNotBlank())SentriRow(stringResource(R.string.pregrecord_confirm_date),null,"check",if(editable)({dateConfirmed=!dateConfirmed})else null,selected=dateConfirmed)
        SentriPanel{SentriRow(stringResource(R.string.fe_boar),boar?.label?.takeIf(String::isNotBlank)?:stringResource(if(pending!=null)R.string.fe_boar_saved else R.string.fe_choose_boar),"tag",if(editable)({pickBoar=true})else null,Modifier.testTag("farrowing-entry-boar"))}
        SentriSectionHeading(stringResource(R.string.fq_counts),meta=stringResource(R.string.fq_total,total))
        SentriPanel{Column(Modifier.padding(12.dp)){
            listOf(FarrowingPigletType.HEALTHY,FarrowingPigletType.WEAK,FarrowingPigletType.MALFORMED,FarrowingPigletType.STILLBORN,FarrowingPigletType.MUMMY).forEach{type->
                val value=counts.single{it.type==type}.count
                SentriStepper(stringResource(farrowingTypeLabel(type)),value,0,Int.MAX_VALUE-(total-value),{n->counts=counts.map{if(it.type==type)it.copy(count=n)else it}},enabled=editable)
            }
        }}
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy&&!loading)}
        SentriButton(stringResource(R.string.fe_save),{
            val snapshot=facts;val selected=batch;val sire=boar;val at=matingAt
            if(snapshot!=null&&selected!=null&&sire!=null&&at!=null&&!busy){busy=true;error=false;scope.launch{
                try{pending=callbacks.save(snapshot,FarrowingEntryDraft(selected.id,at,day,dateOnly,sire.id,counts));reload++}
                catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}finally{busy=false}
            }}
        },Modifier.fillMaxWidth().testTag("farrowing-entry-save"),enabled=editable&&batch?.let(::farrowingEntryCandidate)==true&&boar!=null&&dateConfirmed&&matingAt!=null&&total>0)
    }
    if(pickBatch)InspectionProductionBatchPicker(callbacks.batches,{pickBatch=false},accept=::farrowingEntryCandidate,statusKind=ProductionTaskKind.FARROWING){batch=it;pickBatch=false}
    if(pickBoar)MatingSourcePicker(emptyList(),callbacks.boars,callbacks.findBoar,{pickBoar=false}){boar=it;pickBoar=false}
    if(cancel)SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)cancel=false},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.pq_cancel_record),{val saved=pending;if(saved!=null&&!busy){busy=true;scope.launch{
                try{callbacks.cancel(pig.id,saved.joinOperationId);pending=null;cancel=false;reload++}
                catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){cancelError=true}finally{busy=false}
            }}},Modifier.weight(1f),enabled=!busy)
        }
    }){Text(stringResource(R.string.fe_cancel_warning));if(cancelError)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}
}
@Composable private fun FarrowingEntryTask(pig:PigProfile,id:String,quick:FarrowingQuickCallbacks){
    var facts by remember(id,pig.id){mutableStateOf<FarrowingQuickContext?>(null)}
    var error by remember{mutableStateOf(false)};var refresh by remember{mutableIntStateOf(0)}
    LaunchedEffect(id,pig.id,refresh){try{facts=quick.context(id,pig.id);error=false}catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}}
    val current=facts
    if(current!=null)FarrowingQuickForm(current.pig,current.metadata,quick)
    else if(error){Text(stringResource(R.string.fq_error));SentriButton(stringResource(R.string.hrecord_retry),{refresh++},primary=false)}
    else Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
}
@Composable private fun entryStateLabel(status:CommandStatus)=stringResource(when(status){
    CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.hrecord_synced
    CommandStatus.UNCERTAIN->R.string.fq_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled
})
