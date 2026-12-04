package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.network.TimestampInstant
import java.text.DateFormat
import java.util.Date
import java.math.BigDecimal

internal fun inspectionTaskLabel(kind: ProductionTaskKind): Int = when (kind) {
    ProductionTaskKind.ESTRUS -> R.string.home_task_heat
    ProductionTaskKind.MATING -> R.string.home_breeding
    ProductionTaskKind.RE_ESTRUS -> R.string.wb_return_heat
    ProductionTaskKind.PREGNANCY -> R.string.home_task_pregnancy
    ProductionTaskKind.FARROWING -> R.string.home_task_farrowing
    ProductionTaskKind.PIGLET_PROCESSING -> R.string.home_task_piglet
    ProductionTaskKind.POSTPARTUM -> R.string.connected_postpartum
    ProductionTaskKind.LACTATION -> R.string.wq_title
    ProductionTaskKind.NURSERY -> R.string.connected_nursery
    ProductionTaskKind.FATTENING -> R.string.connected_fattening
}
internal val LocalOpenFarrowing = androidx.compose.runtime.staticCompositionLocalOf<((TaskMetadata, PigProfile) -> Unit)?> { null }

internal fun inspectionTasksForPig(pig: PigProfile, tasks: List<TaskMetadata>): List<TaskMetadata> {
    if (pig.lifecycle !in setOf("ACTIVE","DEAD")) return emptyList()
    return tasks.filter { (pig.lifecycle=="ACTIVE" || it.kind in setOf(ProductionTaskKind.PIGLET_PROCESSING,ProductionTaskKind.LACTATION)) && it.farmId == pig.farmId && it.status in setOf(ProductionTaskStatus.RUNNING, ProductionTaskStatus.SCHEDULED) &&
        it.pigs.any { ref -> ref.id == pig.id && !ref.disabled } }
        .distinctBy { it.kind to it.id }.sortedWith(compareBy({ it.status != ProductionTaskStatus.RUNNING }, { it.plan?.startedAt == null },
            { it.plan?.startedAt?.let(TimestampInstant::seconds) ?: BigDecimal.ZERO }, { it.id }))
}
internal fun canRecordAbortion(pig: PigProfile): Boolean = abortionEligible(pig)

@Composable internal fun InspectionProductionTaskSummary(task: TaskMetadata) {
    Text(stringResource(inspectionTaskLabel(task.kind)), fontFamily = SentriType.sans, fontSize = 18.sp)
    Text(stringResource(if (task.status == ProductionTaskStatus.RUNNING) R.string.connected_running else R.string.connected_scheduled),
        fontFamily = SentriType.sans, fontSize = 13.sp, color = SentriTheme.colors.muted)
    Text(stringResource(R.string.connected_batch, task.batch.serial), fontFamily = SentriType.sans, fontSize = 13.sp)
    task.plan?.startedAt?.let { at ->
        Text(runCatching { DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT)
            .format(Date(TimestampInstant.seconds(at).movePointRight(3).toLong())) }.getOrDefault(at), fontSize = 13.sp)
    }
    Text(stringResource(R.string.inspection_production_execution_pending), fontFamily = SentriType.sans,
        fontSize = 12.sp, color = SentriTheme.colors.muted)
}

