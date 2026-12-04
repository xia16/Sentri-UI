package com.sentri.nativeapp.therapy

import com.sentri.nativeapp.design.SentriPageLayer
import com.sentri.nativeapp.design.sentriPageEnter
import com.sentri.nativeapp.design.sentriPageExit
import androidx.activity.compose.BackHandler
import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.sentri.nativeapp.pigs.PigProfile

/** Retain the walk underneath and the form during exit; motion never submits treatment. */
@Composable internal fun TreatmentDraftRoute(pigs: List<PigProfile>, directory: MedicineDirectoryState?,
    onRefreshMedicines: () -> Unit, onBack: () -> Unit, conditionName: String?, fixedCondition: TreatmentConditionKey?,
    onVerificationSave: ((TreatmentDraft, String, String) -> Unit)?) {
    val motion = remember { MutableTransitionState(false) }
    var retained by remember { mutableStateOf(pigs) }
    LaunchedEffect(pigs) {
        if (pigs.isNotEmpty()) retained = pigs
        motion.targetState = pigs.isNotEmpty()
    }
    BackHandler(enabled = pigs.isNotEmpty()) { onBack() }
    com.sentri.nativeapp.design.SentriPageWindow(motion, onBack = onBack) { SentriPageLayer(motion, modifier = Modifier.fillMaxSize()) {
        TreatmentDraftScreen(retained, directory, onRefreshMedicines, onBack, conditionName, fixedCondition, onVerificationSave)
    } }
}
