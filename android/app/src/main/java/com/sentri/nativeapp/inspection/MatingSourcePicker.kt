package com.sentri.nativeapp.inspection

import androidx.activity.compose.BackHandler
import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.devices.AndroidScannerInput
import com.sentri.nativeapp.devices.ScannerKeyboard
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun MatingSourcePicker(planned:List<MatingSource>,loadBoars:suspend(Int)->PigProfilePage,
    findBoar:suspend(String)->PigProfile?,onBack:()->Unit,onSelect:(MatingSource)->Unit) {
    val context=LocalContext.current
    val scope=rememberCoroutineScope()
    val motion=remember{MutableTransitionState(false).apply{targetState=true}}
    var closing by remember{mutableStateOf(false)}
    var chosen by remember{mutableStateOf<MatingSource?>(null)}
    val leave={closing=true;motion.targetState=false}
    LaunchedEffect(motion.isIdle,motion.currentState,closing){if(closing&&motion.isIdle&&!motion.currentState)chosen?.let(onSelect)?:onBack()}
    var rows by remember{mutableStateOf<List<MatingSource>>(emptyList())}
    var offset by remember{mutableIntStateOf(0)}
    var more by remember{mutableStateOf(false)}
    var loading by remember{mutableStateOf(false)}
    var error by remember{mutableStateOf(false)}
    var scanMiss by remember{mutableStateOf(false)}
    var search by remember{mutableStateOf("")}
    var scanner by remember{mutableStateOf<AndroidScannerInput?>(null)}
    var devices by remember{mutableStateOf<List<ScannerKeyboard>>(emptyList())}
    var chooseDevice by remember{mutableStateOf(false)}
    var noScanner by remember{mutableStateOf(false)}
    val focus=remember{FocusRequester()}
    val options=(planned+rows).distinctBy{it.key}
    fun pick(source:MatingSource){if(!closing){chosen=source;leave()}}
    val resolve by rememberUpdatedState<(String)->Unit>({code->
        val matches=options.filter{it.id.equals(code,true)||it.label.equals(code,true)}
        when(matches.size){
            1->pick(matches.single())
            else->{search=code;scope.launch{
                try{
                    val pig=if(matches.isEmpty())findBoar(code)else null
                    if(pig!=null&&matingBoarEligible(pig))pick(MatingSource(MatingSourceType.BOAR,pig.id,pig.earTag?.takeIf(String::isNotBlank)?:pig.earNotch?:pig.id))
                    else scanMiss=true
                }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){scanMiss=true}
            }}
        }
    })
    DisposableEffect(context){
        val input=AndroidScannerInput(context,onDevices={devices=it},onResult={resolve(it)},onDisconnect={noScanner=true},continuous=true)
        scanner=input
        onDispose{input.close();scanner=null}
    }
    fun start(id:Int){scanner?.start(id);noScanner=false;chooseDevice=false;focus.requestFocus()}
    fun next(){
        if(loading)return
        loading=true;error=false
        scope.launch{
            try{
                val page=loadBoars(offset)
                rows=(rows+page.pigs.filter(::matingBoarEligible).map{MatingSource(MatingSourceType.BOAR,it.id,it.earTag?.takeIf(String::isNotBlank)?:it.earNotch?:it.id)}).distinctBy{it.key}
                offset+=page.pigs.size;more=page.total?.let{offset<it}?:false
            }catch(cancelled:CancellationException){throw cancelled}catch(_:Exception){error=true}
            finally{loading=false}
        }
    }
    LaunchedEffect(Unit){next()}
    Dialog(onDismissRequest=leave,properties=DialogProperties(usePlatformDefaultWidth=false,decorFitsSystemWindows=false,dismissOnClickOutside=false)){
        BackHandler(onBack=leave)
        SentriPageLayer(motion,Modifier.fillMaxSize()){
            Surface(Modifier.fillMaxSize(),color=SentriTheme.colors.background){
                Column(Modifier.fillMaxSize().safeDrawingPadding().imePadding().focusRequester(focus).onPreviewKeyEvent{scanner?.dispatch(it.nativeKeyEvent)==true}.focusable()){
                    Row(Modifier.fillMaxWidth().padding(16.dp),verticalAlignment=androidx.compose.ui.Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)){
                        SentriIconButton("back",stringResource(R.string.home_back),leave)
                        Text(stringResource(R.string.mq_choose),style=androidx.compose.material3.MaterialTheme.typography.titleMedium)
                    }
                    Row(Modifier.padding(horizontal=16.dp),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                        SentriField(search,{search=it;scanMiss=false},stringResource(R.string.mq_search),Modifier.weight(1f))
                        SentriIconButton("scan",stringResource(R.string.inspection_scan_button),{
                            when(devices.size){0->noScanner=true;1->start(devices.single().id);else->chooseDevice=true}
                        })
                    }
                    if(chooseDevice)devices.forEach{device->SentriRow(device.name,null,"scan",{start(device.id)})}
                    if(noScanner)Text(stringResource(R.string.mq_no_scanner),Modifier.padding(horizontal=16.dp),color=SentriTheme.colors.muted)
                    if(scanMiss)Text(stringResource(R.string.mq_scan_miss),Modifier.padding(horizontal=16.dp),color=SentriTheme.colors.amber)
                    val visible=options.filter{search.isBlank()||it.label.contains(search.trim(),true)||it.id.contains(search.trim(),true)||it.donor?.contains(search.trim(),true)==true}
                    LazyColumn(Modifier.weight(1f).padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                        listOf(MatingSourceType.SEMEN to R.string.mq_semen,MatingSourceType.BOAR to R.string.mq_boars).forEach{(type,title)->
                            val group=visible.filter{it.type==type}
                            if(group.isNotEmpty()){
                                item{SentriSectionHeading(stringResource(title))}
                                items(group.size,key={group[it].key}){index->val source=group[index];SentriPanel{SentriRow(source.label,source.donor,"chart",{pick(source)})}}
                            }
                        }
                        if(loading)item{Text(stringResource(R.string.inspection_loading),color=SentriTheme.colors.muted)}
                        if(!loading&&visible.isEmpty())item{Text(stringResource(R.string.mq_empty),color=SentriTheme.colors.muted)}
                        if(more||error)item{SentriButton(stringResource(if(error)R.string.hrecord_retry else R.string.mq_more_boars),::next,Modifier.fillMaxWidth(),primary=false,enabled=!loading)}
                    }
                    SentriButton(stringResource(R.string.home_back),leave,Modifier.fillMaxWidth().padding(16.dp),primary=false)
                }
            }
        }
    }
}
