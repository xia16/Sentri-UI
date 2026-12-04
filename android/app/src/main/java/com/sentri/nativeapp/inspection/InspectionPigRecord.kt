package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.production.TaskMetadata

internal fun profileAgeDays(date: String?, today: RecordDay? = null): Long? = date?.let {
    runCatching { ((today ?: RecordDay.today()).value-RecordDay.parse(it.take(10)).value).takeIf{n->n>=0} }.getOrNull()
}
internal fun recordReading(value:java.math.BigDecimal?) = value?.setScale(1,java.math.RoundingMode.HALF_UP)?.stripTrailingZeros()?.toPlainString()
internal fun animalTypeLabel(role: String): Int? = when(role) {
    "PRODUCTION_SOW" -> R.string.ir_sow_type
    "BREEDER_GILT" -> R.string.ir_gilt_type
    "BREEDER_BOAR","PRODUCTION_BOAR" -> R.string.ir_boar_type
    "PIGLET" -> R.string.ir_piglet_type
    "FATTENING" -> R.string.ir_grower_type
    else -> null
}
internal fun pigRecordActivities(pig: PigProfile): List<PenActivity> = buildList {
    pig.health?.history.orEmpty().forEach { row -> add(PenActivity("health:${row.id}","health",row.event,row.remark,penEventTime(row.createdAt),row.operator?.name)) }
    pig.health?.temperature?.let { value -> add(PenActivity("temperature:${pig.id}","measurements","$value °C",null,penEventTime(pig.health.temperatureMeasuredAt),pig.health.temperatureOperator?.name)) }
}

