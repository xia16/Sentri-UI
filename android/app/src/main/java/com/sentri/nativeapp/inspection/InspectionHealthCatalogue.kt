package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.health.*
import kotlinx.coroutines.launch

@Composable internal fun InspectionHealthCatalogue(snapshot:HealthSnapshot?,state:InspectionHealthState,farmId:String,
    ids:List<String>,onBack:()->Unit) {
    val chinese=LocalConfiguration.current.locales[0].language=="zh"
    val scope=rememberCoroutineScope()
    var selected by remember{mutableStateOf<ConditionCatalogueItem?>(null)}
    var adding by remember{mutableStateOf(false)}
    var cn by remember{mutableStateOf("")}
    var en by remember{mutableStateOf("")}
    var kind by remember{mutableStateOf(ConditionKind.SYMPTOM)}
    var category by remember{mutableStateOf<ConditionCategory?>(null)}
    var choosingCategory by remember{mutableStateOf(false)}
    var query by remember{mutableStateOf("")}
    val entry=selected
    val editing=entry!=null||adding
    val editable=entry?.editable(farmId)==true
    HealthSurface(stringResource(if(adding)R.string.hu_add_catalogue else R.string.hu_catalogue),true,
        {if(editing){selected=null;adding=false}else onBack()},footer={ leave ->
            if(editing)HealthCommit(stringResource(R.string.hu_save_changes),(editable||adding&&category!=null)&&(cn!=entry?.nameCn||en!=entry?.nameEn)&&(cn.isNotBlank()||en.isNotBlank())&&state.writable,state.sending,true,leave) {
                scope.launch { if(state.send(HealthRequests.catalogue(entry,kind,cn,en,farmId,false,healthNow(),category),ids)){selected=null;adding=false} }
            } else SentriButton(stringResource(R.string.home_back),leave,Modifier.fillMaxWidth(),primary=false,leadingIcon="back")
        }) {
        HealthOperationStatus(state,ids){scope.launch{state.refresh(ids)}}
        if(editing) {
            SentriField(cn,{cn=it.take(120)},stringResource(R.string.hu_name_cn),enabled=editable||adding)
            SentriField(en,{en=it.take(120)},stringResource(R.string.hu_name_en),enabled=editable||adding)
            if(adding) {
                if(choosingCategory)HealthCategoryChoices(availableConditionCategories(snapshot?.catalogue.orEmpty()),category) { category=it;kind=it.kind;choosingCategory=false }
                else SentriPickerField(stringResource(R.string.hu_category),category?.label(chinese)?:stringResource(R.string.treatment_draft_select),{choosingCategory=true})
            } else if(!editable)HealthHint(stringResource(if(entry?.active==false)R.string.hu_catalogue_inactive else R.string.hu_builtin_readonly))
            if(editable)SentriButton(stringResource(R.string.hu_deactivate),{
                scope.launch { if(state.send(HealthRequests.catalogue(entry,requireNotNull(entry).kind,cn,en,farmId,true,healthNow()),ids))selected=null }
            },primary=false,enabled=state.writable)
        } else {
            SentriField(query,{query=it},stringResource(R.string.hu_search_options),showLabel=false)
            SentriButton(stringResource(R.string.hu_add_catalogue),{selected=null;adding=true;conditionNameParts(query).let{cn=it.first;en=it.second};category=null},primary=false)
            snapshot?.catalogue?.filter { query.isBlank()||it.nameCn.contains(query,true)||it.nameEn.contains(query,true) }?.groupBy{it.kind}?.forEach { (kind,entries)->
                HealthHint(stringResource(if(kind==ConditionKind.DISEASE)R.string.inspection_catalog_diseases else R.string.inspection_catalog_symptoms))
                SentriPanel(Modifier.fillMaxWidth()){Column{entries.forEach{item->
                    SentriRow(item.label(chinese),stringResource(if(!item.active)R.string.hu_catalogue_inactive else if(item.farmId==null||item.source=="BUILTIN")R.string.hu_builtin_readonly else R.string.hu_farm_catalogue),null,{
                        selected=item;cn=item.nameCn;en=item.nameEn
                    })
                }}}
            }
        }
    }
}
@Composable private fun HealthChoiceKind(kind:ConditionKind,onKind:(ConditionKind)->Unit) {
    SentriPanel(Modifier.fillMaxWidth()){Column{ConditionKind.entries.forEach { item->
        SentriRow(stringResource(if(item==ConditionKind.DISEASE)R.string.inspection_catalog_diseases else R.string.inspection_catalog_symptoms),null,null,{onKind(item)},selected=kind==item)
    }}}
}
