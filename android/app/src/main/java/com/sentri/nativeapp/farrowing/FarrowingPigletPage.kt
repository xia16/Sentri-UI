package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import android.view.HapticFeedbackConstants
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.devices.AndroidScannerInput
import com.sentri.nativeapp.devices.ScannerKeyboard
import com.sentri.nativeapp.pigs.FarmUnit
import com.sentri.nativeapp.production.IdentityPiglet
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

internal data class FarrowingPigletStock(val identified: List<IdentityPiglet>, val untagged: Int, val unresolvedAlive: Long? = null) {
    val total get() = unresolvedAlive ?: (identified.size.toLong() + untagged)
    val needsIdCheck get() = unresolvedAlive != null

    fun afterReservations(reserved: Set<Int>, reservedUntagged: Long, recordedDeaths: Long): FarrowingPigletStock {
        val known = identified.filterNot { it.sequence in reserved }
        if (unresolvedAlive != null) {
            val remaining = unresolvedAlive - (identified.size - known.size) - reservedUntagged - recordedDeaths
            require(remaining >= 0)
            return FarrowingPigletStock(known, 0, unresolvedAlive = remaining)
        }
        val balance = untagged.toLong() - reservedUntagged - recordedDeaths
        require(balance <= untagged && balance + known.size >= 0)
        return if (balance < 0) FarrowingPigletStock(known, 0, unresolvedAlive = balance + known.size)
        else FarrowingPigletStock(known, balance.toInt())
    }
    companion object {
        fun from(row: FarrowingRoomRow): FarrowingPigletStock? {
            val result = row.pig.result ?: return null
            if (result.noIdentityCount < 0 || result.identities.distinctBy { it.sequence }.size != result.identities.size) return null
            val known = result.identities.sortedBy { it.sequence }
            val serverAlive = result.ledger?.alive?.toLong()
            return FarrowingPigletStock(known, result.noIdentityCount,
                unresolvedAlive = serverAlive?.takeIf { it != known.size.toLong() + result.noIdentityCount })
        }
    }
}