@Composable internal fun InspectionProductionActions(pig: PigProfile, tasks: List<TaskMetadata>,
    onTaskOpen: (TaskMetadata) -> Unit = {}, taskContent: (@Composable (TaskMetadata) -> Unit)? = null, onPregnancySave:(suspend(TaskMetadata,PigProfile,PregnancyQuickDraft)->PregnancyQuickResult)? = null,onPregnancyLoad:(suspend(TaskMetadata,PigProfile)->PregnancyQuickState)? = null,onPregnancyRecover:(suspend(TaskMetadata,PigProfile,String)->Unit)? = null,returnHeat:ReEstrusQuickCallbacks? = null,heatCheck:EstrusQuickCallbacks? = null,heatRecord:HeatRecordCallbacks? = null,matingQuick:MatingQuickCallbacks?=null,pregnantRecord:PregnantRecordCallbacks?=null,abortionRecord:AbortionRecordCallbacks?=null,farrowingQuick:FarrowingQuickCallbacks?=null,farrowingEntry:FarrowingEntryCallbacks?=null,pigletQuick:PigletQuickCallbacks?=null,postpartumQuick:PostpartumQuickCallbacks?=null,weaningQuick:WeaningQuickCallbacks?=null,taskMark:TaskMarkCallbacks?=null,growingQuick:GrowingQuickCallbacks?=null,batchMembership:BatchMembershipCallbacks?=null,pigIdentity:PigIdentityCallbacks?=null,breederRole:BreederRoleCallbacks?=null) {
    var route by remember(pig.id) { mutableStateOf<String?>(null) }
    var taskId by remember(pig.id) { mutableStateOf<String?>(null) }
    var openedGrowingTask by remember(pig.id){mutableStateOf<TaskMetadata?>(null)}
    var recordTaskId by remember(pig.id){mutableStateOf<String?>(null)}
    var localAbortion by remember(pig.id){mutableStateOf<AbortionRecordResult?>(null)}
    LaunchedEffect(pig.id,pig.productionStatus,pig.currentBatchId,abortionRecord){
        try{localAbortion=abortionRecord?.load?.invoke(pig.id,null)}catch(cancelled:kotlinx.coroutines.CancellationException){throw cancelled}catch(_:Exception){/* Keep the history entry if already known. */}
    }
    val pregnancyTasks=inspectionTasksForPig(pig,tasks).filter{it.kind==ProductionTaskKind.PREGNANCY&&it.batch.id==pig.currentBatchId}
    val selectedTask = tasks.firstOrNull { it.id == taskId }?:openedGrowingTask?.takeIf{it.id==taskId&&route=="task"}
    val currentBatch = pig.batch?.takeIf { it.farmId == pig.farmId && it.id == pig.currentBatchId }
    if (route != null) SentriSheet(stringResource(when (route) {
        "farrowing-entry" -> R.string.fe_title
        "pregnant-record" -> R.string.pregrecord_title
        "heat" -> R.string.hrecord_title
        "abortion" -> R.string.inspection_production_abortion
        "breeder" -> R.string.br_title
        "identity" -> R.string.pi_title
        "batch" -> R.string.inspection_production_batch
        else -> R.string.home_view_task
    }), stringResource(R.string.home_back), stringResource(R.string.home_close), { route = null }) {
        when (route) {
            "farrowing-entry" -> if(farrowingEntry!=null&&farrowingQuick!=null)FarrowingEntryForm(pig,farrowingEntry,farrowingQuick)
            "heat" -> if(heatRecord!=null)HeatRecordForm(pig,heatRecord)
            "pregnant-record" -> {
                val linked=pregnancyTasks.firstOrNull{it.id==recordTaskId}
                when {
                    linked!=null&&onPregnancySave!=null -> PregnancyQuickTaskContent(pig,linked,onPregnancySave,onPregnancyLoad,onPregnancyRecover)
                    linked!=null&&taskContent!=null -> taskContent(linked)
                    linked!=null -> InspectionProductionTaskSummary(linked)
                    recordTaskId!=null -> Text(stringResource(R.string.inspection_production_task_changed))
                    pregnancyTasks.isNotEmpty() -> SentriPanel{Column{pregnancyTasks.forEach{task->
                        SentriRow(stringResource(inspectionTaskLabel(task.kind)),listOfNotNull(stringResource(R.string.connected_batch,task.batch.serial),task.plan?.startedAt?.let(::matingDisplayTime)).joinToString(" · "),"chart",{recordTaskId=task.id;onTaskOpen(task)})
                    }}}
                    pregnantRecord!=null -> PregnantRecordForm(pig,pregnantRecord)
                }
            }
            "task" -> if (selectedTask != null) {
                if(taskMark!=null)ProductionTaskMark(pig,selectedTask,taskMark)
                if(selectedTask.kind==ProductionTaskKind.PREGNANCY&&selectedTask.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED)&&onPregnancySave!=null) PregnancyQuickTaskContent(pig,selectedTask,onPregnancySave,onPregnancyLoad,onPregnancyRecover)
                else if(selectedTask.kind==ProductionTaskKind.RE_ESTRUS&&selectedTask.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED)&&returnHeat!=null) ReEstrusQuickTaskContent(pig,selectedTask,returnHeat.save,returnHeat.load,returnHeat.cancel)
                else if(selectedTask.kind==ProductionTaskKind.ESTRUS&&selectedTask.status in setOf(ProductionTaskStatus.RUNNING,ProductionTaskStatus.SCHEDULED)&&heatCheck!=null) EstrusQuickTaskContent(pig,selectedTask,heatCheck.save,heatCheck.load,heatCheck.cancel)
                else if(selectedTask.kind==ProductionTaskKind.MATING&&matingQuick!=null) MatingQuickForm(pig,selectedTask,matingQuick)
                else if(selectedTask.kind==ProductionTaskKind.FARROWING&&farrowingQuick!=null) FarrowingQuickForm(pig,selectedTask,farrowingQuick)
                else if(selectedTask.kind==ProductionTaskKind.PIGLET_PROCESSING&&pigletQuick!=null) PigletQuickForm(pig,selectedTask,pigletQuick)
                else if(selectedTask.kind==ProductionTaskKind.POSTPARTUM&&postpartumQuick!=null) PostpartumQuickForm(pig,selectedTask,postpartumQuick)
                else if(selectedTask.kind==ProductionTaskKind.LACTATION&&weaningQuick!=null) WeaningQuickForm(pig,selectedTask,weaningQuick)
                else if(selectedTask.kind in setOf(ProductionTaskKind.NURSERY,ProductionTaskKind.FATTENING)&&growingQuick!=null) GrowingQuickForm(pig,selectedTask,growingQuick)
                else if (taskContent != null) taskContent(selectedTask) else InspectionProductionTaskSummary(selectedTask)
            } else Text(stringResource(R.string.inspection_production_task_changed))
            "abortion" -> if(abortionRecord!=null) AbortionRecordForm(pig,abortionRecord)
                else Text(stringResource(R.string.inspection_production_write_pending),color=SentriTheme.colors.muted)
            "breeder" -> if(breederRole!=null)BreederRoleForm(pig,breederRole,pigIdentity)
            "identity" -> if(pigIdentity!=null)PigIdentityForm(pig,pigIdentity)
            "batch" -> if(batchMembership!=null)BatchMembershipForm(pig,batchMembership)else Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(currentBatch?.let { stringResource(R.string.connected_batch, it.serial) }
                    ?: stringResource(if (pig.currentBatchId == null) R.string.inspection_production_no_batch else R.string.inspection_production_batch_unknown),
                    fontFamily = SentriType.sans, fontSize = 14.sp)
                Text(stringResource(R.string.inspection_production_batch_pending), fontFamily = SentriType.sans,
                    fontSize = 12.sp, color = SentriTheme.colors.muted)
                SentriButton(stringResource(R.string.inspection_production_move_batch), {}, enabled = false, primary = false)
                if (pig.currentBatchId != null) SentriButton(stringResource(R.string.inspection_production_remove_batch), {}, enabled = false, primary = false)
            }
        }
    }
    Column(Modifier.testTag("actions-production"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            SentriIcon("chart", null, Modifier.size(16.dp), SentriTheme.colors.muted)
            Text(stringResource(R.string.inspection_production_title), fontFamily = SentriType.sans, fontSize = 14.sp)
        }
        val farrowing=farrowingEntry!=null&&farrowingQuick!=null&&canEnterFarrowing(pig)&&tasks.none{it.kind==ProductionTaskKind.FARROWING}
        val openFarrowing={route="farrowing-entry"}
        val abortion = canRecordAbortion(pig)||localAbortion!=null
        val heat = heatRecord!=null && canRecordHeat(pig)
        val openHeat = {route="heat"}
        val pregnancyResult=pregnantRecord!=null&&canRecordPregnant(pig)
        val openPregnancyResult:()->Unit={recordTaskId=pregnancyTasks.singleOrNull()?.id;route="pregnant-record";pregnancyTasks.singleOrNull()?.let(onTaskOpen)}
        val openFarrowingRecord = LocalOpenFarrowing.current
        val openTask: (TaskMetadata) -> Unit = open@{ task ->
            if (task.kind == ProductionTaskKind.FARROWING && openFarrowingRecord != null) {
                openFarrowingRecord(task, pig)
                return@open
            }
            taskId = task.id; if(task.kind in setOf(ProductionTaskKind.NURSERY,ProductionTaskKind.FATTENING))openedGrowingTask=task; route = "task"; onTaskOpen(task) }
        val openAbortion = { route = "abortion" }
        val openBatch = { route = "batch" }
        val identity=pigIdentity!=null&&pig.lifecycle=="ACTIVE"
        val openIdentity={route="identity"}
        val breeder=breederRole!=null&&pig.lifecycle=="ACTIVE"&&breederAction(pig.role)!=null
        val openBreeder={route="breeder"}
        ProductionActionRows(pig, tasks, abortion, true, openTask, openAbortion, openBatch,
            heat, openHeat, pregnancyResult, openPregnancyResult, farrowing, openFarrowing,
            identity, openIdentity, breeder, openBreeder)
    }
}

