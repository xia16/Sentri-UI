package com.sentri.nativeapp.inspection

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.clickable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.pigs.PigProfile
import com.sentri.nativeapp.therapy.*
import kotlinx.coroutines.launch

/** Inspection's four distinct action surfaces; the case drawer stays separate from the capture pages. */
@Composable internal fun InspectionHealthRoute(pigs: List<PigProfile>, draft: InspectionHealthDraft,
    state: InspectionHealthState, directory: MedicineDirectoryState?, onMedicines: () -> Unit,
    farmId: String, onBack: () -> Unit, onSaved: () -> Unit,
    onFindingAction: (InspectionHealthAction, String) -> Unit,
    savedFeedback: (@Composable () -> Unit)? = null) {
    val scope=rememberCoroutineScope()
    val chinese=LocalConfiguration.current.locales[0].language=="zh"
    val ids=pigs.map(PigProfile::id)
    LaunchedEffect(ids) { state.refresh(ids); if(draft.action==InspectionHealthAction.TREAT)onMedicines() }
    val snapshot=state.snapshot?.takeIf { snapshot->ids.all { id->snapshot.pigs.any{it.pigId==id} } }
    val fixed=snapshot?.pigs?.flatMap { it.conditions }?.firstOrNull { it.id==draft.conditionId }
    LaunchedEffect(draft, fixed?.id) {
        if(!draft.seeded && fixed!=null) {
            draft.target=fixed.referenceKey(); draft.care=fixed.care
            if(draft.action==InspectionHealthAction.EDIT) { draft.note=fixed.note.orEmpty(); draft.catalogueKeys=setOf(fixed.referenceKey()); draft.catalogueDraft=draft.catalogueKeys }
            draft.seeded=true
        }
    }
    var picker by remember(draft) { mutableStateOf<String?>(null) }
    var brandOperation by remember(draft) { mutableStateOf<String?>(null) }
    var dosePage by remember(draft) { mutableStateOf(false) }
    val included=pigs.filter{it.id !in draft.excluded}
    val options=snapshot?.let{healthFindingOptions(it,ids.toSet())}.orEmpty()
    LaunchedEffect(draft, options.map { it.referenceKey() }) {
        if (draft.action==InspectionHealthAction.CARE && draft.conditionId == null && draft.target == null && options.size == 1)
            draft.target = options.single().referenceKey()
    }
    val target=options.firstOrNull{it.referenceKey()==draft.target}
    val entries=snapshot?.catalogue.orEmpty().filter { it.referenceKey() in draft.catalogueKeys }
    val changed=snapshot?.let{healthChangedFindings(it,draft)}.orEmpty()
    val action=draft.action
    val page=action in setOf(InspectionHealthAction.RECORD,InspectionHealthAction.TREAT,InspectionHealthAction.TASKS,InspectionHealthAction.CATALOGUE)||
        pigs.size>1&&action in setOf(InspectionHealthAction.CARE,InspectionHealthAction.RESOLVE)
    val title=when(action) {
        InspectionHealthAction.RECORD->R.string.hu_record_health
        InspectionHealthAction.TREAT->R.string.treatment_draft_title
        InspectionHealthAction.CARE->R.string.inspection_action_care
        InspectionHealthAction.RESOLVE->if(draft.conditionId==null)R.string.inspection_action_resolve else R.string.hu_resolve_remove
        InspectionHealthAction.FINDING->R.string.hu_finding
        InspectionHealthAction.EDIT->R.string.hu_edit_finding
        InspectionHealthAction.TASKS->R.string.hu_treatments
        InspectionHealthAction.CATALOGUE->R.string.hu_catalogue
    }
    fun send(request:HealthRequest) { scope.launch { if(state.send(request,ids)) onSaved() } }
    @Composable fun Banners() {
        fun recovered() {
            if(state.acceptedRequest?.request?.operation !in setOf(HealthOperation.ADD_BRAND,HealthOperation.ADD_CATALOGUE))onSaved()
            else if(state.acceptedRequest?.request?.operation==HealthOperation.ADD_BRAND)onMedicines()
        }
        HealthOperationStatus(state,ids,onRecovered=::recovered) { if(state.acceptedAwaitingRefresh) { scope.launch{if(state.refresh(ids))recovered()} } else scope.launch{state.refresh(ids)} }
        state.conditionErrors.forEach { (id,code) ->
            val condition=snapshot?.pigs?.flatMap { it.conditions }?.firstOrNull { it.id==id }
            val pig=pigs.firstOrNull { it.id==condition?.pigId }
            HealthHint(stringResource(R.string.hu_rejected,listOfNotNull(pig?.let(::healthPigLabel),condition?.label(chinese),code).joinToString(" · ")))
        }
    }
    val effectiveIds=when(action){InspectionHealthAction.TREAT->included.map(PigProfile::id);InspectionHealthAction.CARE->snapshot?.let{healthMatchingFindings(it,draft)}.orEmpty().map{it.pigId}.distinct();InspectionHealthAction.RESOLVE->changed.map{it.pigId}.distinct();else->ids}
    val active=snapshot!=null&&effectiveIds.all{id->snapshot.pigs.any{it.pigId==id&&it.lifecycle=="ACTIVE"}}
    val treatmentConditionsMatch=draft.target==null&&draft.conditionId==null || snapshot!=null&&included.any { pig->
        snapshot.pigs.firstOrNull{it.pigId==pig.id}?.conditions?.any{it.status==ConditionStatus.ACTIVE &&
            (draft.conditionId?.let{id->id==it.id}?: (it.referenceKey()==draft.target))}==true
    }
    val dosages=included.map { draft.ownDoses[it.id]?:draft.dose }.map { it.toBigDecimalOrNull() }
    val duplicateEdit=fixed!=null&&entries.singleOrNull()?.let{entry->snapshot?.pigs.orEmpty().flatMap{it.conditions}.any{it.id!=fixed.id&&it.pigId==fixed.pigId&&it.status==ConditionStatus.ACTIVE&&it.referenceKey()==entry.referenceKey()}}==true
    val positive=dosages.isNotEmpty()&&dosages.all{it!=null&&it.signum()>0}
    val method=directory?.treatments?.value?.firstOrNull{it.id==draft.methodId}
    val farmMedicines=directory?.medications?.value.orEmpty().filter{it.farmId==farmId}
    val medicine=farmMedicines.firstOrNull{it.id==draft.medicineId}
    val material=directory?.inventory?.value?.materials?.firstOrNull { it.medicine.id==draft.medicineId }
    val medicineLots=directory?.inventory?.value?.lots.orEmpty().filter { it.materialId==draft.medicineId }
    val lot=medicineLots.firstOrNull { it.id==draft.lotId }
    val lotValid=draft.lotId==null || lot?.usable()==true
    val units=material?.units.orEmpty()
    val medicineDataFresh=directory?.loading!=true&&directory?.medicationsFailed!=true&&directory?.treatmentsFailed!=true&&directory?.medications?.source==com.sentri.nativeapp.pigs.DataSource.NETWORK&&directory.treatments?.source==com.sentri.nativeapp.pigs.DataSource.NETWORK&&directory.inventory?.source==com.sentri.nativeapp.pigs.DataSource.NETWORK
    val canSave=state.writable && snapshot!=null && active && when(action) {
        InspectionHealthAction.RECORD->entries.isNotEmpty()&&draft.care!=null
        InspectionHealthAction.CARE->(draft.care!=null||changed.isNotEmpty())&&healthMatchingFindings(snapshot,draft).isNotEmpty()
        InspectionHealthAction.RESOLVE->changed.isNotEmpty()&&draft.outcome!=null
        InspectionHealthAction.EDIT->fixed?.status==ConditionStatus.ACTIVE&&entries.size==1&&draft.care!=null &&!duplicateEdit&&
            (entries.single().referenceKey()!=fixed.referenceKey()||draft.care!=fixed.care||draft.note!=fixed.note.orEmpty())
        InspectionHealthAction.TREAT->medicine!=null&&method!=null&&medicineDataFresh&&draft.unit in units&&positive&&treatmentConditionsMatch&&lotValid
        else->false
    }
    val count=when(action) { InspectionHealthAction.CARE->if(changed.isNotEmpty())changed.map{it.pigId}.distinct().size
            else snapshot?.let{healthMatchingFindings(it,draft).map{it.pigId}.distinct().size}?:0
        InspectionHealthAction.RESOLVE->changed.size
        InspectionHealthAction.TREAT->included.size;else->pigs.size }
    val commit=when {
        action==InspectionHealthAction.EDIT->stringResource(R.string.hu_save_changes)
        action==InspectionHealthAction.RESOLVE&&draft.conditionId!=null->stringResource(R.string.hu_save_outcome)
        else->stringResource(if(count==1)R.string.hu_save_one else R.string.hu_save_pigs,count)
    }
    val onSave:()->Unit={
        if(canSave&&snapshot!=null) {
            val at=healthNow()
            val request=when(action) {
                InspectionHealthAction.RECORD->HealthRequests.record(ids,entries,requireNotNull(draft.care),draft.note,at)
                InspectionHealthAction.CARE->if(changed.size==1) { val condition=changed.single();HealthRequests.editCare(condition,draft.care?:condition.care,
                    if(draft.noteEdited||draft.note.isNotBlank())draft.note else condition.note.orEmpty(),at) }
                    else HealthRequests.editCareMany(changed,draft.care,if(draft.noteEdited||draft.note.isNotBlank())draft.note else null,at)
                InspectionHealthAction.EDIT->HealthRequests.edit(requireNotNull(fixed),entries.single(),requireNotNull(draft.care),draft.note,at)
                InspectionHealthAction.RESOLVE->HealthRequests.resolve(changed,requireNotNull(draft.outcome),draft.note,at)
                InspectionHealthAction.TREAT->{
                    val conditions=snapshot.pigs.filter{it.pigId in included.map(PigProfile::id)}.mapNotNull { p->
                        p.conditions.firstOrNull{it.status==ConditionStatus.ACTIVE&&
                            (draft.conditionId?.let { id -> it.id==id } ?: (it.referenceKey()==draft.target))}
                            ?.let{p.pigId to it}
                    }.toMap()
                    HealthRequests.treatment(included.map(PigProfile::id),conditions,PrescriptionTherapyInput(requireNotNull(method).id,requireNotNull(medicine).id,null,requireNotNull(dosages.first()),draft.unit,at),at,draft.note,
                        draft.lotId, included.mapIndexedNotNull { index,pig -> dosages[index]?.takeIf { it.compareTo(requireNotNull(dosages.first()))!=0 }?.let { HealthTargetDose(pig.id,it,draft.unit) } })
                }
                else->error("No capture operation")
            }
            send(request)
        }
    }
    @Composable fun Controls() {
        Column(verticalArrangement=Arrangement.spacedBy(20.dp)) {
            if(action==InspectionHealthAction.RECORD||action==InspectionHealthAction.EDIT) {
                SentriPickerField(stringResource(if(action==InspectionHealthAction.EDIT)R.string.hu_finding else R.string.inspection_conditions_picker_title),
                    entries.joinToString(" · "){it.label(chinese)}.ifBlank{fixed?.label(chinese).takeIf{action==InspectionHealthAction.EDIT}?:stringResource(R.string.inspection_conditions_picker_empty)},
                    {picker="conditions"},Modifier.testTag("health-condition-field"))
            } else if(draft.conditionId==null) SentriPickerField(stringResource(R.string.hu_condition),target?.label(chinese)?:stringResource(R.string.treatment_draft_select),{picker="target"},Modifier.testTag("health-target"))
            if(action==InspectionHealthAction.RESOLVE) {
                SentriPickerField(stringResource(R.string.hu_outcome),draft.outcome?.let{stringResource(healthStatusLabel(it))}?:stringResource(R.string.treatment_draft_select),{picker="outcome"},Modifier.testTag("health-outcome"))
            } else SentriPickerField(stringResource(R.string.hu_care),draft.care?.let{stringResource(healthCareLabel(it))}?:stringResource(if(action==InspectionHealthAction.CARE)R.string.hu_keep_care else R.string.treatment_draft_select),{picker="care"},Modifier.testTag("health-care"))
            HealthNote(draft,inline=action==InspectionHealthAction.RECORD)
        }
    }
    val bulk=page&&action in setOf(InspectionHealthAction.CARE,InspectionHealthAction.RESOLVE)
    if (page || picker == null && !draft.noteOpen) HealthSurface(if(action==InspectionHealthAction.FINDING)fixed?.label(chinese)?:stringResource(title)else stringResource(title),page,onBack,
        footer={ leave ->
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                savedFeedback?.invoke()
                when(action) {
                    InspectionHealthAction.FINDING,InspectionHealthAction.TASKS->SentriButton(stringResource(R.string.home_back),leave,Modifier.fillMaxWidth(),primary=false,leadingIcon="back")
                    else->HealthCommit(commit,canSave,state.sending,page,leave) {
                        if(action==InspectionHealthAction.CARE&&changed.isEmpty())leave() else onSave()
                    }
                }
            }
        }, backEnabled=picker==null&&!dosePage&&!draft.noteOpen, dock=if(bulk)({
            Row(Modifier.fillMaxWidth().clickable{draft.detailsOpen=!draft.detailsOpen}.padding(vertical=8.dp),horizontalArrangement=Arrangement.SpaceBetween) {
                Text(stringResource(R.string.hu_details),fontFamily=SentriType.sans,color=SentriTheme.colors.ink)
                Text(if(draft.detailsOpen)"⌃" else "⌄",color=SentriTheme.colors.muted)
            }
            if(draft.detailsOpen)Controls()
        })else null, subjectHeader = if (action == InspectionHealthAction.FINDING && pigs.size == 1) ({
            val animal = pigs.single()
            val tag = animal.earTag?.takeIf(String::isNotBlank) ?: animal.earNotch?.takeIf(String::isNotBlank)
            SentriSheetSubject(tag ?: stringResource(R.string.inspection_no_tag),
                animal.location?.penLocation?.let { com.sentri.nativeapp.farrowing.farrowingPenLabel(it) }, onBack.takeIf { tag != null })
        }) else null, subject=if(!page&&pigs.size==1)healthPigLabel(pigs.single())+" · "+pigs.single().location?.penLocation.orEmpty()else null) {
        Banners()
        if(snapshot!=null&&!active)HealthHint(stringResource(R.string.inspection_verify_inactive))
        if(snapshot!=null) when(action) {
            InspectionHealthAction.FINDING->{
                if(fixed!=null) {
                    HealthConditionDetail(fixed)
                    if(fixed.status==ConditionStatus.ACTIVE)SentriPanel(Modifier.fillMaxWidth()){Column {
                        SentriRow(stringResource(R.string.hu_edit_finding),stringResource(R.string.hu_care_notes),"edit",{onFindingAction(InspectionHealthAction.EDIT,fixed.id)})
                        SentriRow(stringResource(R.string.treatment_draft_title),fixed.label(chinese),"treat",{onFindingAction(InspectionHealthAction.TREAT,fixed.id)})
                        SentriRow(stringResource(R.string.hu_resolve_remove),stringResource(R.string.hu_resolve_description),"check",{onFindingAction(InspectionHealthAction.RESOLVE,fixed.id)})
                    }}
                    val tasks=snapshot.pigs.flatMap{it.tasks}.filter{it.conditionId==fixed.id}
                    if(tasks.isNotEmpty()) SentriPanel(Modifier.fillMaxWidth()) {
                        SentriRow(stringResource(R.string.hu_treatments),null,"treat",{onFindingAction(InspectionHealthAction.TASKS,fixed.id)})
                    }
                } else HealthHint(stringResource(R.string.hu_condition_missing))
            }
            InspectionHealthAction.TASKS->HealthTasks(snapshot.pigs.flatMap{it.tasks}.filter{draft.conditionId==null||it.conditionId==draft.conditionId},state,ids,chinese,pigs.associate { it.id to healthPigLabel(it) })
            InspectionHealthAction.TREAT->{
                SentriPickerField(stringResource(R.string.treatment_draft_medicine),medicine?.let{if(chinese)it.chinese.ifBlank{it.english}else it.english.ifBlank{it.chinese}}?:stringResource(R.string.treatment_draft_select),{picker="medicine"},Modifier.testTag("health-medicine"))
                SentriPickerField(stringResource(R.string.treatment_draft_method),method?.methodLabel(chinese,detail=true)?:stringResource(R.string.treatment_draft_select),{picker="method"},Modifier.testTag("health-method"))
                if(medicine!=null) Column(verticalArrangement=Arrangement.spacedBy(7.dp)) {
                    SentriPickerField(stringResource(R.string.hu_optional_brand),lot?.label(chinese)?:stringResource(R.string.treatment_draft_select),
                        {picker="brand"},Modifier.testTag("health-brand"))
                    if((lot?.withdrawalDays?:0)>0) HealthHint(stringResource(R.string.hu_withdrawal_days,requireNotNull(lot?.withdrawalDays)))
                    if(!lotValid)HealthHint(stringResource(R.string.hu_selected_lot_unavailable))
                }
                Row(horizontalArrangement=Arrangement.spacedBy(12.dp)) {
                    Column(Modifier.weight(2f),verticalArrangement=Arrangement.spacedBy(7.dp)) {
                        Text(stringResource(R.string.treatment_draft_dose),fontFamily=SentriType.sans,fontSize=12.sp,color=SentriTheme.colors.muted)
                        SentriField(draft.dose,{draft.dose=it},stringResource(R.string.treatment_draft_dose),Modifier.testTag("health-dose"),showLabel=false,
                            textStyle=androidx.compose.ui.text.TextStyle(fontFamily=SentriType.sans,fontSize=14.sp,color=SentriTheme.colors.ink),
                            keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal),error=if(draft.dose.isNotBlank()&&draft.dose.toBigDecimalOrNull()?.signum()!=1)stringResource(R.string.inspection_verify_positive)else null)
                    }
                    SentriPickerField(stringResource(R.string.treatment_draft_unit),draft.unit.ifBlank{stringResource(R.string.treatment_draft_select)},{picker="unit"},Modifier.weight(1f).testTag("health-unit"))
                }
                if(pigs.size>1 && (draft.dose.isNotBlank() || draft.ownDoses.any { it.key !in draft.excluded })) {
                    val adjusted=draft.ownDoses.count { (id,value)->id !in draft.excluded&&healthDoseAdjusted(value,draft.dose) }
                    val summary=if(adjusted>0)stringResource(R.string.hu_dose_summary,included.size,adjusted)
                        else stringResource(R.string.hu_dose_each_summary,included.size,listOf(draft.dose,draft.unit).filter(String::isNotBlank).joinToString(" "))
                    SentriPanel(Modifier.fillMaxWidth()){SentriRow(summary,null,null,{dosePage=true},trailing=stringResource(R.string.hu_adjust),modifier=Modifier.testTag("health-adjust-doses"))}
                }
                if(draft.conditionId!=null)HealthHint(stringResource(R.string.treatment_draft_condition_fixed)+" · "+fixed?.label(chinese).orEmpty())
                else SentriPickerField(stringResource(R.string.hu_optional_condition),target?.label(chinese)?:stringResource(R.string.treatment_draft_select),{picker="target"})
                HealthNote(draft,inline=true,limit=200)
                if(!treatmentConditionsMatch)HealthHint(stringResource(R.string.hu_treatment_condition_gap))
                if(directory?.loading==true)HealthHint(stringResource(R.string.treatment_draft_loading))
                if(directory?.medicationsFailed==true||directory?.treatmentsFailed==true)SentriButton(stringResource(R.string.inspection_retry),onMedicines,primary=false)
            }
            else->{
                if(bulk)HealthPigPreviews(pigs,snapshot,draft,chinese)else Controls()
                if(action==InspectionHealthAction.EDIT&&duplicateEdit)HealthHint(stringResource(R.string.hu_duplicate_gap))
                if(action==InspectionHealthAction.RESOLVE)HealthHint(stringResource(R.string.hu_resolve_retains_tasks))
                if(action in setOf(InspectionHealthAction.CARE,InspectionHealthAction.RESOLVE)&&options.isEmpty())HealthHint(stringResource(R.string.hu_nothing_open))
            }
        }
    }
    if(picker=="catalogue") {
        InspectionHealthCatalogue(snapshot,state,farmId,ids,{picker=null})
    }
    if(picker=="conditions"&&snapshot!=null) {
        InspectionHealthPicker(snapshot,draft,action==InspectionHealthAction.EDIT,{picker=null}, { keys->draft.catalogueKeys=keys;picker=null },state,farmId,recentRequests=state.requests)
    }
    if(picker=="medicine") {
        TreatmentMedicinePicker(directory?.copy(medications=directory.medications?.copy(value=farmMedicines)),
            draft.medicineId,recentHealthMedicineIds(state.requests,farmMedicines.map{it.id}.toSet()),
            onMedicines,{picker=null},{selected->
                if(draft.medicineId!=selected.backendId) { draft.lotId=null; draft.unit=directory?.inventory?.value?.materials?.firstOrNull{it.medicine.id==selected.backendId}?.let { if(draft.unit in it.units)draft.unit else it.baseUnit }.orEmpty() }
                draft.medicineId=selected.backendId;picker=null},backendOnly=true)
    }
    if(picker=="brand") {
        TreatmentLotPicker(medicineLots,draft.lotId,recentHealthLotIds(state.requests,draft.medicineId.orEmpty()),{picker=null},{draft.lotId=it;brandOperation=null;picker=null},
            writable=state.writable,
            status={HealthOperationStatus(state,ids){scope.launch{state.refresh(ids);onMedicines()}}},
            onAdd={ name,days->
                val (cn,en)=conditionNameParts(name)
                val request=HealthRequests.brand(requireNotNull(draft.medicineId),cn,en,days,healthNow())
                brandOperation=request.operationId
                if(state.send(request,ids)) {
                    onMedicines(); state.acceptedRequest?.resultId
                } else null
            }, recoveredLotId=state.acceptedRequest?.takeIf { it.request.operationId==brandOperation && it.request.operation==HealthOperation.ADD_BRAND && !state.acceptedAwaitingRefresh &&
                org.json.JSONObject(it.request.inputJson).getString("material_id")==draft.medicineId }?.resultId)
    }
    if(picker=="method") {
        TreatmentMethodPicker(directory?.treatments?.value.orEmpty(),draft.methodId,{picker=null},{draft.methodId=it;picker=null})
    }
    if(picker!=null && picker !in setOf("catalogue", "conditions", "medicine", "method", "brand")) {
        val pick=picker
        val values:List<Pair<String,String>> = when(pick) {
            "care"->(if(action==InspectionHealthAction.CARE)listOf("keep" to stringResource(R.string.hu_keep_care))else emptyList())+
                ConditionCare.entries.map{it.name to stringResource(healthCareLabel(it))}
            "outcome"->ConditionStatus.entries.filter{it!=ConditionStatus.ACTIVE}.map{it.name to stringResource(healthStatusLabel(it))}
            "unit"->units.map{it to it}
            else->(if(action==InspectionHealthAction.TREAT) listOf("none" to stringResource(R.string.treatment_draft_condition_none))else emptyList())+options.map{it.referenceKey() to it.label(chinese)}
        }
        val pickTitle=stringResource(when(pick){"care"->R.string.hu_care;"outcome"->R.string.hu_outcome;"unit"->R.string.treatment_draft_unit;else->if(action==InspectionHealthAction.TREAT)R.string.treatment_draft_condition else R.string.hu_condition})
        val selected=when(pick){"care"->draft.care?.name?:"keep";"outcome"->draft.outcome?.name;"unit"->draft.unit;else->draft.target?:"none"}
        HealthSearchChoice(pickTitle,values,selected,{picker=null}) { value->
            when(pick){"care"->draft.care=ConditionCare.entries.firstOrNull{it.name==value};"outcome"->draft.outcome=ConditionStatus.valueOf(value)
                "unit"->draft.unit=value
                else->{draft.target=value.takeUnless{it=="none"}}}
            picker=null
        }
    }
    if(dosePage) {
        HealthDosePage(pigs,draft,{dosePage=false})
    }
    if (draft.noteOpen) HealthNoteEditor(draft, { draft.noteOpen = false })

}