@Composable internal fun FarrowingPigletPage(row: FarrowingRoomRow, candidates: List<FarrowingRoomRow>,
    units: List<FarmUnit>, model: FarrowingTaskViewModel?, onBack: () -> Unit, openFoster: Boolean = false,
    timezone: String? = null, moveUnits: List<FarmUnit> = units) {
    val colors = SentriTheme.colors
    var query by remember { mutableStateOf("") }
    var selected by remember { mutableStateOf(setOf<IdentityPiglet>()) }
    var quantity by remember { mutableStateOf("") }
    val focusManager = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    var stage by remember { mutableStateOf<String?>(if (openFoster) "sows" else null) }
    var fosterReceiving by remember { mutableStateOf(false) }
    var target by remember { mutableStateOf<FarrowingRoomRow?>(null) }
    var sourceId by remember { mutableStateOf<String?>(null) }
    var scanning by remember { mutableStateOf(false) }
    val receiving = sourceId != null
    val source = if (!receiving) row else candidates.firstOrNull { it.pig.id == sourceId }
    val sending = openFoster && !receiving && target != null
    val hasServerFoster = model?.hasLedgerApi == true
    var eligibleSows by remember(row.pig.id, model) { mutableStateOf(emptySet<String>()) }
    val choosesCounterparty = stage == "sows" || stage == "sources"
    LaunchedEffect(choosesCounterparty, model, row.pig.id) {
        if (!hasServerFoster || !choosesCounterparty) return@LaunchedEffect
        eligibleSows = try { model?.fosterCandidates()?.map { it.sow }?.toSet() ?: emptySet() }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { emptySet() }
    }
    val targetRow = target?.let { picked -> candidates.firstOrNull { it.pig.id == picked.pig.id } }
    val counterparty = if (receiving) source else if (sending) targetRow else null
    val counterpartyMissing = (receiving || sending) && counterparty == null
    val revision = model?.localOutcomeRevision?.collectAsState()?.value ?: 0
    val scope = rememberCoroutineScope()
    var saving by remember { mutableStateOf(false) }
    var saveFailed by remember { mutableStateOf(false) }
    var pending by remember(source) { mutableStateOf(emptyList<PendingFarrowingDisposition>()) }
    var withdrawing by remember { mutableStateOf<PendingFarrowingDisposition?>(null) }
    var available by remember(source) { mutableStateOf<FarrowingPigletStock?>(null) }
    var loadFailed by remember(source) { mutableStateOf(false) }
    var reload by remember { mutableIntStateOf(0) }
    val stock = if (model?.canSaveDisposition == true) available else source?.let(FarrowingPigletStock::from)
    LaunchedEffect(source, model, revision, reload) {
        val origin = source ?: return@LaunchedEffect
        if (model?.canSaveDisposition != true) return@LaunchedEffect
        loadFailed = false
        try {
            pending = model.readDispositions(origin.pig.id)
            available = model.readAvailablePiglets(origin)
        }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { available = null; loadFailed = true }
    }
    val penStock = source?.pig?.result?.ledgerRead?.stock
    var selectedSourcePen by remember(source?.pig?.id) { mutableStateOf<String?>(null) }
    val knownPens = penStock.orEmpty().mapNotNull { it.locationCode }.distinct()
    val fromPen = selectedSourcePen?.takeIf { it in knownPens } ?: knownPens.singleOrNull()
    val moveRows = penStock?.filter { it.locationCode == fromPen }.orEmpty()
    val withinPen: (IdentityPiglet) -> Boolean = { piglet -> moveRows.any { item ->
        (piglet.earTag != null && piglet.earTag == item.earTag) || (piglet.earNotch != null && piglet.earNotch == item.earNotch)
    } }
    val chosen = stock?.identified.orEmpty().filter { it in selected }
    val entered = if (quantity.isEmpty()) 0L else quantity.toLongOrNull()
    val maximum = stock?.untagged ?: 0
    val needsIdCheck = stock?.needsIdCheck == true
    val quantityValid = entered != null && entered <= maximum
    val untagged = entered?.takeIf { quantityValid }?.toInt() ?: 0
    val selectedCount = chosen.size.toLong() + untagged
    val matches = remember(stock, query) { stock?.identified.orEmpty().filter { piglet ->
        query.isBlank() || listOfNotNull(piglet.earTag, piglet.earNotch).any { it.contains(query.trim(), ignoreCase = true) }
    } }
    LaunchedEffect(stock) {
        selected = selected.intersect(stock?.identified.orEmpty().toSet())
        if (entered != null && entered > maximum) quantity = maximum.takeIf { it > 0 }?.toString().orEmpty()
    }
    fun resetSelection() { selected = emptySet(); quantity = ""; query = ""; scanning = false }
    fun back() {
        when {
            receiving -> {
                resetSelection()
                sourceId = null
                stage = "sources"
            }
            sending -> {
                scanning = false
                stage = "sows"
            }
            else -> onBack()
        }
    }
    androidx.activity.compose.BackHandler(enabled = receiving || sending, onBack = ::back)

    val pickingSow = stage in setOf("sows", "sources") || !openFoster && stage == "send-review"
    val pickerRows = remember(candidates, eligibleSows, hasServerFoster, fosterReceiving, row.pig.id) {
        when {
            !hasServerFoster -> candidates
            !fosterReceiving -> candidates.filter { it.pig.id in eligibleSows }
            row.pig.id in eligibleSows -> candidates
            else -> emptyList()
        }
    }
    val pageContent: @Composable (Boolean) -> Unit = { showPicker ->
        if (showPicker) FarrowingFosterPicker(row, pickerRows, units, fosterReceiving,
            onBack = { if (openFoster) onBack() else stage = "actions" }, timezone = timezone,
            directionEnabled = openFoster, active = choosesCounterparty,
            onDirection = { next -> fosterReceiving = next; stage = if (next) "sources" else "sows" }) {
            if (fosterReceiving) {
                resetSelection()
                sourceId = it.pig.id
                stage = null
            } else {
                target = it
                stage = if (openFoster) null else "send-review"
            }
        } else Column(Modifier.fillMaxSize().background(colors.background).safeDrawingPadding().imePadding().testTag("farrowing-piglets")) {
            Row(Modifier.padding(18.dp), verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                SentriIconButton("back", stringResource(R.string.fr_back), ::back)
                Column {
                    Text(stringResource(when {
                        receiving -> R.string.fr_receive_piglets
                        sending -> R.string.fr_send_piglets
                        else -> R.string.fr_piglets
                    }), fontSize = 20.sp, color = colors.ink)
                    val sow = if (receiving || sending) counterparty else source
                    val context = sow?.let {
                        val pen = it.pig.location.penLocation?.let { code -> stringResource(R.string.inspection_pen_code, farrowingPenLabel(code)) }
                        val role = if (receiving || sending) null else stringResource(if (it.sowDied || it.localSowDied) R.string.fr_sow_died else R.string.fr_sow)
                        listOfNotNull(role, farrowingCode(it), pen).joinToString(" · ")
                    }
                    val line = when {
                        counterpartyMissing -> stringResource(R.string.fr_foster_counterparty_missing)
                        context == null -> ""
                        receiving -> stringResource(R.string.fr_foster_from, context)
                        sending -> stringResource(R.string.fr_foster_to, context)
                        else -> context
                    }
                    if (line.isNotBlank()) Text(line, color = colors.muted, fontSize = 13.sp)
                }
            }
            Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(stock?.let { stringResource(if (it.total == source?.let(FarrowingPigletStock::from)?.total) R.string.fr_piglets_recorded else R.string.fr_piglets_available, it.total) } ?: stringResource(R.string.fr_piglets_unavailable),
                    Modifier.weight(1f), fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                if (stock != null && stock.total > 0 && !needsIdCheck) {
                    val all = quantityValid && selectedCount == stock.total
                    TextButton({
                        selected = if (all) emptySet() else stock.identified.toSet()
                        quantity = if (all || stock.untagged == 0) "" else stock.untagged.toString()
                    }) { Text(stringResource(if (all) R.string.fr_clear else R.string.fr_tick_all), color = colors.ink) }
                }
            }
            val reserved = pending.filter { it.input.sourcePigId == source?.pig?.id }.sumOf { it.input.total }
            if (reserved > 0 && stock != null) Text(stringResource(R.string.fr_piglets_reserved, reserved),
                Modifier.padding(horizontal = 18.dp, vertical = 6.dp), color = colors.amber, fontSize = 13.sp)
            if (loadFailed) SentriButton(stringResource(R.string.fr_retry), { reload++ },
                Modifier.padding(horizontal = 18.dp), primary = false)
            if (needsIdCheck) Text(stringResource(R.string.fr_piglet_ids_need_check),
                Modifier.padding(horizontal = 18.dp, vertical = 8.dp).testTag("farrowing-piglet-id-check"), color = colors.amber, fontSize = 13.sp)
            if (scanning && !needsIdCheck) FarrowingRosterScanner({ scanning = false }, R.string.fr_piglet_scan_no_match, Modifier.padding(horizontal = 18.dp)) { code ->
                stock?.identified?.singleOrNull { it.earTag == code || it.earNotch == code }?.let {
                    selected = selected + it
                    true
                } ?: false
            } else FarrowingLookupField(query, { query = it }, stringResource(R.string.fr_search_piglet),
                Modifier.padding(horizontal = 18.dp, vertical = 6.dp), scanEnabled = !needsIdCheck && stock?.identified?.isNotEmpty() == true) {
                keyboard?.hide()
                focusManager.clearFocus()
                scanning = true
            }
            SentriScrollColumn(Modifier.weight(1f), contentPadding = PaddingValues(18.dp)) {
                val ledger = source?.pig?.result?.ledgerRead
                if (ledger != null && ledger.stock.isNotEmpty() && !sending && !receiving) item {
                    FarrowingLogicalStockPanel(ledger.stock)
                    Spacer(Modifier.height(12.dp))
                }
                val movements = ledger?.records.orEmpty().filter { it.kind == "MOVE" }.asReversed()
                if (movements.isNotEmpty() && !sending && !receiving) item {
                    SentriSectionHeading(stringResource(R.string.fr_log))
                    SentriPanel { Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        movements.forEach { move ->
                            FarrowingLedgerLogText(move)
                            val date = com.sentri.nativeapp.home.homeMillis(move.occurredAt)
                            if (date != null) Text(java.text.DateFormat.getDateTimeInstance(
                                java.text.DateFormat.SHORT, java.text.DateFormat.SHORT).apply {
                                    timeZone = com.sentri.nativeapp.network.FarmTimezone.zone(timezone) ?: java.util.TimeZone.getDefault()
                                }.format(java.util.Date(date)), color = colors.muted, fontSize = 12.sp)
                        }
                    } }
                    Spacer(Modifier.height(12.dp))
                }
                if (pending.isNotEmpty()) item {
                    SentriSectionHeading(stringResource(R.string.fr_piglet_disposition))
                    SentriPanel { Column {
                        pending.forEachIndexed { index, entry ->
                            if (index > 0) HorizontalDivider(color = colors.rule)
                            val destination = when (val target = entry.input.destination) {
                                is FarrowingPigletDestination.Sow -> candidates.firstOrNull { it.pig.id == target.pigId }
                                    ?.let { farrowingCode(it) } ?: stringResource(R.string.fr_sow)
                                is FarrowingPigletDestination.Pen -> farrowingPenLabel(target.code)
                            }
                            val origin = candidates.firstOrNull { it.pig.id == entry.input.sourcePigId }?.let { farrowingCode(it) }
                                ?: stringResource(R.string.fr_sow)
                            val direction = if (entry.input.sourcePigId == source?.pig?.id)
                                stringResource(R.string.fr_foster_to, destination) else stringResource(R.string.fr_foster_from, origin)
                            SentriRow(stringResource(R.string.fr_piglets_selected, entry.input.total), direction, "transfer", {
                                saveFailed = false
                                withdrawing = entry
                            })
                        }
                    } }
                    Spacer(Modifier.height(12.dp))
                }
                if (matches.isNotEmpty() || maximum > 0 && (query.isBlank() || !quantityValid)) item {
                    SentriPanel { Column {
                        matches.forEachIndexed { index, piglet ->
                            if (index > 0) HorizontalDivider(Modifier.padding(horizontal = 14.dp), color = colors.rule)
                            val code = piglet.earTag?.takeIf(String::isNotBlank) ?: piglet.earNotch?.takeIf(String::isNotBlank)
                                ?: stringResource(R.string.inspection_no_tag)
                            Row(Modifier.fillMaxWidth().heightIn(min = 68.dp).toggleable(piglet in selected, enabled = !needsIdCheck, role = Role.Checkbox) { checked ->
                                selected = if (checked) selected + piglet else selected - piglet
                            }.padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                Checkbox(piglet in selected, onCheckedChange = null,
                                    colors = CheckboxDefaults.colors(checkedColor = Color(0xFF258048), checkmarkColor = colors.paper))
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Text(code, fontFamily = SentriType.mono, fontWeight = FontWeight.SemiBold, fontSize = 16.sp, color = colors.ink)
                                    piglet.earNotch?.takeIf { it.isNotBlank() && it != code }?.let {
                                        Text(stringResource(R.string.fr_piglet_notch, it), color = colors.muted, fontSize = 13.sp)
                                    }
                                }
                            }
                        }
                        if (maximum > 0 && (query.isBlank() || !quantityValid)) {
                            if (matches.isNotEmpty()) HorizontalDivider(color = colors.rule)
                            FarrowingUntaggedRow(maximum, quantity, quantityValid, { quantity = it }) {
                                focusManager.clearFocus()
                                keyboard?.hide()
                            }
                        }
                    } }
                } else item {
                    Text(stringResource(if (query.isNotBlank()) R.string.fr_no_piglet_match else R.string.fr_no_piglet_stock),
                        color = colors.muted, fontSize = 13.sp)
                }
            }
            HorizontalDivider(color = colors.line)
            Row(Modifier.fillMaxWidth().background(colors.paper).padding(18.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.fr_back), ::back, Modifier.weight(1f), primary = false, leadingIcon = "back")
                if (selectedCount > 0 || !quantityValid) SentriButton(
                    stringResource(if (receiving || sending) R.string.fr_foster_review_selection else R.string.fr_piglet_actions, selectedCount),
                    {
                        focusManager.clearFocus()
                        keyboard?.hide()
                        scanning = false
                        stage = when {
                            receiving -> "receive-review"
                            sending -> "send-review"
                            else -> "actions"
                        }
                    }, Modifier.weight(2f), enabled = quantityValid && !counterpartyMissing && !needsIdCheck,
                    leadingIcon = if (receiving || sending) null else "more")

            }
        }
    }

    if (openFoster) SentriPageNavigation(pickingSow,
        key = { if (it) "foster-picker" else "piglets" }, level = { if (it) 0 else 1 }, content = pageContent)
    else pageContent(false)

    withdrawing?.let { saved ->
        SentriSheet(stringResource(R.string.fr_piglet_disposition), stringResource(R.string.fr_back),
            stringResource(R.string.home_close), { withdrawing = null }, centeredTitle = true, dismissEnabled = !saving,
            footerContent = { dismiss ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    SentriButton(stringResource(R.string.fr_back), dismiss, Modifier.weight(1f), primary = false,
                        enabled = !saving, leadingIcon = "back")
                    SentriButton(stringResource(R.string.fr_disposition_withdraw), {
                        if (!saving && model != null) scope.launch {
                            saving = true
                            saveFailed = false
                            try { model.withdrawDisposition(saved); withdrawing = null }
                            catch (cancelled: CancellationException) { throw cancelled }
                            catch (_: Exception) { saveFailed = true }
                            finally { saving = false }
                        }
                    }, Modifier.weight(2f), enabled = !saving)
                }
            }) {
            Text(stringResource(R.string.fr_disposition_withdraw_question), color = colors.ink, fontSize = 16.sp)
            if (saveFailed) Text(stringResource(R.string.fr_disposition_failed), color = colors.red, fontSize = 13.sp)
        }
    }

    if (!openFoster && stage in setOf("actions", "sows", "pens", "send-review")) {
            SentriSheet(stringResource(R.string.fr_actions),
                stringResource(R.string.fr_back), stringResource(R.string.home_close),
                { stage = null }, centeredTitle = true) {
                SentriPanel { Column {
                    SentriRow(stringResource(R.string.fr_foster_piglets),
                        stringResource(R.string.fr_foster_destination_hint), "pig", {
                        fosterReceiving = false
                        stage = "sows"
                    })
                    HorizontalDivider(color = colors.rule)
                    SentriRow(stringResource(R.string.fr_move_piglets), stringResource(R.string.fr_move_destination_hint),
                        "transfer", if (penStock == null || knownPens.isNotEmpty()) ({
                            stage = if (knownPens.size > 1) "move-source" else "pens"
                        }) else null)
                } }
            }
    }
    SentriPageRoute(!openFoster && pickingSow, { stage = "actions" }, windowed = true) {
        pageContent(true)
    }
    when (stage) {
        "send-review", "receive-review" -> key(stage) {
            val receiving = stage == "receive-review"
            val other = if (receiving) source else targetRow
            SentriSheet(stringResource(if (receiving) R.string.fr_receive_piglets else R.string.fr_send_piglets), stringResource(R.string.fr_back),
                stringResource(R.string.home_close), { stage = if (receiving || openFoster) null else "sows" }, centeredTitle = true,
                dismissEnabled = !saving,
                footerContent = { dismiss ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        SentriButton(stringResource(R.string.fr_back), dismiss, Modifier.weight(1f),
                            primary = false, enabled = !saving, leadingIcon = "back")
                        if (model?.canSaveDisposition == true) SentriButton(stringResource(R.string.fr_disposition_save), {
                            val origin = source
                            val destination = if (receiving) row else targetRow
                            if (origin != null && destination != null && !saving) scope.launch {
                                saving = true
                                saveFailed = false
                                try {
                                    require(!destination.sowDied && !destination.localSowDied && !destination.abortionBlocksRecording &&
                                        destination.status in setOf(FarrowingRoomStatus.ACTIVE, FarrowingRoomStatus.DONE))
                                    model.saveDisposition(origin, chosen, untagged, FarrowingPigletDestination.Sow(
                                        destination.pig.id, requireNotNull(farrowingStockBaseline(destination))))
                                    resetSelection()
                                    stage = null
                                } catch (cancelled: CancellationException) { throw cancelled }
                                catch (_: Exception) { saveFailed = true }
                                finally { saving = false }
                            }
                        }, Modifier.weight(2f), enabled = !saving && selectedCount > 0 && quantityValid && other != null)
                    }
                }, headerContent = {
                    if (other != null) {
                        val pen = other.pig.location.penLocation?.let { stringResource(R.string.inspection_pen_code, farrowingPenLabel(it)) }
                        val place = listOfNotNull(farrowingCode(other), pen).joinToString(" · ")
                        Text(stringResource(if (receiving) R.string.fr_foster_from else R.string.fr_foster_to, place),
                            fontSize = 13.sp, color = colors.muted)
                    }
                }) {
                if (other != null) SentriPanel {
                    val identities = chosen.mapNotNull { it.earTag ?: it.earNotch }
                    val withoutId = if (untagged > 0) stringResource(R.string.fr_piglets_without_id, untagged) else null
                    SentriRow(stringResource(R.string.fr_piglets_selected, selectedCount),
                        (identities + listOfNotNull(withoutId)).joinToString(" · ").takeIf(String::isNotBlank), "pig", null)
                }
                if (saveFailed) Text(stringResource(R.string.fr_disposition_failed), color = colors.red, fontSize = 13.sp)
            }
        }
        "move-source" -> SentriSheet(stringResource(R.string.fr_ledger_from_pen), stringResource(R.string.fr_back),
            stringResource(R.string.home_close), { stage = "actions" }) {
            SentriPanel { Column {
                knownPens.forEach { pen ->
                    SentriRow(logicalPigletPen(pen), null, "pen", { selectedSourcePen = pen; stage = "pens" })
                }
            } }
        }
        "pens" -> SentriPageRoute(true, { stage = "actions" }, windowed = true) {
            com.sentri.nativeapp.home.MoveDestinationPage(moveUnits, row.pig.location.unitId,
                setOfNotNull(fromPen ?: row.pig.location.locationCode),
                stringResource(R.string.fr_piglets_selected, selectedCount),
                { id, cached -> model?.readRoster(id, cached)?.value }, { stage = "actions" },
            if (model?.canSaveDisposition == true && source != null && (penStock == null ||
                fromPen != null && chosen.all(withinPen) && untagged <= moveRows.count { it.label == null })) ({ unit, pen ->
                model.saveDisposition(source, chosen, untagged, FarrowingPigletDestination.Pen(unit, pen.id, requireNotNull(pen.code)), fromPen)
                resetSelection()
                stage = null
            }) else null, incoming = selectedCount)
        }
    }
}