@Composable private fun ProductionActionRows(pig: PigProfile, tasks: List<TaskMetadata>,
    showAbortion: Boolean, showBatch: Boolean, onTask: (TaskMetadata) -> Unit, onAbortion: () -> Unit, onBatch: () -> Unit, showHeat:Boolean=false,onHeat:()->Unit={},showPregnancyResult:Boolean=false,onPregnancyResult:()->Unit={},showFarrowing:Boolean=false,onFarrowing:()->Unit={},showIdentity:Boolean=false,onIdentity:()->Unit={},showBreeder:Boolean=false,onBreeder:()->Unit={}) {
    val currentBatch = pig.batch?.takeIf { it.farmId == pig.farmId && it.id == pig.currentBatchId }
    SentriPanel(Modifier.fillMaxWidth()) {
            Column {
                if(showFarrowing) {
                    SentriRow(stringResource(R.string.fe_title),null,"chart",onFarrowing,Modifier.testTag("production-record-farrowing"))
                    HorizontalDivider(color=SentriTheme.colors.rule)
                }
                if(showPregnancyResult) {
                    SentriRow(stringResource(R.string.pregrecord_title),null,"chart",onPregnancyResult,Modifier.testTag("production-record-pregnancy"))
                    HorizontalDivider(color=SentriTheme.colors.rule)
                }
                if(showHeat) {
                    SentriRow(stringResource(R.string.hrecord_title),null,"chart",onHeat,Modifier.testTag("production-record-heat"))
                    HorizontalDivider(color=SentriTheme.colors.rule)
                }
                tasks.forEach { task ->
                    val status = stringResource(if (task.status == ProductionTaskStatus.RUNNING) R.string.connected_running else R.string.connected_scheduled)
                    SentriRow(stringResource(inspectionTaskLabel(task.kind)), "$status · ${stringResource(R.string.connected_batch, task.batch.serial)}",
                        "chart", { onTask(task) }, Modifier.testTag("production-task-${task.id}"))
                    HorizontalDivider(color = SentriTheme.colors.rule)
                }
                if (showAbortion) {
                    SentriRow(stringResource(if(canRecordAbortion(pig))R.string.inspection_production_abortion else R.string.arecord_history), stringResource(if(canRecordAbortion(pig))R.string.inspection_production_abortion_detail else R.string.arecord_cause_local),
                        "chart", onAbortion, Modifier.testTag("production-abortion"))
                    HorizontalDivider(color = SentriTheme.colors.rule)
                }
                if (showBatch) SentriRow(stringResource(R.string.inspection_production_batch),
                    currentBatch?.let { stringResource(R.string.inspection_production_batch_detail, it.serial) }
                        ?: stringResource(if (pig.currentBatchId == null) R.string.inspection_production_batch_add else R.string.inspection_production_batch_unknown),
                    "transfer", onBatch, Modifier.testTag("production-batch"))
                if(showIdentity){
                    if(showBatch)HorizontalDivider(color=SentriTheme.colors.rule)
                    SentriRow(stringResource(R.string.pi_title),null,"tag",onIdentity,Modifier.testTag("production-identity"))
                }
                if(showBreeder){
                    if(showBatch||showIdentity)HorizontalDivider(color=SentriTheme.colors.rule)
                    SentriRow(stringResource(if(breederAction(pig.role)==com.sentri.nativeapp.pigs.BreederRoleAction.MARK_AS_BREEDER)R.string.br_mark else R.string.br_cancel),null,"chart",onBreeder,Modifier.testTag("production-breeder"))
                }
            }
        }
}
