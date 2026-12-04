package com.sentri.nativeapp.farrowing

import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalConfiguration
import com.sentri.nativeapp.inspection.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.util.UUID

private data class MeasurementSaveIntent(val id: String, val at: Long, val input: VerifyInput)

/** Uses the shared form; only a durable queue save may close it with a successful result. */
@Composable internal fun FarrowingMeasurementFlow(request: FarrowingSharedAction, model: FarrowingTaskViewModel,
    onDismiss: () -> Unit, onSaved: (InspectionVerifyAction, Int) -> Unit) {
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val session = remember(request.pigs, chinese) { InspectionVerification().seed(request.pigs.map { verificationPig(it, chinese) }) }
    var action by remember { mutableStateOf(InspectionVerifyAction.MEASURE) }
    var saving by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    var intent by remember { mutableStateOf<MeasurementSaveIntent?>(null) }
    val scope = rememberCoroutineScope()
    InspectionVerificationForm(action, request.pigs, session, null, false, {}, null, {},
        onDismiss = { if (!saving) { if (action == InspectionVerifyAction.MEASURE) onDismiss() else { action = InspectionVerifyAction.MEASURE; failed = false } } },
        onAction = { if (!saving) { action = it; failed = false } },
        saving = saving, saveFailed = failed, persistMeasurements = true, showSaveCount = true,
        onClose = { if (!saving) onDismiss() },
        onSave = { input -> if (!saving) {
            val next = intent?.takeIf { it.input == input } ?: MeasurementSaveIntent(UUID.randomUUID().toString(), System.currentTimeMillis(), input)
            intent = next
            saving = true
            failed = false
            scope.launch {
                try {
                    model.saveMeasurements(input, request.pigs, next.id, next.at)
                    onSaved(input.action, input.pigIds.size)
                } catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { failed = true }
                finally { saving = false }
            }
        } })
}