@Composable internal fun HealthOperationStatus(state:InspectionHealthState,ids:List<String>,onRecovered:()->Unit={},onRefresh:()->Unit) {
    val scope=rememberCoroutineScope()
    if(state.loading)HealthHint(stringResource(R.string.hu_loading))
    if(state.acceptedAwaitingRefresh)HealthHint(stringResource(R.string.hu_saved_refresh_failed))
    else if(state.loadFailed)HealthHint(stringResource(R.string.hu_load_failed))
    if(state.loadFailed)SentriButton(stringResource(R.string.inspection_retry),onRefresh,primary=false,enabled=!state.sending)
    state.errorCode?.let { code->HealthHint(if(code=="BRAND_RESULT_UNCONFIRMED")stringResource(R.string.hu_brand_unknown)else if(code=="RESULT_UNKNOWN")stringResource(R.string.hu_unknown)else stringResource(R.string.hu_rejected,code)) }
    state.retryable(ids).forEach { saved->
        SentriButton(stringResource(R.string.hu_retry_original),{scope.launch{if(state.send(saved.request,ids))onRecovered()}},primary=false,enabled=!state.sending,modifier=Modifier.testTag("health-retry-original"))
    }
    if(state.pending.isNotEmpty()&&state.retryable(ids).isEmpty())HealthHint(stringResource(R.string.hu_other_pending))
}

