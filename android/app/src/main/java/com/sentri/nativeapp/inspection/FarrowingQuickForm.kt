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

@Composable internal fun FarrowingQuickForm(pig: PigProfile, task: TaskMetadata, callbacks: FarrowingQuickCallbacks) {
    val scope=rememberCoroutineScope()
    var facts by remember(task.id,pig.id) { mutableStateOf<FarrowingQuickContext?>(null) }
    var records by remember(task.id,pig.id) { mutableStateOf<List<FarrowingQuickResult>>(emptyList()) }
    var counts by remember { mutableStateOf(farrowingCounts(emptyList())) }
    var floor by remember { mutableStateOf(farrowingCounts(emptyList())) }
    var busy by remember { mutableStateOf(false) };var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf(false) };var finishing by remember { mutableStateOf(false) }
    var cancelling by remember { mutableStateOf<FarrowingQuickResult?>(null) };var cancelError by remember { mutableStateOf(false) }
    var refresh by remember { mutableIntStateOf(0) }
    LaunchedEffect(task.id,pig.id,refresh) {
        loading=true;error=false
        try {
            val current=callbacks.context(task.id,pig.id)
            val local=callbacks.records(task.id,pig.id)
            facts=current;records=local
            val server=current.row?.result?.counts?.let(::farrowingCounts)?:farrowingCounts(emptyList())
            val pending=local.lastOrNull { it.status != CommandStatus.SYNCED }
            floor=pending?.input?.counts?:server;counts=floor
        } catch(cancelled: CancellationException) { throw cancelled } catch(_: Exception) { error=true }
        finally { loading=false }
    }
    LaunchedEffect(task.id,pig.id) { while(true) {
        kotlinx.coroutines.delay(3000)
        if(!busy && records.any { it.status in setOf(CommandStatus.QUEUED,CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN) }) {
            try {
                val latest=callbacks.records(task.id,pig.id)
                if(latest.map{it.operationId to it.status} != records.map{it.operationId to it.status}) {
                    records=latest
                    if(counts == floor && latest.any { it.status == CommandStatus.SYNCED }) refresh++
                    // Keep an unsaved edit in place; refreshing explicitly will rebase it.
                }
            } catch(cancelled: CancellationException) { throw cancelled } catch(_: Exception) { /* Keep local state. */ }
        }
    } }
    val current=facts
    val stopped=records.any { it.status in setOf(CommandStatus.IN_FLIGHT,CommandStatus.UNCERTAIN,CommandStatus.FAILED,CommandStatus.CONFLICTED) } ||
        records.any { it.input.completed }
    val editable=!loading && !busy && current?.eligible == true && !stopped
    val changed=counts != floor
    val total=farrowingTotal(counts)
    suspend fun save(completed: Boolean) {
        val shown=facts?:return
        busy=true;error=false
        try { callbacks.save(shown,FarrowingQuickDraft(counts,completed));finishing=false;refresh++ }
        catch(cancelled: CancellationException) { throw cancelled } catch(_: Exception) { error=true }
        finally { busy=false }
    }
    Column(verticalArrangement=Arrangement.spacedBy(12.dp)) {
        SentriPanel { SentriRow(pig.earTag?.takeIf(String::isNotBlank)?:pig.earNotch?:stringResource(R.string.inspection_no_tag),stringResource(R.string.connected_batch,task.batch.serial),"tag",null) }
        if(loading) Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)
        if(current?.cached == true) Text(stringResource(R.string.fq_cached),color=SentriTheme.colors.muted)
        val finished=current?.row?.result?.status == FarrowingStatus.COMPLETED || records.any { it.input.completed && it.status == CommandStatus.SYNCED }
        SentriSectionHeading(stringResource(if(finished) R.string.fq_finished else R.string.fq_counts),meta=stringResource(R.string.fq_total,total))
        SentriPanel { Column(Modifier.padding(12.dp)) {
            listOf(FarrowingPigletType.HEALTHY,FarrowingPigletType.WEAK,FarrowingPigletType.MALFORMED,FarrowingPigletType.STILLBORN,FarrowingPigletType.MUMMY).forEach { type ->
                val value=counts.single { it.type == type }.count
                SentriStepper(stringResource(farrowingTypeLabel(type)),value,floor.single { it.type == type }.count,
                    Int.MAX_VALUE-(total-value),{ changedValue -> counts=counts.map { if(it.type == type) it.copy(count=changedValue) else it } },
                    Modifier.testTag("farrowing-count-${type.name}"),enabled=editable,lowerBoundReason=stringResource(R.string.fq_recorded_floor))
            }
            counts.single { it.type == FarrowingPigletType.OTHER }.count.takeIf { it > 0 }?.let { Text(stringResource(R.string.fq_other,it),color=SentriTheme.colors.muted) }
        } }
        if(!editable && !loading && !finished && records.isEmpty()) Text(stringResource(R.string.fq_unavailable),color=SentriTheme.colors.amber)
        if(error) {
            Text(stringResource(R.string.fq_error),color=SentriTheme.colors.red)
            SentriButton(stringResource(R.string.hrecord_retry),{refresh++},primary=false,enabled=!busy && !loading)
        }
        SentriButton(stringResource(R.string.fq_save),{scope.launch{save(false)}},Modifier.fillMaxWidth().testTag("farrowing-save"),enabled=editable && changed && total>0)
        SentriButton(stringResource(R.string.fq_finish),{finishing=true},Modifier.fillMaxWidth().testTag("farrowing-finish"),primary=false,enabled=editable && !changed && total>0)
        if(records.isNotEmpty()) {
            SentriSectionHeading(stringResource(R.string.fq_local_records))
            SentriPanel { Column { records.forEach { saved ->
                SentriRow(if(saved.input.completed)stringResource(R.string.fq_finish)else stringResource(R.string.fq_total,farrowingTotal(saved.input.counts)),
                    stringResource(when(saved.status) { CommandStatus.QUEUED->R.string.hrecord_queued;CommandStatus.IN_FLIGHT->R.string.hrecord_syncing;
                        CommandStatus.SYNCED->R.string.hrecord_synced;CommandStatus.UNCERTAIN->R.string.fq_uncertain;
                        CommandStatus.FAILED,CommandStatus.CONFLICTED->R.string.hrecord_review;CommandStatus.CANCELLED->R.string.hrecord_cancelled }),
                    "clock",if(saved.status in setOf(CommandStatus.QUEUED,CommandStatus.FAILED,CommandStatus.CONFLICTED))({cancelling=saved;cancelError=false})else null)
            } } }
        }
        current?.row?.result?.records?.takeIf { it.isNotEmpty() }?.let { history ->
            SentriSectionHeading(stringResource(R.string.fq_history))
            SentriPanel { Column { history.asReversed().forEach { row ->
                SentriRow(stringResource(R.string.fq_history_counts,row.aliveCount,row.deadCount),row.submittedAt?.let(::matingDisplayTime),"clock",null)
            } } }
        }
    }
    if(finishing) SentriSheet(stringResource(R.string.fq_finish),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)finishing=false},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.fq_confirm_finish),{scope.launch{save(true)}},Modifier.weight(1f).testTag("farrowing-confirm-finish"),enabled=!busy && editable)
        }
    }) { Text(stringResource(R.string.fq_finish_warning,total)) }
    cancelling?.let { selected -> SentriSheet(stringResource(R.string.pq_recover),stringResource(R.string.home_back),stringResource(R.string.home_close),{if(!busy)cancelling=null},footerContent={close->
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,enabled=!busy)
            SentriButton(stringResource(R.string.pq_cancel_record),{busy=true;scope.launch {
                try { callbacks.cancel(task.id,pig.id,selected.operationId);cancelling=null;refresh++ }
                catch(cancelled: CancellationException) { throw cancelled } catch(_: Exception) { cancelError=true }
                finally { busy=false }
            }},Modifier.weight(1f),enabled=!busy)
        }
    }) {
        Text(stringResource(R.string.fq_cancel_warning))
        if(cancelError) Text(stringResource(R.string.hrecord_cancel_error),color=SentriTheme.colors.red)
    } }
}
internal fun farrowingTypeLabel(type: FarrowingPigletType)=when(type) {
    FarrowingPigletType.HEALTHY->R.string.fq_healthy;FarrowingPigletType.WEAK->R.string.fq_weak;FarrowingPigletType.MALFORMED->R.string.fq_malformed
    FarrowingPigletType.STILLBORN->R.string.fq_stillborn;FarrowingPigletType.MUMMY->R.string.fq_mummy;FarrowingPigletType.OTHER->R.string.fq_counts
}
