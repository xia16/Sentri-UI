package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.health.*
import kotlinx.coroutines.launch

/** One retained picker: search → add → category → the original level with the new item ticked. */
@Composable internal fun InspectionHealthPicker(snapshot: HealthSnapshot, draft: InspectionHealthDraft, single: Boolean,
    onBack: () -> Unit, onApply: (Set<String>) -> Unit, state: InspectionHealthState, farmId: String,
    recentRequests: List<SavedHealthRequest> = snapshot.requests) {
    val chinese=LocalConfiguration.current.locales[0].language=="zh"
    val scope=rememberCoroutineScope()
    var query by remember { mutableStateOf("") }
    var kind by remember { mutableStateOf<ConditionKind?>(null) }
    var category by remember { mutableStateOf<String?>(null) }
    var applying by remember { mutableStateOf(false) }
    var adding by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var addCategory by remember { mutableStateOf<ConditionCategory?>(null) }
    var choosingCategory by remember { mutableStateOf(false) }
    var addOperation by remember { mutableStateOf<String?>(null) }
    val scroll=rememberScrollState()
    LaunchedEffect(kind,category,query.isNotBlank(),adding,choosingCategory) { scroll.scrollTo(0) }
    val options=snapshot.catalogue.filter { it.active }
    val categories=availableConditionCategories(options)
    LaunchedEffect(categories) { if(addCategory!=null&&addCategory !in categories) addCategory=null }
    fun categoryOf(e:ConditionCatalogueItem)=if(chinese)e.categoryCn.ifBlank{e.categoryEn}else e.categoryEn.ifBlank{e.categoryCn}
    // Wait for the readback, not just a successful mutation response, before selecting a real server identity.
    LaunchedEffect(state.acceptedRequest, state.loading, snapshot.catalogue) {
        val receipt=state.acceptedRequest?.takeIf { it.request.operationId==addOperation && !state.acceptedAwaitingRefresh }
        val item=receipt?.resultId?.let { id->options.firstOrNull { it.id==id && it.farmId==farmId } }
        if(item!=null) {
            draft.catalogueDraft=if(single)setOf(item.referenceKey())else draft.catalogueDraft+item.referenceKey()
            kind=item.kind;category=categoryOf(item);query="";adding=false;choosingCategory=false;addOperation=null
        }
    }
    val rootTitle=stringResource(R.string.inspection_conditions_picker_title)
    val kindTitle=stringResource(if(kind==ConditionKind.DISEASE) R.string.inspection_catalog_diseases else R.string.inspection_catalog_symptoms)
    val title=when { choosingCategory->stringResource(R.string.hu_category);adding->stringResource(R.string.hu_add_catalogue)
        query.isNotBlank()->rootTitle;else->category ?: if(kind!=null)kindTitle else rootTitle }
    val goBack:()->Unit={ when { choosingCategory->choosingCategory=false; adding->{adding=false;addOperation=null}
        query.isNotBlank()->query=""; category!=null->{category=null;kind=null}; else->onBack() } }
    SentriSheet(title,stringResource(R.string.home_back),stringResource(R.string.home_close),
        {if(applying)onApply(draft.catalogueDraft)else onBack()},onClose=onBack,
        avoidIme=true,centeredTitle=true,leadingClose=true,pickerPresentation=true,scrollBody=false,
        footerContent={ dismiss ->
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(12.dp)) {
                SentriButton(stringResource(R.string.home_back),{if(adding||query.isNotBlank()||category!=null)goBack()else dismiss()},
                    if(choosingCategory)Modifier.fillMaxWidth()else Modifier.width(112.dp),primary=false,leadingIcon="back",enabled=!state.sending)
                if(adding&&!choosingCategory)SentriButton(stringResource(R.string.hu_add),{
                    val c=addCategory
                    if(c!=null&&name.isNotBlank()&&state.writable) {
                        val (cn,en)=conditionNameParts(name)
                        val request=HealthRequests.catalogue(null,c.kind,cn,en,farmId,false,healthNow(),c)
                        addOperation=request.operationId
                        scope.launch { state.send(request,draft.pigIds) }
                    }
                },Modifier.weight(1f).testTag("health-add-condition-save"),enabled=name.isNotBlank()&&addCategory!=null&&state.writable)
                else if(!adding&&!single)SentriButton(stringResource(R.string.hu_done,draft.catalogueDraft.size),{applying=true;dismiss()},Modifier.weight(1f).testTag("health-picker-done"),enabled=draft.catalogueDraft.isNotEmpty()||draft.catalogueKeys.isNotEmpty())
            }
        }) {
        Column(Modifier.verticalScroll(scroll),verticalArrangement=Arrangement.spacedBy(18.dp)) {
            if(adding) {
                HealthOperationStatus(state,draft.pigIds){scope.launch{state.refresh(draft.pigIds)}}
                if(choosingCategory)HealthCategoryChoices(categories,addCategory) { addCategory=it;choosingCategory=false }
                else {
                    SentriField(name,{name=it.take(80)},stringResource(R.string.hu_name),Modifier.testTag("health-add-condition-name"),enabled=state.writable)
                    SentriPickerField(stringResource(R.string.hu_category),addCategory?.let {
                        stringResource(if(it.kind==ConditionKind.SYMPTOM)R.string.hu_symptom_category else R.string.hu_disease_category,it.label(chinese))
                    }?:stringResource(R.string.treatment_draft_select),{if(state.writable)choosingCategory=true},Modifier.testTag("health-add-condition-category"))
                }
            } else {
                SentriField(query,{query=it},stringResource(R.string.hu_search_options),Modifier.testTag("health-catalogue-search"),showLabel=false,
                    leadingIcon="search",placeholder=stringResource(R.string.hu_search_options),
                    textStyle=androidx.compose.ui.text.TextStyle(fontFamily=SentriType.sans,fontSize=14.sp,color=SentriTheme.colors.ink))
                val leaves=when {
                    query.isNotBlank()->options.filter { listOf(it.nameCn,it.nameEn,it.categoryCn,it.categoryEn).any { text->text.contains(query.trim(),true) } }
                    category!=null->options.filter { it.kind==kind&&categoryOf(it)==category }
                    else->emptyList()
                }
                @Composable fun Entries(entries:List<ConditionCatalogueItem>) {
                    SentriPanel(Modifier.fillMaxWidth()) { Column { entries.forEach { entry ->
                        val chosen=entry.referenceKey() in draft.catalogueDraft
                        SentriRow(entry.label(chinese),if(query.isNotBlank())categoryOf(entry) else null,null,{
                            if(single) onApply(setOf(entry.referenceKey()))
                            else draft.catalogueDraft=if(chosen)draft.catalogueDraft-entry.referenceKey() else draft.catalogueDraft+entry.referenceKey()
                        },Modifier.testTag("health-catalogue-${entry.id}"),selected=chosen,multiSelect=!single)
                    } } }
                }
                if(query.isNotBlank()||category!=null) {
                    if(leaves.isEmpty()) {
                        if(query.isNotBlank())SentriPanel(Modifier.fillMaxWidth()) { SentriRow(stringResource(R.string.hu_add_named,query.trim()),null,null,{
                            name=query.trim();addCategory=categories.singleOrNull { it.kind==kind&&it.label(chinese)==category }
                            adding=true;addOperation=null
                        },Modifier.testTag("health-add-condition")) }
                        else HealthHint(stringResource(R.string.hu_no_options))
                    } else Entries(leaves.sortedBy { it.label(chinese) })
                } else if(kind!=null) {
                    val groups=options.filter{it.kind==kind}.groupBy(::categoryOf)
                    SentriPanel(Modifier.fillMaxWidth()) { Column { groups.entries.forEachIndexed { index,(name,entries)->
                        if(index>0)HorizontalDivider(color=SentriTheme.colors.line,thickness=.5.dp)
                        SentriRow(name.ifBlank{stringResource(R.string.hu_uncategorised)},null,healthCategoryIcon(entries.first()),{category=name},
                            selectedCount=entries.count { it.referenceKey() in draft.catalogueDraft })
                    } } }
                } else {
                    val recent=recentHealthConditions(recentRequests,snapshot.catalogue)
                    if(recent.isNotEmpty()) Column(verticalArrangement=Arrangement.spacedBy(8.dp)) {
                        HealthPickerHeading(stringResource(R.string.hu_recent),"clock"); Entries(recent)
                    }
                    listOf(ConditionKind.SYMPTOM,ConditionKind.DISEASE).forEach { k ->
                        Column(verticalArrangement=Arrangement.spacedBy(8.dp)) {
                            HealthPickerHeading(stringResource(if(k==ConditionKind.DISEASE)R.string.inspection_catalog_diseases else R.string.inspection_catalog_symptoms),if(k==ConditionKind.DISEASE)"care" else "health")
                            val groups=options.filter{it.kind==k}.groupBy(::categoryOf)
                            SentriPanel(Modifier.fillMaxWidth()) { Column { groups.entries.forEachIndexed { index,(name,entries)->
                        if(index>0)HorizontalDivider(color=SentriTheme.colors.line,thickness=.5.dp)
                                SentriRow(name.ifBlank{stringResource(R.string.hu_uncategorised)},entries.take(3).joinToString(", "){it.label(chinese)},healthCategoryIcon(entries.first()),{kind=k;category=name},
                                    selectedCount=entries.count { it.referenceKey() in draft.catalogueDraft })
                            } } }
                        }
                    }
                }
            }
        }
    }
}

