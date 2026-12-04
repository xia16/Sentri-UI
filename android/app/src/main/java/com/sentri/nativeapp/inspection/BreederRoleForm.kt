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
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.PigletSex
import com.sentri.nativeapp.offline.CommandStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun breederRoleLabel(role:String):String=stringResource(when(role){
    "PIGLET"->R.string.biz_role_piglet;"FATTENING"->R.string.biz_role_fattening;"BREEDER_GILT"->R.string.biz_role_breeder_gilt
    "BREEDER_BOAR"->R.string.biz_role_breeder_boar;"PRODUCTION_SOW"->R.string.biz_role_production_sow;"PRODUCTION_BOAR"->R.string.biz_role_production_boar
    else->R.string.ph_not_recorded
})
@Composable internal fun BreederRoleForm(pig:PigProfile,callbacks:BreederRoleCallbacks,identity:PigIdentityCallbacks?){
    val scope=rememberCoroutineScope()
    var facts by remember(pig.id){mutableStateOf<BreederRoleContext?>(null)};var record by remember(pig.id){mutableStateOf<BreederRoleResult?>(null)}
    var selectedSex by remember(pig.id){mutableStateOf<PigletSex?>(null)}
    var loading by remember{mutableStateOf(true)};var busy by remember{mutableStateOf(false)};var error by remember{mutableStateOf(false)}
    var reload by remember{mutableIntStateOf(0)};var confirm by remember{mutableStateOf(false)};var cancel by remember{mutableStateOf(false)};var identityOpen by remember{mutableStateOf(false)}
    LaunchedEffect(pig.id,reload){loading=true;error=false
        try{facts=callbacks.context(pig.id);record=callbacks.record(pig.id)
            record?.takeIf{it.status!=CommandStatus.SYNCED}?.input?.newSex?.let{selectedSex=it}
        }catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{loading=false}
    }
    LaunchedEffect(pig.id){while(true){kotlinx.coroutines.delay(3000)
        if(!busy&&record?.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN))try{val latest=callbacks.record(pig.id)
            if(latest?.status!=record?.status){record=latest;reload++}
        }catch(c:CancellationException){throw c}catch(_:Exception){/* Keep the persisted role intention. */}
    }}
    val current=facts;val display=current?.effectivePig?:pig
    val pending=record?.status.let{it!=null&&it!=CommandStatus.SYNCED}
    val action=if(pending)record?.input?.action else breederAction(display.role)
    val marking=action==BreederRoleAction.MARK_AS_BREEDER
    val hasIdentity=!display.earTag.isNullOrBlank()||!display.earNotch.isNullOrBlank()
    val sex=display.sex?:selectedSex?.name
    val expected=when(action){BreederRoleAction.CANCEL_TO_FATTENING->"FATTENING";BreederRoleAction.MARK_AS_BREEDER->when(sex){"FEMALE"->"BREEDER_GILT";"MALE"->"BREEDER_BOAR";else->null};else->null}
    val editable=!loading&&!error&&!busy&&current?.eligible==true&&!pending
    val ready=editable&&action!=null&&(!marking||hasIdentity&&sex in setOf("FEMALE","MALE"))
    val actionLabel=stringResource(when(action){BreederRoleAction.MARK_AS_BREEDER->R.string.br_mark;BreederRoleAction.CANCEL_TO_FATTENING->R.string.br_cancel;else->R.string.br_title})
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
        SentriPanel{Column{
            SentriRow(display.earTag?:display.earNotch?:display.id,display.location?.penLocation,"tag",null)
            SentriRow(stringResource(R.string.br_current_role),breederRoleLabel(display.role),null,null)
            expected?.let{SentriRow(stringResource(R.string.br_target_role),breederRoleLabel(it),null,null)}
        }}
        if(loading)Text(stringResource(R.string.inspection_loading))
        if(current?.cached==true)Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
        if(marking&&!hasIdentity){
            Text(stringResource(R.string.br_identity_required),color=SentriTheme.colors.muted)
            if(identity!=null)SentriButton(stringResource(R.string.pi_title),{identityOpen=true},Modifier.testTag("breeder-open-identity"),primary=false,enabled=editable)
        }
        if(current?.identityPending!=null)Text(stringResource(R.string.br_identity_pending),color=SentriTheme.colors.muted)
        if(marking&&display.sex==null)SentriPanel{Column{
            SentriRow(stringResource(R.string.br_sex),null,null,null)
            PigletSex.entries.forEach{value->SentriRow(stringResource(if(value==PigletSex.FEMALE)R.string.ph_female else R.string.ph_male),null,null,if(editable)({selectedSex=value})else null,Modifier.testTag("breeder-sex-${value.name}"),selected=selectedSex==value)}
        }}
        current?.let{Text(stringResource(R.string.br_task_count,it.flags.size),color=SentriTheme.colors.muted)}
        if(current!=null&&!current.eligible)Text(stringResource(R.string.br_unavailable),color=SentriTheme.colors.muted)
        record?.let{saved->Text(stringResource(when(saved.status){CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;CommandStatus.SYNCED->R.string.hrecord_synced;CommandStatus.UNCERTAIN->R.string.pp_uncertain;CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled}),color=SentriTheme.colors.muted)
            if(saved.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))SentriButton(stringResource(R.string.pq_cancel_record),{cancel=true},primary=false)
        }
        if(error){Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red);SentriButton(stringResource(R.string.hrecord_retry),{reload++},primary=false,enabled=!busy)}
        SentriButton(actionLabel,{confirm=true},Modifier.fillMaxWidth().testTag("breeder-save"),enabled=ready)
    }
    if(identityOpen&&identity!=null)SentriSheet(stringResource(R.string.pi_title),stringResource(R.string.home_back),stringResource(R.string.home_close),{identityOpen=false;reload++}){PigIdentityForm(pig,identity)}
    if(confirm&&current!=null&&expected!=null)SentriSheet(actionLabel,stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)confirm=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.tm_confirm),{busy=true;scope.launch{try{record=callbacks.save(current,selectedSex.takeIf{marking&&display.sex==null});confirm=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("breeder-confirm"),enabled=!busy)
    }}){
        Text(stringResource(if(marking)R.string.br_confirm_mark else R.string.br_confirm_cancel,breederRoleLabel(display.role),breederRoleLabel(expected)))
        if(marking&&display.sex==null)Text(stringResource(R.string.br_confirm_sex,stringResource(if(selectedSex==PigletSex.FEMALE)R.string.ph_female else R.string.ph_male)))
        Text(stringResource(R.string.br_confirm_tasks,current.flags.size))
        if(error)Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red)
    }
    if(cancel)SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)cancel=false},footerContent={close->Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
        SentriButton(stringResource(R.string.pq_cancel_record),{busy=true;scope.launch{try{record?.let{callbacks.cancel(pig.id,it.operationId)};cancel=false;reload++}catch(c:CancellationException){throw c}catch(_:Exception){error=true}finally{busy=false}}},Modifier.weight(1f).testTag("breeder-cancel-confirm"),enabled=!busy)
    }}){Text(stringResource(R.string.pp_cancel));if(error)Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)}
}