@Composable private fun HealthTasks(tasks:List<HealthTask>,state:InspectionHealthState,ids:List<String>,chinese:Boolean,pigLabels:Map<String,String>) {
    val scope=rememberCoroutineScope()
    HealthHint(stringResource(R.string.hu_treatments))
    if(tasks.isEmpty())HealthHint(stringResource(R.string.hu_no_treatments))
    tasks.forEach { task->
        SentriPanel(Modifier.fillMaxWidth()){Column(Modifier.padding(14.dp),verticalArrangement=Arrangement.spacedBy(10.dp)) {
            if (ids.size > 1) pigLabels[task.targetId]?.let { HealthHint(it) }
            Text(if(chinese)task.medicineCn.ifBlank{task.medicineEn}else task.medicineEn.ifBlank{task.medicineCn},fontFamily=SentriType.sans)
            val amount = if (task.dosage != null && !task.unit.isNullOrBlank()) "${task.dosage.stripTrailingZeros().toPlainString()} ${task.unit}"
                else stringResource(R.string.hu_historical_dose_unknown)
            HealthHint("$amount · ${task.round}/${task.totalRounds}")
            task.lotName?.takeIf(String::isNotBlank)?.let { HealthHint(it) }
            HealthHint(stringResource(healthTaskStatusLabel(task.status)))
            task.executedBy?.let { HealthHint(stringResource(R.string.hu_executed_by,it)) }
            task.withdrawalDays?.let { HealthHint(stringResource(R.string.hu_withdrawal_days,it)) }
            task.withdrawalUntil?.let { HealthHint(stringResource(R.string.hu_withdrawal_until,healthDisplayTime(it))) }
            HealthHint(if(task.prescriptionId==null)stringResource(R.string.hu_without_prescription)else stringResource(R.string.hu_source_prescription,task.prescriptionId))
            task.executedAt?.let{HealthHint(stringResource(R.string.hu_executed_at,healthDisplayTime(it)))}
            if(task.executable)SentriButton(stringResource(R.string.hu_execute_round,task.round),{scope.launch{state.send(HealthRequests.complete(task,healthNow()),ids)}},enabled=state.writable,modifier=Modifier.testTag("health-execute-${task.taskId}"))
        }}
    }
}