@Composable internal fun FarrowingLookupField(value: String, onChange: (String) -> Unit, label: String,
    modifier: Modifier = Modifier, scanEnabled: Boolean = true, onScan: () -> Unit) {
    SentriLookupField(value, onChange, label, stringResource(R.string.fr_search_clear),
        stringResource(R.string.fr_scan), onScan, modifier, scanEnabled)
}

@Composable private fun FarrowingUntaggedRow(maximum: Int, value: String, valid: Boolean,
    onValue: (String) -> Unit, onDone: () -> Unit) {
    val c = SentriTheme.colors
    val label = stringResource(R.string.fr_choose_piglet_count)
    val bounds = stringResource(R.string.fr_piglet_quantity_range, maximum)
    val shape = RoundedCornerShape(SentriDimens.controlRadius)
    Column(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 8.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            val checked = valid && (value.toIntOrNull() ?: 0) > 0
            Checkbox(checked, { onValue(if (it) maximum.toString() else "") }, Modifier.size(24.dp)
                .semantics { contentDescription = label },
                colors = CheckboxDefaults.colors(checkedColor = Color(0xFF258048), checkmarkColor = c.paper))
            SentriIcon("tag-off", null, Modifier.size(18.dp), tint = c.muted)
            Text(stringResource(R.string.fr_piglets_without_id, maximum), Modifier.weight(1f),
                fontFamily = SentriType.sans, fontSize = 14.sp, color = c.ink)
            BasicTextField(value, { input -> if (input.length <= 10 && input.all { it in '0'..'9' }) onValue(input) },
                Modifier.width(56.dp).height(48.dp).testTag("farrowing-piglet-quantity")
                    .semantics { contentDescription = label; if (!valid) error(bounds) },
                singleLine = true, textStyle = TextStyle(fontFamily = SentriType.mono, fontSize = 16.sp,
                    color = c.ink, textAlign = TextAlign.Center),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { onDone() }),
                decorationBox = { inner ->
                    Box(Modifier.fillMaxSize().border(1.dp, if (valid) c.controlBorder else c.red, shape)
                        .padding(horizontal = 6.dp), contentAlignment = Alignment.Center) {
                        if (value.isEmpty()) Text(maximum.toString(), fontFamily = SentriType.mono, fontSize = 16.sp, color = c.muted)
                        inner()
                    }
                })
        }
        if (!valid) Text(bounds, Modifier.padding(top = 4.dp), color = c.red, fontSize = 12.sp)
    }
}

