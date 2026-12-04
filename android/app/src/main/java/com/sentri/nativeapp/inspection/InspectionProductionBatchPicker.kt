package com.sentri.nativeapp.inspection
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
@Composable internal fun InspectionProductionBatchPicker(load: suspend (Int) -> BatchPage, onClose: () -> Unit, accept:(ProductionBatch)->Boolean=::heatJoinCandidate, statusKind:ProductionTaskKind?=ProductionTaskKind.MATING, onSelect: (ProductionBatch) -> Unit) {
    val scope = rememberCoroutineScope()
    var rows by remember { mutableStateOf<List<ProductionBatch>>(emptyList()) }
    var offset by remember { mutableIntStateOf(0) }
    var hasMore by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf(false) }
    var ready by remember { mutableStateOf(false) }
    var search by remember { mutableStateOf("") }
    fun next() {
        if (loading) return
        loading = true; error = false
        scope.launch {
            try {
                val page = load(offset)
                rows = (rows + page.batches.filter(accept)).distinctBy { it.id }
                offset += page.batches.size; hasMore = page.hasMore; ready = true
            } catch (cancelled: CancellationException) { throw cancelled } catch (_: Exception) { error = true }
            finally { loading = false }
        }
    }
    LaunchedEffect(Unit) { next() }
    SentriSheet(stringResource(R.string.hrecord_choose_batch), stringResource(R.string.home_back), stringResource(R.string.home_close), onClose) {
        SentriField(search, { search = it }, stringResource(R.string.hrecord_search))
        val visible = rows.filter { search.isBlank() || it.serial.contains(search.trim(), true) || it.line?.name?.contains(search.trim(), true) == true }
        visible.groupBy { it.lineId }.values.forEach { group ->
            group.first().line?.name?.let { Text(it, color = SentriTheme.colors.muted) }
            SentriPanel { Column { group.forEach { batch ->
                val mating = batch.tasks.firstOrNull { it.kind == statusKind && it.status in setOf(ProductionTaskStatus.PLANNED, ProductionTaskStatus.SCHEDULED, ProductionTaskStatus.RUNNING) }
                SentriRow(stringResource(R.string.connected_batch, batch.serial),
                    stringResource(if(statusKind==null) { if(batch.status==ProductionBatchStatus.STARTED)R.string.bm_started else R.string.bm_planning } else if (mating?.status == ProductionTaskStatus.RUNNING) R.string.connected_running else R.string.connected_scheduled),
                    "chart", { onSelect(batch) })
            } } }
        }
        if (loading) Text(stringResource(R.string.inspection_loading), color = SentriTheme.colors.muted)
        if (ready && visible.isEmpty() && !loading) Text(stringResource(R.string.hrecord_no_batches), color = SentriTheme.colors.muted)
        if (hasMore || error) SentriButton(stringResource(if (error) R.string.hrecord_retry else R.string.hrecord_more), ::next,
            Modifier.fillMaxWidth(), primary = false, enabled = !loading)
    }
}
