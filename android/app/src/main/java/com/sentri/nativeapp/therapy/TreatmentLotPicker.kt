package com.sentri.nativeapp.therapy

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.runtime.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import kotlinx.coroutines.launch

/** Brand options retain actual lot IDs, including zero/negative balances and same-name batches. */
@Composable internal fun TreatmentLotPicker(lots: List<TherapyLot>, selected: String?, recentIds: List<String>,
    onDismiss: () -> Unit, onPick: (String?) -> Unit, writable: Boolean = true,
    status: @Composable () -> Unit = {}, onAdd: (suspend (String, Int?) -> String?)? = null,
    recoveredLotId: String? = null) {
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val scope = rememberCoroutineScope()
    var query by remember { mutableStateOf("") }
    var adding by remember { mutableStateOf(false) }
    var days by remember { mutableStateOf("") }
    var pending by remember { mutableStateOf<String?>(null) }
    var picked by remember { mutableStateOf(false) }
    var dismiss by remember { mutableStateOf<(() -> Unit)?>(null) }
    val available = lots.filter { it.usable() }
    val matches = available.filter { query.isBlank() || listOf(it.displayName, it.brandCn, it.brandEn, it.specification).any { text -> text?.contains(query.trim(), true) == true } }
    val recent = recentIds.mapNotNull { id -> available.firstOrNull { it.id == id } }.distinctBy { it.id }.take(3)
    fun pick(id: String?) { pending = id; picked = true; dismiss?.invoke() }
    LaunchedEffect(recoveredLotId) { if (recoveredLotId != null) pick(recoveredLotId) }
    SentriSheet(stringResource(if (adding) R.string.hu_brand_details else R.string.med_brand), stringResource(R.string.home_back), stringResource(R.string.home_close),
        onDismiss = { if (picked) onPick(pending) else onDismiss() }, onClose = onDismiss,
        centeredTitle = true, leadingClose = true, pickerPresentation = true, scrollBody = false, avoidIme = true,
        footerContent = { close ->
            SideEffect { dismiss = close }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                SentriButton(stringResource(R.string.home_back), { if (adding) adding = false else close() },
                    if (adding) Modifier.width(112.dp) else Modifier.fillMaxWidth(), primary = false, leadingIcon = "back")
                if (adding) SentriButton(stringResource(R.string.hu_add), {
                    if (writable && onAdd != null) scope.launch { onAdd(query.trim(), days.toIntOrNull())?.let(::pick) }
                }, Modifier.weight(1f).testTag("health-add-brand-save"), enabled = writable &&
                    (days.isBlank() || days.toIntOrNull()?.let { it >= 0 } == true))
            }
        }) {
        Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            status()
            if (adding) {
                SentriField(days, { days = it.take(8) }, stringResource(R.string.hu_brand_withdrawal_optional, query.trim()),
                    Modifier.testTag("health-add-brand-days"), enabled = writable,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    error = if (days.isNotBlank() && days.toIntOrNull()?.let { it >= 0 } != true) stringResource(R.string.hu_withdrawal_invalid) else null)
                androidx.compose.material3.Text(stringResource(R.string.hu_brand_withdrawal_hint), color = SentriTheme.colors.muted, fontFamily = SentriType.sans, fontSize = 12.sp, lineHeight = 18.sp)
            } else {
                SentriField(query, { query = it.take(80) }, stringResource(R.string.hu_search_brands),
                    Modifier.testTag("health-brand-search"), showLabel = false, leadingIcon = "search",
                    placeholder = stringResource(R.string.hu_search_brands))
                if (selected != null) SentriPanel { SentriRow(stringResource(R.string.med_clear), null, null, { pick(null) }, selected = false) }
                LazyColumn(Modifier.weight(1f)) {
                    if (query.isBlank() && recent.isNotEmpty()) {
                        item { PickerCaption(stringResource(R.string.treatment_picker_recent), "clock") }
                        item { SentriPanel { Column { recent.forEach { lot ->
                            SentriRow(lot.label(chinese), lot.detail(chinese), null, { pick(lot.id) }, Modifier.testTag("health-lot-${lot.id}"), selected = selected == lot.id)
                        } } } }
                        item { Spacer(Modifier.height(16.dp)); PickerCaption(stringResource(R.string.med_other_brands), "tag") }
                    }
                    val remaining = if (query.isBlank()) matches.filter { it.id !in recent.map(TherapyLot::id) } else matches
                    item { if (remaining.isNotEmpty()) SentriPanel(Modifier.fillMaxWidth()) { Column { remaining.forEach { lot ->
                        SentriRow(lot.label(chinese), lot.detail(chinese), null, { pick(lot.id) }, Modifier.testTag("health-lot-${lot.id}"), selected = selected == lot.id)
                    } } } }
                    if (matches.isEmpty()) item {
                        if (query.isNotBlank() && onAdd != null) SentriPanel(Modifier.fillMaxWidth()) {
                            SentriRow(stringResource(R.string.hu_add_named,query.trim()),null,null,{adding=true;days=""},Modifier.testTag("health-add-brand"))
                        } else androidx.compose.material3.Text(stringResource(R.string.hu_no_usable_lots),color=SentriTheme.colors.muted)
                    }
                }
            }
        }
    }
}
