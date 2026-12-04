package com.sentri.nativeapp.inspection

import androidx.activity.compose.BackHandler
import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.design.*

/** A record is a page; its condition and Actions remain shared child sheets. */
@Composable internal fun InspectionProfileSurface(condition:Boolean,title:String,subtitle:String,backLabel:String,closeLabel:String,
    onDismiss:()->Unit,onClose:()->Unit,blocked:Boolean=false,footerContent:(@Composable (()->Unit)->Unit)?,
    hosted:Boolean=false,content:@Composable ()->Unit) {
    if(condition) { SentriSheet(title,backLabel,closeLabel,onDismiss,onClose=onClose,content=content);return }
    val motion=remember{MutableTransitionState(hosted).apply{targetState=true}}
    var closing by remember { mutableStateOf(false) }
    val leave={if(hosted)onDismiss() else {closing=true;motion.targetState=false}}
    LaunchedEffect(motion.isIdle,motion.currentState,closing){if(closing&&motion.isIdle&&!motion.currentState)onDismiss()}
    BackHandler(onBack=leave)
    SentriPageLayer(motion,Modifier.fillMaxSize()) {
        val c=SentriTheme.colors
        Column(Modifier.fillMaxSize().testTag("inspection-pig-page").background(c.background).then(if(blocked)Modifier.clearAndSetSemantics{} else Modifier)) {
            Row(Modifier.fillMaxWidth().padding(horizontal=18.dp,vertical=12.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)) {
                SentriIconButton("back",backLabel,leave)
                Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(4.dp)) {
                    Text(title,fontFamily=SentriType.mono,fontSize=20.sp,fontWeight=FontWeight.SemiBold,color=c.ink)
                    Text(subtitle,fontFamily=SentriType.sans,fontSize=12.sp,color=c.muted)
                }
            }
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal=18.dp,vertical=12.dp),verticalArrangement=Arrangement.spacedBy(16.dp)) { content() }
            Column(Modifier.fillMaxWidth().background(c.paper).padding(horizontal=18.dp,vertical=12.dp)) {footerContent?.invoke(leave)}
        }
    }
}

@Composable internal fun InspectionConditionRecordRow(title:String,description:String?,icon:String,onClick:(()->Unit)?,trailing:String) {
    val c=SentriTheme.colors;val disease=icon=="bug"
    Row(Modifier.fillMaxWidth().clickable(enabled=onClick!=null){onClick?.invoke()}.padding(14.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(10.dp)) {
        androidx.compose.material3.Surface(shape=androidx.compose.foundation.shape.RoundedCornerShape(10.dp),color=if(disease)c.redWash else c.well) {
            Box(Modifier.size(36.dp),contentAlignment=Alignment.Center){SentriIcon(icon,null,Modifier.size(18.dp),if(disease)c.red else c.muted)}
        }
        Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(4.dp)) {
            Text(title,fontFamily=SentriType.sans,fontSize=15.sp,fontWeight=FontWeight.Medium,color=if(disease)c.red else c.ink)
            Text(listOfNotNull(trailing,description).joinToString(" · "),fontFamily=SentriType.sans,fontSize=12.sp,color=c.muted)
        }
        SentriIcon("chevron",null,Modifier.size(16.dp),c.muted)
    }
}
