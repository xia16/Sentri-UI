package com.sentri.nativeapp.therapy

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.font.FontWeight
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.DataSource

@Composable
fun MedicineDirectoryScreen(state: MedicineDirectoryState, onRefresh: () -> Unit, onBack: () -> Unit) {
    Column(Modifier.fillMaxSize().background(SentriTheme.colors.background).safeDrawingPadding()) {
        MedicineDirectoryContent(state, onRefresh, Modifier.fillMaxSize(), onBack)
    }
}

/** Same category and medicine identities as the treatment picker; edits remain scoped previews. */
@Composable
fun MedicineDirectoryContent(state: MedicineDirectoryState, onRefresh: () -> Unit,
    modifier: Modifier = Modifier, onBack: () -> Unit = {}) {
    var category by remember(state.lease) { mutableStateOf<String?>(null) }
    var selected by remember(state.lease) { mutableStateOf<String?>(null) }
    val medicines = state.preview.options(state.medications?.value.orEmpty())
    val back = { if (category != null) category = null else onBack() }
    BackHandler(enabled = selected == null, onBack = back)
    SentriPageNavigation(category ?: "root", key = { it }, level = { if (it == "root") 0 else 1 }, modifier = modifier) { destination ->
    val pageCategory = destination.takeUnless { it == "root" }
    val current = treatmentMedicineCategories.firstOrNull { it.id == pageCategory }
    Column(Modifier.fillMaxSize().background(SentriTheme.colors.background)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriIconButton("back", stringResource(R.string.home_back), back)
            Text(current?.let { stringResource(it.title) } ?: stringResource(R.string.medicine_directory_title),
                Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 20.sp,
                fontWeight = FontWeight.SemiBold, color = SentriTheme.colors.ink)
        }
        LazyColumn(Modifier.weight(1f).fillMaxWidth(), contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item { CataloguePreviewLabel() }
            if (state.loading) item { Text(stringResource(R.string.medicine_directory_loading), color = SentriTheme.colors.muted) }
            if (state.medicationsFailed) item { SentriRow(stringResource(R.string.medicine_directory_failed), null, "alert", onRefresh) }
            if (state.medications?.source == DataSource.CACHE) item {
                Text(stringResource(R.string.medicine_directory_offline), color = SentriTheme.colors.muted, fontSize = 12.sp)
            }
            if (pageCategory == null) item {
                SentriPanel(Modifier.fillMaxWidth()) { Column {
                    treatmentMedicineCategories.forEachIndexed { index, item ->
                        if (index > 0) MedicineRule()
                        SentriRow(stringResource(item.rowTitle), stringResource(item.examples), medicineCategoryIcon(item.id), { category = item.id })
                    }
                } }
            } else {
                val rows = medicines.filter { it.category == pageCategory }
                item { SentriPanel(Modifier.fillMaxWidth()) { Column {
                    rows.forEachIndexed { index, item ->
                        if (index > 0) MedicineRule()
                        SentriRow(medicineName(item), null, null, { selected = item.id })
                    }
                } } }
                if (rows.isEmpty()) item { Text(stringResource(R.string.medicine_directory_empty), color = SentriTheme.colors.muted) }
            }
        }
    }
    }
    selected?.let { id -> medicines.firstOrNull { it.id == id }?.let { item ->
        MedicineEditSheet(item, state.preview, medicines) { selected = null }
    } }
}
