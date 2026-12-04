package com.sentri.nativeapp.farrowing

import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalConfiguration
import com.sentri.nativeapp.R
import com.sentri.nativeapp.inspection.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun FarrowingNoteFlow(request: FarrowingSharedAction, model: FarrowingTaskViewModel,
    onDismiss: () -> Unit, onSaved: (InspectionVerifyAction, Int) -> Unit) {
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val session = remember(request.pigs, chinese) { InspectionVerification().seed(request.pigs.map { verificationPig(it, chinese) }) }
    var saving by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    InspectionVerificationForm(InspectionVerifyAction.NOTE, request.pigs, session, null, false, {}, null, {},
        onDismiss = { if (!saving) onDismiss() }, onAction = {}, saving = saving, saveFailed = failed,
        showSaveCount = true, showNoteDuration = false, sharedPigNote = true, batchPigNote = true,
        saveFailureLabel = R.string.fr_note_save_failed,
        onSave = { input ->
            if (!saving) {
                saving = true
                failed = false
                scope.launch {
                    try {
                        model.saveNotes(request.pigs, input)
                        onSaved(InspectionVerifyAction.NOTE, input.pigIds.size)
                    } catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { failed = true }
                    finally { saving = false }
                }
            }
        })
}
