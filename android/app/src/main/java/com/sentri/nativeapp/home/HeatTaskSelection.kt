package com.sentri.nativeapp.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.EstrusPig

/** The outside selection is reused; choosing an action without a selection opens this page. */
@Composable internal fun HeatTaskSelection(pigs: List<EstrusPig>, selected: List<String>,
    facts: Map<String, HeatRowFacts>?, onChange: (List<String>) -> Unit, onBack: () -> Unit, onNext: () -> Unit) {
    var query by remember { mutableStateOf("") }
    val shown = remember(pigs, query) { pigs.filter { pig ->
        pig.isInEstrus != true && (query.isBlank() || listOfNotNull(pig.earTag, pig.earNotch, pig.location?.penLocation).any { it.contains(query.trim(), true) })
    }.groupBy { it.location?.penLocation.orEmpty() }.toSortedMap() }
    Column(Modifier.fillMaxSize().background(SentriTheme.colors.background).safeDrawingPadding()) {
        Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.home_back), onBack)
            Text(stringResource(R.string.ht_choose_pigs), Modifier.padding(start = 12.dp), fontSize = 20.sp, fontFamily = SentriType.sans, fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold)
        }
        SentriField(query, { query = it }, stringResource(R.string.ht_search_placeholder), Modifier.padding(horizontal = 18.dp, vertical = 10.dp))
        SentriScrollColumn(Modifier.weight(1f), contentPadding = PaddingValues(18.dp)) {
            shown.forEach { (pen, members) -> item(pen) { SentriPanel { Column {
                Text(pen.ifBlank { stringResource(R.string.ht_no_pen) }, Modifier.fillMaxWidth().background(SentriTheme.colors.well).padding(12.dp))
                members.forEachIndexed { index, pig ->
                    val toggle = { onChange(if (pig.id in selected) selected - pig.id else selected + pig.id) }
                    HeatPigRow(pig, pig.id in selected, true, null, facts?.get(pig.id), toggle, toggle)
                    if (index < members.lastIndex) HorizontalDivider(Modifier.padding(start = 56.dp, end = 16.dp), color = SentriTheme.colors.rule)
                }
            } } } }
            if (shown.isEmpty()) item { Text(stringResource(R.string.ht_empty)) }
        }
        Row(Modifier.fillMaxWidth().background(SentriTheme.colors.paper).padding(18.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SentriButton(stringResource(R.string.home_back), onBack, Modifier.weight(1f), primary = false, leadingIcon = "back")
            SentriButton(stringResource(R.string.ht_next_count, selected.size), onNext, Modifier.weight(1.5f), enabled = selected.isNotEmpty())
        }
    }
}
