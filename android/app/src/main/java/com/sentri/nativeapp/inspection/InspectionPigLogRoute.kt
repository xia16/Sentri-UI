package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.design.SentriPageLayer
import com.sentri.nativeapp.design.sentriPageEnter
import com.sentri.nativeapp.design.sentriPageExit
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag

/** Hosted beside the profile, outside its scroll body; retain it throughout the exit. */
@Composable internal fun InspectionPigLogRoute(title:String, entries:List<PenActivity>,
    readNotes: (suspend (Boolean) -> List<com.sentri.nativeapp.pigs.PigNoteEvent>)? = null, onBack:()->Unit) {
    var notes by remember { mutableStateOf(emptyList<com.sentri.nativeapp.pigs.PigNoteEvent>()) }
    val reader by rememberUpdatedState(readNotes)
    LaunchedEffect(readNotes != null) {
        val read = reader ?: return@LaunchedEffect
        try { notes = read(true) }
        catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
        catch (_: Exception) { /* No local log yet. */ }
        try { notes = read(false) }
        catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
        catch (_: Exception) { /* Keep any cached log entries. */ }
    }
    val updated = androidx.compose.ui.res.stringResource(com.sentri.nativeapp.R.string.fr_note_updated)
    val cleared = androidx.compose.ui.res.stringResource(com.sentri.nativeapp.R.string.pig_note_cleared)
    val noteEntries = remember(notes, updated, cleared) { notes.map {
        PenActivity("note:${it.id}", "notes", if (it.text.isEmpty()) cleared else updated, it.text,
            penEventTime(it.at), it.operator)
    } }
    val motion=remember{MutableTransitionState(false).apply{targetState=true}}
    var closing by remember{mutableStateOf(false)}
    val leave={closing=true;motion.targetState=false}
    LaunchedEffect(motion.isIdle,motion.currentState,closing){
        if(closing&&motion.isIdle&&!motion.currentState)onBack()
    }
    SentriPageLayer(motion,Modifier.fillMaxSize().testTag("inspection-pig-log-page")) {
        InspectionActivityLog(title,entries + noteEntries,leave)
    }
}