@Composable private fun HealthSearchChoice(title:String,options:List<Pair<String,String>>,selected:String?,onBack:()->Unit,onPick:(String)->Unit) {
    var query by remember{mutableStateOf("")}
    var pending by remember{mutableStateOf<String?>(null)}
    var dismiss by remember{mutableStateOf<(() -> Unit)?>(null)}
    SentriSheet(title,stringResource(R.string.home_back),stringResource(R.string.home_close),
        {pending?.let(onPick)?:onBack()},onClose=onBack,centeredTitle=true,avoidIme=true,
        footerContent={close->
            SideEffect{dismiss=close}
            SentriButton(stringResource(R.string.home_back),close,Modifier.fillMaxWidth(),primary=false,leadingIcon="back")
        }) {
        Column(verticalArrangement=Arrangement.spacedBy(14.dp)) {
            if(options.size>8)SentriField(query,{query=it},stringResource(R.string.hu_search_options),showLabel=false,
                leadingIcon="search",placeholder=stringResource(R.string.hu_search_options))
            val visible=options.filter{query.isBlank()||it.second.contains(query.trim(),true)}
            if(visible.isEmpty())HealthHint(stringResource(R.string.hu_no_options))
            else SentriPanel(Modifier.fillMaxWidth()){Column{visible.forEach{(id,name)->
                SentriRow(name,null,null,{pending=id;dismiss?.invoke()},selected=selected==id)
            }}}
        }
    }
}
