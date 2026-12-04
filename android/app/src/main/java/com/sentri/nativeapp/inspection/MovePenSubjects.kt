package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigProfile

@Composable internal fun MovePenSubjects(code: String, pigs: List<PigProfile>, onBack: () -> Unit,
    onNext: (List<PigProfile>, Int) -> Unit, unitName: String? = null) {
    val identified = remember(pigs) { pigs.filter { it.hasWalkIdentity() } }
    val maximum = pigs.size - identified.size
    var selected by remember(code) { mutableStateOf(emptySet<String>()) }
    var count by rememberSaveable(code) { mutableIntStateOf(0) }
    var keypad by remember { mutableStateOf(false) }
    var search by rememberSaveable { mutableStateOf("") }
    var scan by remember { mutableStateOf(false) }
    SentriDetailPage(stringResource(R.string.move_pick_subjects), stringResource(R.string.home_back), onBack) {
        Text(listOfNotNull(unitName, code).joinToString(" · "), color = SentriTheme.colors.muted)
        if (identified.isNotEmpty()) {
            SentriSectionHeading(stringResource(R.string.move_with_id))
            if (scan) com.sentri.nativeapp.farrowing.FarrowingRosterScanner({ scan = false }, R.string.fr_piglet_scan_no_match, batch = true) { tag ->
                identified.singleOrNull { tag in listOf(it.earTag, it.earNotch, it.extendedEarTag) }?.let { selected += it.id; true } ?: false
            } else SentriLookupField(search, { search = it }, stringResource(R.string.fr_search_hint), stringResource(R.string.fr_search_clear),
                stringResource(R.string.fr_scan), { scan = true })
            SentriPanel { Column {
                identified.filter { listOfNotNull(it.earTag, it.earNotch).any { id -> id.contains(search.trim(), true) } }.forEach { pig ->
                    val toggle = { selected = if (pig.id in selected) selected - pig.id else selected + pig.id }
                    InspectionAnimalRow(pig, pig.id in selected, toggle, toggle)
                }
            } }
        }
        if (maximum > 0) {
            SentriSectionHeading(stringResource(R.string.move_no_id), meta = stringResource(R.string.ir_of, maximum))
            SentriPanel { Row(Modifier.fillMaxWidth().padding(8.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                SentriButton("−", { count-- }, Modifier.weight(1f), enabled = count > 0, primary = false)
                SentriButton(count.toString(), { keypad = true }, Modifier.weight(1f), primary = false)
                SentriButton("+", { count++ }, Modifier.weight(1f), enabled = count < maximum, primary = false)
            } }
        }
        SentriButton(stringResource(R.string.move_destination), { onNext(identified.filter { it.id in selected }, count) },
            Modifier.fillMaxWidth(), enabled = selected.isNotEmpty() || count > 0)
    }
    if (keypad) UntaggedCountSheet(code, maximum, count, { keypad = false }) { count = it; keypad = false }
}