internal class FarrowingScannerPreview { var connected by mutableStateOf<Boolean?>(null) }

@Composable internal fun FarrowingRosterScanner(onStop: () -> Unit, noMatch: Int,
    modifier: Modifier = Modifier, batch: Boolean = false, scanPrompt: Int = R.string.fr_batch_scan_to_tick,
    onPreviewRead: (() -> Unit)? = null,
    previewConnection: () -> Boolean = { kotlin.random.Random.nextInt(100) < 80 },
    previewSession: FarrowingScannerPreview? = null, onRead: (String) -> Boolean) {
    val context = LocalContext.current
    val readView = LocalView.current
    val focus = remember { FocusRequester() }
    var devices by remember { mutableStateOf(emptyList<ScannerKeyboard>()) }
    var deviceId by remember { mutableStateOf<Int?>(null) }
    var miss by remember { mutableStateOf<String?>(null) }
    var adapter by remember { mutableStateOf<AndroidScannerInput?>(null) }
    val latestRead by rememberUpdatedState(onRead)
    val latestPreviewRead by rememberUpdatedState(onPreviewRead)
    val session = previewSession ?: remember { FarrowingScannerPreview() }
    val preview = com.sentri.nativeapp.BuildConfig.DEBUG && onPreviewRead != null && devices.isEmpty()
    LaunchedEffect(preview) {
        if (!preview || session.connected != null) return@LaunchedEffect
        kotlinx.coroutines.delay(2000)
        session.connected = previewConnection()
        if (session.connected == true) latestPreviewRead?.invoke()
    }
    DisposableEffect(context, readView) {
        val scanner = AndroidScannerInput(context, { devices = it }, { value ->
            readView.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
            miss = if (latestRead(value)) null else value
        }, { deviceId = null }, continuous = true)
        adapter = scanner
        onDispose { scanner.close() }
    }
    LaunchedEffect(adapter, devices, deviceId) {
        val id = deviceId?.takeIf { id -> devices.any { it.id == id } } ?: devices.singleOrNull()?.id
        val scanner = adapter ?: return@LaunchedEffect
        if (id == null) scanner.cancel()
        else try {
            scanner.start(id)
            focus.requestFocus()
        } catch (_: IllegalArgumentException) {
            // The chosen reader can disconnect between enumeration and start.
            scanner.cancel()
            scanner.refresh()
        }
    }
    val c = SentriTheme.colors
    val ready = if (preview) session.connected == true else devices.size == 1 || devices.any { it.id == deviceId }
    Column(modifier.fillMaxWidth().focusRequester(focus)
        .onPreviewKeyEvent { adapter?.dispatch(it.nativeKeyEvent) == true }.focusable()) {
        if (batch) {
            SentriLookupScanBar(ready,
                stringResource(if (ready) R.string.fr_batch_scanning else R.string.fr_batch_wait_reader),
                stringResource(if (ready) scanPrompt else R.string.fr_reader_connect),
                stringResource(R.string.fr_stop), onStop)
        } else {
            Text(stringResource(if (devices.isEmpty()) R.string.fr_reader_missing else R.string.fr_reader_hold), color = c.muted, fontSize = 13.sp)
            TextButton(onStop) { Text(stringResource(R.string.fr_stop), color = c.ink) }
        }
        if (devices.size > 1) devices.forEach { SentriRow(it.name, null, "scan", { deviceId = it.id }, selected = deviceId == it.id) }
        miss?.let { Text(stringResource(noMatch, it), color = c.amber, fontSize = 13.sp) }
    }
}
