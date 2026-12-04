package com.sentri.nativeapp.farrowing

import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.ScopeLease
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.io.IOException
import java.util.UUID

internal fun PigletMortalityCause.label() = when (this) {
    PigletMortalityCause.UNKNOWN -> R.string.fr_mortality_unknown
    PigletMortalityCause.CRUSHED -> R.string.fr_dead_crushed
    PigletMortalityCause.SCOURS -> R.string.fr_dead_scours
    PigletMortalityCause.STARVED -> R.string.fr_dead_starved
    PigletMortalityCause.PUT_DOWN -> R.string.fr_dead_put_down
    PigletMortalityCause.OTHER -> R.string.fr_dead_other
}

@Composable
internal fun FarrowingMortalityRecords(row: FarrowingRoomRow, lease: ScopeLease, parentTask: String,
    model: FarrowingTaskViewModel, onCare: () -> Unit, onBack: () -> Unit) {
    val c = SentriTheme.colors
    val title = stringResource(R.string.fr_piglet_processing)
    val back = stringResource(R.string.fr_back)
    var stock by remember(row) { mutableStateOf<FarrowingPigletStock?>(null) }
    val baseline = remember(row) { farrowingStockBaseline(row) }
    val identities = remember(stock) { stock?.identified.orEmpty().mapNotNull {
        if (it.earTag.isNullOrBlank() && it.earNotch.isNullOrBlank()) null else MortalityIdentity(it.sequence, it.earTag, it.earNotch)
    } }
    val revision by model.localOutcomeRevision.collectAsState()
    var identitiesPending by remember { mutableStateOf(emptyList<PendingFarrowingIdentity>()) }
    var viewingIdentity by remember { mutableStateOf<PendingFarrowingIdentity?>(null) }
    var identityOpen by remember { mutableStateOf(false) }
    var editingIdentity by remember { mutableStateOf<com.sentri.nativeapp.production.IdentityPiglet?>(null) }
    var availableStock by remember(row) { mutableStateOf<FarrowingPigletStock?>(null) }
    var saved by remember { mutableStateOf<List<LocalFarrowingMortality>?>(null) }
    var loadFailed by remember { mutableStateOf(false) }
    var attempt by remember { mutableIntStateOf(0) }
    var selection by remember { mutableStateOf(emptySet<MortalityIdentity>()) }
    var query by remember { mutableStateOf("") }
    var scanning by remember { mutableStateOf(false) }
    var report by remember { mutableStateOf(false) }
    var reportBaseline by remember { mutableStateOf<String?>(null) }
    var reportTargets by remember { mutableStateOf(emptyList<MortalityIdentity>()) }
    var saving by remember { mutableStateOf(false) }
    var viewingPhoto by remember { mutableStateOf<Uri?>(null) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(lease, parentTask, row.pig.id, attempt, revision) {
        try {
            stock = model.readPigletStock(row)
            identitiesPending = model.readIdentities(row.pig.id)
            saved = model.readMortality(lease, parentTask, row.pig.id)
            availableStock = model.readAvailablePiglets(row)
            loadFailed = false
        }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { availableStock = null; loadFailed = true }
    }

    val prior = saved.orEmpty()
    val inputs = remember(prior) { prior.map { it.input } }
    val changed = inputs.any { it.baseline != baseline }
    val available = remember(identities, availableStock) {
        val sequences = availableStock?.identified.orEmpty().mapTo(hashSetOf()) { it.sequence }
        identities.filter { it.sequence in sequences }
    }
    val chosen = available.filter(selection::contains)
    val anonymous = availableStock?.untagged ?: 0
    val canReport = saved != null && availableStock != null && !loadFailed && !changed && baseline != null && (chosen.isNotEmpty() || anonymous > 0)
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding()) {
        Box(Modifier.weight(1f)) {
            SentriDetailPage(title, back, onBack) {
                Text(farrowingCode(row), fontFamily = SentriType.mono, color = c.muted)
                FarrowingProcessingTabs(records = true, onCare)
                when {
                    loadFailed -> SentriButton(stringResource(R.string.fr_retry), { attempt++ }, Modifier.fillMaxWidth(), primary = false)
                    saved == null -> SentriInlineLoading(stringResource(R.string.fr_loading))
                    stock == null -> Text(stringResource(R.string.fr_piglets_unavailable), color = c.muted)
                    else -> {
                        SentriSectionHeading(stringResource(R.string.fr_piglets_recorded, requireNotNull(stock).total))
                        if (anonymous > 0 && !changed) SentriButton(stringResource(R.string.fr_identity_add), {
                            editingIdentity = null
                            identityOpen = true
                        }, Modifier.fillMaxWidth(), primary = false, leadingIcon = "plus")
                        if (changed) Text(stringResource(R.string.fr_source_changed), color = c.amber)
                        if (available.isNotEmpty() && scanning) {
                            FarrowingRosterScanner({ scanning = false }, R.string.fr_piglet_scan_no_match) { code ->
                                available.singleOrNull { it.earTag == code || it.earNotch == code }?.let {
                                    selection = selection + it
                                    true
                                } ?: false
                            }
                        } else if (available.isNotEmpty()) {
                            FarrowingLookupField(query, { query = it }, stringResource(R.string.fr_search_piglet)) { scanning = true }
                        }
                        val matches = availableStock?.identified.orEmpty().filter { item ->
                            query.isBlank() || listOfNotNull(item.earTag, item.earNotch).any { it.contains(query.trim(), ignoreCase = true) }
                        }
                        if (matches.isNotEmpty()) SentriPanel {
                            Column {
                                matches.forEachIndexed { index, item ->
                                    if (index > 0) HorizontalDivider(color = c.rule)
                                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                        val selectable = available.firstOrNull { it.sequence == item.sequence }
                                        if (selectable != null) Checkbox(selectable in selection, {
                                            selection = if (it) selection + selectable else selection - selectable
                                        }, Modifier.padding(start = 8.dp).testTag("farrowing-piglet-select:${item.sequence}"))
                                        else Box(Modifier.width(48.dp), contentAlignment = Alignment.Center) {
                                            SentriIcon("tag", null, Modifier.size(20.dp), c.muted)
                                        }
                                        val code = item.earTag?.takeIf(String::isNotBlank) ?: item.earNotch?.takeIf(String::isNotBlank)
                                            ?: stringResource(R.string.fr_identity_incomplete)
                                        val details = listOfNotNull(item.earNotch?.takeIf { it != code },
                                            item.sex?.let { stringResource(if (it == com.sentri.nativeapp.production.PigletSex.FEMALE)
                                                R.string.ph_female else R.string.ph_male) },
                                            item.birthWeight?.let { "${it.toPlainString()} kg" }).joinToString(" · ")
                                        SentriRow(code, details.takeIf(String::isNotBlank), null, {
                                            editingIdentity = item
                                            identityOpen = true
                                        }, Modifier.weight(1f))
                                    }
                                }
                            }
                        } else if (query.isNotBlank()) Text(stringResource(R.string.fr_no_piglet_match), color = c.muted)
                        if (anonymous > 0) Text(stringResource(R.string.fr_piglets_without_id, anonymous), color = c.muted)
                    }
                }
                if (identitiesPending.isNotEmpty()) {
                    SentriSectionHeading(stringResource(R.string.fr_identity_title))
                    SentriPanel { Column {
                        identitiesPending.forEachIndexed { index, pending ->
                            if (index > 0) HorizontalDivider(color = c.rule)
                            SentriRow(pending.input.earTag ?: pending.input.earNotch ?: stringResource(R.string.fr_identity_title),
                                stringResource(if (pending.input.sequence == null) R.string.fr_identity_add else R.string.fr_identity_title),
                                "tag", { viewingIdentity = pending })
                        }
                    } }
                }
                if (prior.isNotEmpty()) {
                    SentriSectionHeading(stringResource(R.string.fr_mortality_title))
                    SentriPanel {
                        Column {
                            prior.asReversed().forEachIndexed { index, record ->
                                val input = record.input
                                if (index > 0) HorizontalDivider(color = c.rule)
                                val codes = input.identified.map { it.code } + listOfNotNull(
                                    if (input.unidentified > 0) stringResource(R.string.fr_piglets_without_id, input.unidentified) else null)
                                SentriRow(stringResource(R.string.fr_mortality_record, input.total, stringResource(input.cause.label())),
                                    codes.joinToString(" · "), "clock", null)
                                if (record.photoUris.isNotEmpty()) Box(Modifier.padding(start = 14.dp, end = 14.dp, bottom = 12.dp)) {
                                    MortalityPhotoStrip(record.photoUris, { viewingPhoto = it })
                                }
                            }
                        }
                    }
                }
            }
        }
        HorizontalDivider(color = c.rule)
        Box(Modifier.fillMaxWidth().background(c.paper).padding(horizontal = 18.dp, vertical = 12.dp)) {
            SentriButton(stringResource(R.string.fr_mortality_title), {
                scanning = false
                reportBaseline = baseline
                reportTargets = chosen
                report = true
            }, Modifier.fillMaxWidth(), enabled = canReport)
        }
    }
    SentriPageRoute(identityOpen, { identityOpen = false }) {
        FarrowingPigletIdentityPage(row, editingIdentity, model, { identityOpen = false }, {
            identityOpen = false
            selection = emptySet()
            attempt++
        })
    }
    viewingIdentity?.let { pending ->
        FarrowingPendingIdentityPage(pending, model, { viewingIdentity = null }, {
            viewingIdentity = null
            attempt++
        })
    }
    SentriPageRoute(report, { if (!saving) report = false }) {
        var count by remember { mutableIntStateOf(0) }
        var cause by remember { mutableStateOf<PigletMortalityCause?>(null) }
        var choosing by remember { mutableStateOf(false) }
        var failed by remember { mutableStateOf(false) }
        var operationId by remember { mutableStateOf(UUID.randomUUID().toString()) }
        var photos by remember { mutableStateOf(emptyList<Uri>()) }
        var photoError by remember { mutableIntStateOf(0) }
        val total = reportTargets.size.toLong() + count
        val stillValid = canReport && reportBaseline == baseline && reportTargets.all(available::contains)
        val close = { if (!saving) report = false }
        Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().testTag("farrowing-mortality")) {
            Box(Modifier.weight(1f)) {
                SentriDetailPage(stringResource(R.string.fr_mortality_title), back, close) {
                    SentriPanel(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Text(stringResource(R.string.fr_mortality_identified, reportTargets.size), fontWeight = FontWeight.SemiBold, color = c.ink)
                            if (reportTargets.isNotEmpty()) Text(reportTargets.joinToString(" · ") { it.code }, color = c.muted, fontSize = 13.sp)
                        }
                    }
                    if (anonymous > 0) SentriPanel(Modifier.fillMaxWidth(), background = c.well) {
                        SentriStepper(stringResource(R.string.fr_mortality_anonymous), count.coerceAtMost(anonymous),
                            0, anonymous, { count = it; operationId = UUID.randomUUID().toString() },
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp), enabled = !saving)
                    }
                    SentriPickerField(stringResource(R.string.fr_mortality_cause),
                        stringResource(cause?.label() ?: R.string.fr_mortality_pick), { if (!saving) choosing = true })
                    if (model.canAttachMortalityPhotos) {
                        FarrowingPhotoField(photos, enabled = !saving) {
                            photos = it
                            photoError = 0
                            operationId = UUID.randomUUID().toString()
                        }
                    }
                    if (!stillValid) Text(stringResource(R.string.fr_source_changed), color = c.amber, fontSize = 13.sp)
                    if (photoError != 0) Text(stringResource(photoError), color = c.red, fontSize = 13.sp)
                    if (failed) Text(stringResource(R.string.fr_mortality_error), color = c.red, fontSize = 13.sp)
                }
            }
            HorizontalDivider(color = c.rule)
            Box(Modifier.fillMaxWidth().background(c.paper).padding(horizontal = 18.dp, vertical = 12.dp)) {
                val saveLabel = if (total > 0) stringResource(R.string.fr_mortality_save_count, total) else stringResource(R.string.fr_mortality_save)
                SentriButton(saveLabel,
                    {
                        val selectedCause = cause
                        if (!saving && stillValid && selectedCause != null && total > 0 && stock != null && count <= anonymous) {
                            val input = FarrowingMortalityInput(parentTask, row.pig.id, baseline, requireNotNull(stock).untagged, reportTargets, count, selectedCause)
                            saving = true
                            failed = false
                            photoError = 0
                            scope.launch {
                                try {
                                    val record = model.saveMortality(lease, input, operationId, photos)
                                    saved = prior + record
                                    selection = emptySet()
                                    report = false
                                } catch (cancelled: CancellationException) { throw cancelled }
                                catch (_: IOException) { photoError = R.string.fr_mortality_photo_copy_failed }
                                catch (_: Exception) { failed = true }
                                finally { saving = false }
                            }
                        }
                    }, Modifier.fillMaxWidth(), enabled = stillValid && cause != null && total > 0 && count <= anonymous && !saving)
            }
        }
        if (choosing) SentriSheet(stringResource(R.string.fr_mortality_cause), back, stringResource(R.string.home_close),
            { choosing = false }, centeredTitle = true) {
            SentriPanel {
                Column {
                    PigletMortalityCause.entries.forEachIndexed { index, option ->
                        if (index > 0) HorizontalDivider(color = c.rule)
                        SentriRow(stringResource(option.label()), null, null, {
                            cause = option
                            operationId = UUID.randomUUID().toString()
                            choosing = false
                        }, selected = option == cause)
                    }
                }
            }
        }
    }
    viewingPhoto?.let { uri -> FarrowingPhotoPreview(uri) { viewingPhoto = null } }

}
