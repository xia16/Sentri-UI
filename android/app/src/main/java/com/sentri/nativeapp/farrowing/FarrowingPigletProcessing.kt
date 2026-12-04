package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.material3.Text
import androidx.compose.ui.res.stringResource
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.SentriButton
import com.sentri.nativeapp.design.SentriDetailPage
import com.sentri.nativeapp.design.SentriInlineLoading
import com.sentri.nativeapp.design.SentriSegment
import com.sentri.nativeapp.design.SentriSegmentOption
import com.sentri.nativeapp.inspection.PigletQuickCallbacks
import com.sentri.nativeapp.inspection.PigletQuickContext
import com.sentri.nativeapp.inspection.PigletQuickForm
import kotlinx.coroutines.CancellationException

internal data class FarrowingProcessingTarget(val taskId: String, val batchId: String, val pigId: String)

@Composable internal fun FarrowingPigletProcessing(target: FarrowingProcessingTarget, callbacks: PigletQuickCallbacks?,
    onBack: () -> Unit, records: (@Composable (() -> Unit, () -> Unit) -> Unit)? = null) {
    var recordsOpen by remember(target) { mutableStateOf(callbacks == null && records != null) }
    var facts by remember(target) { mutableStateOf<PigletQuickContext?>(null) }
    var failed by remember(target) { mutableStateOf(false) }
    var attempt by remember(target) { mutableIntStateOf(0) }
    LaunchedEffect(target, callbacks, attempt) {
        if (callbacks == null) return@LaunchedEffect
        failed = false
        try { facts = callbacks.context(target.taskId, target.pigId) }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { failed = true }
    }
    if (recordsOpen && records != null) {
        records({ recordsOpen = false }, onBack)
        return
    }
    SentriDetailPage(stringResource(R.string.fr_piglet_processing), stringResource(R.string.fr_back), onBack) {
        if (records != null) FarrowingProcessingTabs(records = false) { recordsOpen = true }
        val value = facts
        when {
            callbacks == null -> Text(stringResource(R.string.fr_processing_no_plan))
            value != null -> PigletQuickForm(value.pig, value.metadata, callbacks, initialContext = value)
            failed -> SentriButton(stringResource(R.string.fr_retry), { attempt++ }, Modifier.fillMaxWidth(), primary = false)
            else -> SentriInlineLoading(stringResource(R.string.fr_loading))
        }
    }

}

@Composable internal fun FarrowingProcessingTabs(records: Boolean, onSwitch: () -> Unit) {
    SentriSegment(listOf(SentriSegmentOption("care", stringResource(R.string.fr_processing_care)),
        SentriSegmentOption("records", stringResource(R.string.fr_processing_records))),
        if (records) "records" else "care", stringResource(R.string.fr_piglet_processing),
        { if ((it == "records") != records) onSwitch() }, Modifier.fillMaxWidth())
}