/** The reading sections consume server facts only; unavailable registry fields remain unknown. */
@Composable internal fun InspectionPigRecord(pig: PigProfile, tasks: List<TaskMetadata>, onTaskOpen:(TaskMetadata)->Unit, taskContent:(@Composable (TaskMetadata)->Unit)? = null, onLogOpen:(()->Unit)? = null, readFeed: (suspend (String, Boolean) -> com.sentri.nativeapp.pigs.PigFeedOverride?)? = null, onPregnancySave:(suspend(TaskMetadata,PigProfile,PregnancyQuickDraft)->PregnancyQuickResult)? = null,onPregnancyLoad:(suspend(TaskMetadata,PigProfile)->PregnancyQuickState)? = null,onPregnancyRecover:(suspend(TaskMetadata,PigProfile,String)->Unit)? = null,returnHeat:ReEstrusQuickCallbacks? = null,heatCheck:EstrusQuickCallbacks? = null,matingQuick:MatingQuickCallbacks?=null,farrowingQuick:FarrowingQuickCallbacks?=null,pigletQuick:PigletQuickCallbacks?=null,postpartumQuick:PostpartumQuickCallbacks?=null,weaningQuick:WeaningQuickCallbacks?=null,taskMark:TaskMarkCallbacks?=null,growingQuick:GrowingQuickCallbacks?=null) {
    var selectedTask by remember(pig.id) { mutableStateOf<TaskMetadata?>(null) }
    var more by remember(pig.id) { mutableStateOf<String?>(null) }
    val openRecord = LocalOpenFarrowing.current
    val linked=inspectionTasksForPig(pig,tasks)
    pig.remark?.takeIf(String::isNotBlank)?.let { note -> SentriPanel { SentriRow(stringResource(R.string.ir_note),note,"note",onLogOpen) } }
    if(linked.isNotEmpty()) {
        SentriSectionHeading(stringResource(R.string.ir_tasks))
        SentriPanel { Column { linked.forEach { task -> SentriRow(stringResource(inspectionTaskLabel(task.kind)),
            stringResource(R.string.connected_batch,task.batch.serial),"chart",{
                if (task.kind == com.sentri.nativeapp.production.ProductionTaskKind.FARROWING && openRecord != null) openRecord(task, pig)
                else { selectedTask = task; onTaskOpen(task) }
            }) } } }
    }
    val chinese=androidx.compose.ui.platform.LocalConfiguration.current.locales[0].language=="zh"
    val treatments=pig.health?.prescriptions.orEmpty().flatMap { it.therapies.orEmpty() }.mapNotNull {
        it.treatment?.let{ t->if(chinese)t.nameCn else t.nameEn }?.takeIf(String::isNotBlank)
    }.distinct()
    // Legacy prescriptions have no administration timestamp: do not label them as the latest dose.
    if(treatments.isNotEmpty()) SentriPanel { SentriRow(stringResource(R.string.ir_prescriptions),treatments.joinToString(" · "),"treat",null) }
    RecordFacts(stringResource(R.string.ir_general),listOf(
        R.string.ir_age to profileAgeDays(pig.birthday)?.let{stringResource(R.string.ir_days,it.toInt())},
        R.string.ir_type to animalTypeLabel(pig.role)?.let{stringResource(it)},R.string.ir_breed to pig.breedType,
        R.string.ir_batch to pig.batch?.serial,R.string.ir_weight to recordReading(pig.weight)?.let{"$it kg"},
        R.string.ir_temperature to recordReading(pig.readings?.temperature?:pig.health?.temperature)?.let{"$it °C"},R.string.ir_entry to pig.entryDate?.take(10)))
    val block=when(pig.role) {"PRODUCTION_SOW"->R.string.ir_sow;"BREEDER_GILT"->R.string.ir_gilt;"PRODUCTION_BOAR","BREEDER_BOAR"->R.string.ir_boar;"PIGLET"->R.string.ir_piglet;"FATTENING"->R.string.ir_growth;else->null}
    if(block!=null) RecordFacts(stringResource(block),when(pig.role) {
        "PIGLET" -> listOf(R.string.ir_birth_weight to null,R.string.ir_weaning_date to null,R.string.ir_dam to null,R.string.ir_weaning_weight to null)
        "FATTENING" -> listOf(R.string.ir_entry_weight to null,R.string.ir_entry to pig.entryDate?.take(10))
        "BREEDER_BOAR","PRODUCTION_BOAR" -> listOf(R.string.ir_service to pig.lastMatingAt?.take(10),R.string.ir_breeding_no to pig.breederCode)
        "BREEDER_GILT" -> listOf(R.string.ir_first_heat to pig.firstEstrusAt?.take(10),R.string.ir_next_heat to null,R.string.ir_backfat to recordReading(pig.readings?.backfat)?.let{"$it mm"},R.string.ir_teats to pig.teatCount?.toString())
        else -> listOf(R.string.ir_service to pig.lastMatingAt?.take(10),R.string.ir_expected to null,R.string.ir_backfat to recordReading(pig.readings?.backfat)?.let{"$it mm"},R.string.ir_teats to pig.teatCount?.toString(),R.string.ir_parity to pig.parity?.toString())
    })
    if (readFeed != null) key(pig.id) { PigRecordFeeding(pig, readFeed) }
    SentriSectionHeading(stringResource(R.string.ir_record))
    SentriPanel { Column {
        SentriRow(stringResource(R.string.ir_stats),null,"chart",{more="stats"})
        SentriRow(stringResource(R.string.ir_origin),null,"note",{more="origin"})
        SentriRow(stringResource(R.string.ir_log),null,"clock",onLogOpen)
    } }
    selectedTask?.let { task -> SentriSheet(stringResource(inspectionTaskLabel(task.kind)),stringResource(R.string.home_back),stringResource(R.string.home_close),{selectedTask=null}) {
        if(taskMark!=null)ProductionTaskMark(pig,task,taskMark)
        if(task.kind==com.sentri.nativeapp.production.ProductionTaskKind.PREGNANCY&&task.status in setOf(com.sentri.nativeapp.production.ProductionTaskStatus.RUNNING,com.sentri.nativeapp.production.ProductionTaskStatus.SCHEDULED)&&onPregnancySave!=null) PregnancyQuickTaskContent(pig,task,onPregnancySave,onPregnancyLoad,onPregnancyRecover)
        else if(task.kind==com.sentri.nativeapp.production.ProductionTaskKind.RE_ESTRUS&&task.status in setOf(com.sentri.nativeapp.production.ProductionTaskStatus.RUNNING,com.sentri.nativeapp.production.ProductionTaskStatus.SCHEDULED)&&returnHeat!=null) ReEstrusQuickTaskContent(pig,task,returnHeat.save,returnHeat.load,returnHeat.cancel)
        else if(task.kind==com.sentri.nativeapp.production.ProductionTaskKind.ESTRUS&&task.status in setOf(com.sentri.nativeapp.production.ProductionTaskStatus.RUNNING,com.sentri.nativeapp.production.ProductionTaskStatus.SCHEDULED)&&heatCheck!=null) EstrusQuickTaskContent(pig,task,heatCheck.save,heatCheck.load,heatCheck.cancel)
        else if(task.kind==com.sentri.nativeapp.production.ProductionTaskKind.MATING&&matingQuick!=null) MatingQuickForm(pig,task,matingQuick)
        else if(task.kind==com.sentri.nativeapp.production.ProductionTaskKind.FARROWING&&farrowingQuick!=null) FarrowingQuickForm(pig,task,farrowingQuick)
        else if(task.kind==com.sentri.nativeapp.production.ProductionTaskKind.PIGLET_PROCESSING&&pigletQuick!=null) PigletQuickForm(pig,task,pigletQuick)
        else if(task.kind==com.sentri.nativeapp.production.ProductionTaskKind.POSTPARTUM&&postpartumQuick!=null) PostpartumQuickForm(pig,task,postpartumQuick)
        else if(task.kind==com.sentri.nativeapp.production.ProductionTaskKind.LACTATION&&weaningQuick!=null) WeaningQuickForm(pig,task,weaningQuick)
        else if(task.kind in setOf(com.sentri.nativeapp.production.ProductionTaskKind.NURSERY,com.sentri.nativeapp.production.ProductionTaskKind.FATTENING)&&growingQuick!=null) GrowingQuickForm(pig,task,growingQuick)
        else if(taskContent!=null)taskContent(task) else InspectionProductionTaskSummary(task)
    } }
    more?.let { route ->
        SentriSheet(stringResource(when(route){"stats"->R.string.ir_stats;"origin"->R.string.ir_origin;else->R.string.ir_log}),
            stringResource(R.string.home_back),stringResource(R.string.home_close),{more=null}) {
            when(route) {
                "origin" -> RecordFacts(stringResource(R.string.ir_origin),listOf(R.string.ir_identity to listOfNotNull(pig.earTag,pig.earNotch,pig.extendedEarTag).distinct().joinToString(" · ").ifBlank{null},R.string.ir_birth to pig.birthday?.take(10),R.string.ir_entry to pig.entryDate?.take(10),R.string.ir_source to (pig.readings?.entryProvenance?:pig.origin)))
                else -> {
                    RecordFacts(stringResource(R.string.ir_stats),listOf(R.string.ir_parity to pig.parity?.toString(),R.string.ir_batch to pig.batch?.serial))
                    Text(stringResource(R.string.ir_stats_pending),fontFamily=SentriType.sans,fontSize=12.sp,color=SentriTheme.colors.muted)
                }
            }
        }
    }
}
@Composable private fun RecordFacts(title:String,rows:List<Pair<Int,String?>>) {
    Column(verticalArrangement=Arrangement.spacedBy(8.dp)) {
    Row(verticalAlignment=androidx.compose.ui.Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(6.dp)) {
        SentriIcon(if(title==stringResource(R.string.ir_general))"profile" else "chart",null,Modifier.size(16.dp),SentriTheme.colors.muted)
        SentriSectionHeading(title)
    }
    SentriPanel(Modifier.fillMaxWidth()) { Column(Modifier.padding(14.dp),verticalArrangement=Arrangement.spacedBy(12.dp)) {
        rows.chunked(2).forEach { pair -> Row(horizontalArrangement=Arrangement.spacedBy(12.dp)) { pair.forEach { (label,value)->
            Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(4.dp)) {
                Text(stringResource(label),fontFamily=SentriType.sans,fontSize=12.sp,color=SentriTheme.colors.muted)
                Text(value?.takeIf(String::isNotBlank)?:"—",fontFamily=SentriType.sans,fontSize=14.sp,color=SentriTheme.colors.ink)
            }
        };if(pair.size==1)Spacer(Modifier.weight(1f)) } }
    } }
}
}
