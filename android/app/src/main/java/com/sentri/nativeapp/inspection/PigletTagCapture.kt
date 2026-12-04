package com.sentri.nativeapp.inspection

import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.devices.AndroidScannerInput
import com.sentri.nativeapp.devices.ScannerKeyboard

/** Dedicated capture surface; an external keyboard must be chosen, and disposal always releases its listener. */
@Composable internal fun PigletTagCapture(onCaptured:(String)->Unit) =
    InspectionCodeCapture(stringResource(R.string.pm_code), "piglet-match", onCaptured)

/** Shared by identity editing and litter matching; capture changes a draft, never writes a pig. */
@Composable internal fun InspectionCodeCapture(label:String,testTagPrefix:String,onCaptured:(String)->Unit){
    val owner=LocalLifecycleOwner.current
    var resumed by remember(owner){mutableStateOf(owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED))}
    val context=LocalContext.current;val keyboard=LocalSoftwareKeyboardController.current
    val focus=remember{FocusRequester()};val capture by rememberUpdatedState(onCaptured)
    var input by remember{mutableStateOf<AndroidScannerInput?>(null)}
    var devices by remember{mutableStateOf<List<ScannerKeyboard>>(emptyList())};var chosen by remember{mutableStateOf<Int?>(null)}
    var invalid by remember{mutableStateOf(false)}
    var armed by remember{mutableStateOf<Int?>(null)};var accepting by remember{mutableStateOf(true)};var manual by remember{mutableStateOf("")}
    val accept:(String)->Unit={raw->
        val code=pigletMatchCode(raw)
        if(code==null)invalid=true
        else if(accepting){accepting=false;input?.cancel();keyboard?.hide();capture(code)}
    }
    val receive by rememberUpdatedState(accept)
    DisposableEffect(context){
        val reader=AndroidScannerInput(context,onDevices={devices=it},onResult={value->receive(value)},onDisconnect={armed=null;chosen=null},continuous=true)
        input=reader
        onDispose{reader.close();input=null}
    }
    DisposableEffect(owner){
        val observer=LifecycleEventObserver{_,event->resumed=event.targetState.isAtLeast(Lifecycle.State.RESUMED);if(!resumed){input?.cancel();armed=null}}
        owner.lifecycle.addObserver(observer)
        onDispose{owner.lifecycle.removeObserver(observer);input?.cancel()}
    }
    LaunchedEffect(input,devices,chosen,resumed){
        val reader=input?:return@LaunchedEffect
        if(!resumed){reader.cancel();armed=null;return@LaunchedEffect}
        val target=chosen?.takeIf{id->devices.any{it.id==id}}?:devices.singleOrNull()?.id
        if(target==null){reader.cancel();armed=null}
        else if(armed!=target){try{reader.start(target);armed=target;focus.requestFocus();keyboard?.hide()}catch(_:Exception){armed=null}}
    }
    Column(Modifier.fillMaxWidth().onPreviewKeyEvent{input?.dispatch(it.nativeKeyEvent)?:false}.focusRequester(focus).focusable(),verticalArrangement=Arrangement.spacedBy(12.dp)){
        Text(stringResource(if(armed!=null)R.string.pm_ready else if(devices.isEmpty())R.string.pm_no_scanner else R.string.pm_choose_scanner),color=SentriTheme.colors.muted)
        if(devices.size>1)SentriPanel{Column{devices.forEach{device->SentriRow(device.name,null,"scan",{chosen=device.id},selected=chosen==device.id)}}}
        SentriField(manual,{manual=it;invalid=false},label,Modifier.testTag("$testTagPrefix-code"))
        if(invalid)Text(stringResource(R.string.pm_invalid),color=SentriTheme.colors.red)
        SentriButton(stringResource(R.string.pm_continue),{receive(manual)},Modifier.fillMaxWidth().testTag("$testTagPrefix-capture"),enabled=pigletMatchCode(manual)!=null)
    }
}
