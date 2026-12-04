package com.sentri.nativeapp.home

import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.devices.AndroidScannerInput
import com.sentri.nativeapp.devices.ScannerKeyboard
import com.sentri.nativeapp.production.EstrusPig

/** Search covers this entire task; an exact scan selects no other task or farm. */
@Composable internal fun HeatTaskFindPage(pigs: List<EstrusPig>, scanning: Boolean, suspended: Boolean = false, onBack: () -> Unit,
    onChoose: (EstrusPig) -> Unit) {
    val c = SentriTheme.colors
    var query by remember { mutableStateOf("") }
    var readTag by remember { mutableStateOf<String?>(null) }
    val currentPigs by rememberUpdatedState(pigs)
    val currentChoose by rememberUpdatedState(onChoose)
    val context = LocalContext.current
    val focus = remember { FocusRequester() }
    var scanner by remember { mutableStateOf<AndroidScannerInput?>(null) }
    var devices by remember { mutableStateOf<List<ScannerKeyboard>>(emptyList()) }
    var chosen by remember { mutableStateOf<Int?>(null) }
    fun read(tag: String) {
        val matches = currentPigs.filter { it.earTag == tag || it.earNotch == tag }
        if (matches.size == 1) { readTag = null; currentChoose(matches.single()) } else readTag = tag
    }
    DisposableEffect(scanning, context) {
        val input = if (scanning) AndroidScannerInput(context, { devices = it }, { read(it) }, { chosen = null }, continuous = true) else null
        scanner = input
        onDispose { input?.close(); scanner = null }
    }
    LaunchedEffect(scanner, devices, chosen, suspended) {
        scanner?.let { input ->
            if (suspended) { input.cancel(); return@let }
            val id = chosen?.takeIf { selected -> devices.any { it.id == selected } } ?: devices.singleOrNull()?.id
            if (id != null) { input.start(id); focus.requestFocus() } else input.cancel()
        }
    }
    val matches = remember(pigs, query) { if (query.isBlank()) emptyList() else pigs.filter { row ->
        listOfNotNull(row.earTag, row.earNotch).any { it.contains(query.trim(), ignoreCase = true) }
    } }
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding()
        .focusRequester(focus).onPreviewKeyEvent { scanner?.dispatch(it.nativeKeyEvent) == true }.focusable()) {
        Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Text(stringResource(if (scanning) R.string.ht_scan else R.string.ht_find), Modifier.padding(start = 12.dp), fontFamily = SentriType.sans, fontSize = 20.sp)
        }
        if (scanning) {
            Text(stringResource(if (devices.isEmpty()) R.string.ht_no_reader else R.string.ht_listening), Modifier.padding(horizontal = 18.dp), color = c.muted)
            if (devices.size > 1) devices.forEach { device ->
                SentriRow(device.name, null, "scan", { chosen = device.id }, selected = chosen == device.id)
            }
            readTag?.let { tag -> Text(stringResource(R.string.ht_scan_miss, tag), Modifier.padding(18.dp), color = c.amber) }
        }
        SentriField(query, { query = it }, stringResource(R.string.ht_search_hint), Modifier.padding(18.dp).testTag("heat-task-search"), showLabel = true)
        SentriScrollColumn(Modifier.weight(1f), contentPadding = PaddingValues(horizontal = 18.dp)) {
            if (query.isNotBlank() && matches.isEmpty()) item { Text(stringResource(R.string.ht_search_empty), color = c.muted) }
            items(matches, key = { it.id }) { pig -> SentriRow(heatPigCode(pig),
                listOfNotNull(pig.location?.unitLocation, pig.location?.penLocation).joinToString(" · "), "tag", { onChoose(pig) }) }
        }
    }
}