@Composable internal fun HealthCategoryChoices(categories:List<ConditionCategory>,selected:ConditionCategory?,onPick:(ConditionCategory)->Unit) {
    val chinese=LocalConfiguration.current.locales[0].language=="zh"
    listOf(ConditionKind.SYMPTOM,ConditionKind.DISEASE).forEach { kind->
        val entries=categories.filter{it.kind==kind}
        if(entries.isNotEmpty())Column(verticalArrangement=Arrangement.spacedBy(8.dp)) {
            HealthPickerHeading(stringResource(if(kind==ConditionKind.SYMPTOM)R.string.inspection_catalog_symptoms else R.string.inspection_catalog_diseases),if(kind==ConditionKind.SYMPTOM)"health" else "care")
            SentriPanel(Modifier.fillMaxWidth()){Column{entries.forEach { entry->
                SentriRow(entry.label(chinese),null,null,{onPick(entry)},Modifier.testTag("health-category-${entry.kind}-${entry.en.ifBlank{entry.cn}}"),selected=entry==selected)
            }}}
        }
    }
}

@Composable private fun HealthPickerHeading(title:String, icon:String) {
    Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(6.dp)) {
        SentriIcon(icon,null,Modifier.size(16.dp).testTag("health-group-$icon"),SentriTheme.colors.muted)
        HealthHint(title)
    }
}

/** Presentation only: server catalogue IDs and category labels remain authoritative. */
private fun healthCategoryIcon(entry:ConditionCatalogueItem):String {
    val category=(entry.categoryEn+" "+entry.categoryCn).lowercase(java.util.Locale.ROOT)
    return when {
        listOf("breathing","respir","呼吸").any(category::contains)->"lungs"
        listOf("head","头").any(category::contains)->"head"
        listOf("joint","musculo","nerv","关节","神经").any(category::contains)->"bone"
        listOf("skin","皮肤").any(category::contains)->"skin"
        listOf("leg","feet","腿","脚").any(category::contains)->"leg"
        listOf("rear","belly","后部","腹部").any(category::contains)->"tail"
        listOf("gut","digest","肠","消化").any(category::contains)->"gut"
        listOf("repro","生殖","繁殖").any(category::contains)->"repro"
        listOf("udder","乳").any(category::contains)->"drop"
        else->"pig"
    }
}
