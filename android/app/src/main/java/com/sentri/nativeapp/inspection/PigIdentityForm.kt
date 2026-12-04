package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.offline.CommandStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun PigIdentityForm(pig:PigProfile,callbacks:PigIdentityCallbacks){
    val scope=rememberCoroutineScope()
    var facts by remember(pig.id){mutableStateOf<PigIdentityContext?>(null)};var record by remember(pig.id){mutableStateOf<PigIdentityResult?>(null)}
    var fields by remember(pig.id){mutableStateOf(List(4){""})};var initialized by remember(pig.id){mutableStateOf(false)}
    var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)};var error by remember{mutableStateOf(false)}
    var reload by remember{mutableIntStateOf(0)};var confirm by remember{mutableStateOf(false)};var cancel by remember{mutableStateOf(false)}
    var scanField by remember(pig.id){mutableStateOf<Int?>(null)}
    LaunchedEffect(pig.id,reload){loading=true;error=false
        try{val value=callbacks.context(pig.id);facts=value;record=callbacks.record(pig.id)
            if(!initialized){fields=(record?.takeIf{it.status!=CommandStatus.SYNCED}?.input?.next?:PigIdentityNumbers.from(value.pig)).values().map{it.orEmpty()};initialized=true}
        }catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(pig.id){while(true){kotlinx.coroutines.delay(3000)
        if(!busy&&record?.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN))try{
            val latest=callbacks.record(pig.id);if(latest?.status!=record?.status){record=latest;reload++}
        }catch(c:CancellationException){throw c}catch(_:Exception){/* Keep the local numbers. */}
    }}
    val display=facts?.pig?:pig
    val before=facts?.pig?.let(PigIdentityNumbers::from)
    val next=runCatching{val v=fields.map{it.trim().takeIf(String::isNotEmpty)};PigIdentityNumbers(v[0],v[1],v[2],v[3])}.getOrNull()
    val clearing=before?.values()?.zip(fields)?.any{(old,value)->old!=null&&value.isBlank()}==true
    val pending=record?.status.let{it!=null&&it!=CommandStatus.SYNCED}
    val editable=!loading&&!error&&!busy&&facts?.eligible==true&&!pending
    val labels=listOf(R.string.pi_tag,R.string.pi_notch,R.string.pi_extended,R.string.pi_breeder)
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{SentriRow(display.earTag?:display.earNotch?:display.id,display.location?.penLocation,"tag",null)}
        if(loading)Text(stringResource(R.string.inspection_loading))
        if(facts?.cached==true)Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
        SentriPanel{Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            labels.forEachIndexed{i,label->Row(horizontalArrangement=Arrangement.spacedBy(8.dp),verticalAlignment=Alignment.Bottom){
                SentriField(fields[i],{v->fields=fields.mapIndexed{j,old->if(i==j)v else old}},stringResource(label),Modifier.weight(1f).testTag("identity-field-$i"),enabled=editable,optional=before?.values()?.get(i)==null)
                SentriIconButton("scan",stringResource(R.string.pi_scan_field,stringResource(label)),{scanField=i},Modifier.testTag("identity-scan-$i"),enabled=editable)
            }}
        }}
        if(clearing)Text(stringResource(R.string.pi_no_clear),color=SentriTheme.colors.red)
        if(facts!=null&&facts?.eligible!=true)Text(stringResource(R.string.pi_inactive),color=SentriTheme.colors.muted)
        record?.let{saved->
            Text(stringResource(when(saved.status){CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.hrecord_synced;CommandStatus.UNCERTAIN->R.string.pp_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled}),color=SentriTheme.colors.muted)
            if(saved.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))SentriButton(stringResource(R.string.pq_cancel_record),{cancel=true},primary=false)
        }
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy)}
        SentriButton(stringResource(R.string.wq_save),{confirm=true},Modifier.fillMaxWidth().testTag("identity-save"),enabled=editable&&next!=null&&before!=next&&!clearing)
    }
    scanField?.let{index->
        SentriSheet(stringResource(R.string.pi_scan_field,stringResource(labels[index])),stringResource(R.string.home_back),stringResource(R.string.home_close),{scanField=null}){
            InspectionCodeCapture(stringResource(labels[index]),"identity-capture"){value->
                if(editable)fields=fields.mapIndexed{i,old->if(i==index)value else old}
                scanField=null
            }
        }
    }
    if(confirm&&facts!=null&&next!=null)SentriSheet(stringResource(R.string.pi_confirm_title),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)confirm=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.wq_save),{busy=true;scope.launch{try{record=callbacks.save(requireNotNull(facts),next);confirm=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("identity-confirm"),enabled=!busy)
    }}){
        Text(stringResource(R.string.pi_preserve))
        before?.values()?.zip(next.values())?.forEachIndexed{i,(old,new)->if(old!=new)SentriRow(stringResource(labels[i]),"${old?:stringResource(R.string.ph_not_recorded)} → ${new.orEmpty()}",null,null)}
        if(error)Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red)
    }
    if(cancel)SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)cancel=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.pq_cancel_record),{busy=true;scope.launch{try{record?.let{callbacks.cancel(pig.id,it.operationId)};cancel=false;initialized=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("identity-cancel-confirm"),enabled=!busy)
    }}){Text(stringResource(R.string.pp_cancel));if(error)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}
}
