package com.sentri.nativeapp.farrowing

import android.net.Uri
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.homeMillis
import com.sentri.nativeapp.network.FarmTimezone
import com.sentri.nativeapp.offline.CommandStatus
import com.sentri.nativeapp.production.FarrowingRecord
import kotlinx.coroutines.launch
import java.text.DateFormat
import java.util.Date
import java.util.TimeZone

private data class FarrowingLogLine(val at: Long?, val visit: PendingFarrowingVisit? = null,
    val legacy: FarrowingRecord? = null, val beforeCorrection: FarrowingVisitDraft? = null,
    val action: FarrowingLocalLogEntry? = null,
    val ledger: com.sentri.nativeapp.production.FarrowingLedgerRecord? = null, val audit: FarrowingSowAudit? = null)

@Composable internal fun FarrowingLog(row: FarrowingRoomRow, visits: List<PendingFarrowingVisit>, legacy: List<FarrowingRecord>,
    undoable: PendingFarrowingVisit?, undoFailed: Boolean, timezone: String?, onUndo: (PendingFarrowingVisit) -> Unit,
    photosForVisit: (FarrowingVisitInput) -> List<Uri>,
    actions: List<FarrowingLocalLogEntry> = emptyList(), allRows: List<FarrowingRoomRow> = listOf(row),
    photosForAction: (com.sentri.nativeapp.offline.CommandInput) -> List<Uri> = { emptyList() },
    onLedgerUndo: (suspend (String) -> Unit)? = null, audit: List<FarrowingSowAudit> = emptyList(),
    operators: Map<String, String> = emptyMap()) {
    val c = SentriTheme.colors
    val locale = LocalConfiguration.current.locales[0]
    var ledgerConfirm by remember { mutableStateOf<String?>(null) }
    var ledgerFailed by remember { mutableStateOf(false) }
    var ledgerBusy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    var confirm by remember { mutableStateOf<PendingFarrowingVisit?>(null) }
    var viewingPhoto by remember { mutableStateOf<Uri?>(null) }
    val formatters = remember(locale, timezone) {
        val zone = FarmTimezone.zone(timezone) ?: TimeZone.getDefault()
        DateFormat.getDateInstance(DateFormat.MEDIUM, locale).apply { timeZone = zone } to
            DateFormat.getTimeInstance(DateFormat.SHORT, locale).apply { timeZone = zone }
    }
    val sowNames = remember(allRows) { allRows.associate { it.pig.id to (it.pig.earTag?.takeIf(String::isNotBlank)
        ?: it.pig.earNotch?.takeIf(String::isNotBlank)).orEmpty() }.filterValues(String::isNotBlank) }
    val server = row.pig.result?.ledgerRead?.records.orEmpty()
    val groups = remember(row.pig.id, visits, legacy, server, actions, audit, formatters) {
        val replaced = visits.mapNotNullTo(hashSetOf()) { it.input.replacesVisit }
        val visitsById = visits.associateBy { it.id }
        val visible = visits.filterNot { it.id in replaced || (it.status == CommandStatus.SYNCED && row.pig.result?.ledgerRead != null) }.map { visit ->
            var version = visit
            var previous = version.input.replacesVisit?.let(visitsById::get)
            // An unchanged save keeps the time and correction history of the visible event.
            while (previous != null &&
                version.input.counts == previous.input.counts && version.input.photos == previous.input.photos) {
                version = previous
                previous = version.input.replacesVisit?.let(visitsById::get)
            }
            FarrowingLogLine(version.at, visit = visit, beforeCorrection = previous?.input?.counts)
        }
        (visible + farrowingUnmatchedLocalLog(row.pig.id, actions, audit).map { FarrowingLogLine(it.at, action = it) } +
            audit.map { FarrowingLogLine(it.valueAt, audit = it) } + legacy.map { FarrowingLogLine(homeMillis(it.submittedAt), legacy = it) } +
            server.map { FarrowingLogLine(homeMillis(it.occurredAt), ledger = it) })
            .sortedByDescending { it.at ?: Long.MIN_VALUE }.groupBy { line -> line.at?.let { formatters.first.format(Date(it)) } }
    }
    if (undoFailed) Text(stringResource(R.string.fr_undo_failed), fontSize = 13.sp, color = c.red)
    if (groups.isEmpty()) SentriPanel {
        Text(stringResource(R.string.fr_no_history), Modifier.fillMaxWidth().padding(18.dp), color = c.muted)
    }
    groups.forEach { (day, lines) ->
        SentriPanel { Column(Modifier.fillMaxWidth().padding(16.dp)) {
            Text(day ?: stringResource(R.string.fr_log_earlier), fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = c.ink)
            Spacer(Modifier.height(8.dp))
            lines.forEachIndexed { index, line ->
                val visit = line.visit
                val action = line.action
                val status = visit?.status ?: action?.status
                val withdrawn = status == CommandStatus.CANCELLED || line.ledger?.reversed == true
                Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min)) {
                    Canvas(Modifier.width(19.dp).fillMaxHeight()) {
                        val x = 5.dp.toPx()
                        val y = 17.dp.toPx()
                        drawLine(c.line, Offset(x, if (index == 0) y else 0f),
                            Offset(x, if (index == lines.lastIndex) y else size.height), 1.dp.toPx())
                        drawCircle(if (withdrawn) c.handle else c.green, 3.dp.toPx(), Offset(x, y))
                    }
                    Column(Modifier.weight(1f).padding(vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        if (line.beforeCorrection != null) Text(stringResource(R.string.fr_visit_corrected), fontSize = 12.sp, color = c.amber)
                        if (visit?.input?.afterFinish == true) Text(stringResource(R.string.fr_record_dead), fontSize = 12.sp, color = c.muted)
                        val actionText = action?.let { farrowingLocalLogText(it, row.pig.id, sowNames) }
                        val auditText = line.audit?.let { farrowingAuditText(it, row.pig.id) }
                        val label = if (visit != null) visitSummary(visit.input.counts) else actionText?.first ?: auditText?.first
                            ?: line.legacy?.let { stringResource(R.string.fr_recorded_births, it.aliveCount, it.deadCount) }.orEmpty()
                        if (line.ledger != null) FarrowingLedgerLogText(line.ledger)
                        else Text(label, fontSize = 15.sp, fontWeight = FontWeight.Medium, color = if (withdrawn) c.muted else c.ink)
                        (actionText?.second ?: auditText?.second)?.let { Text(it, fontSize = 13.sp, color = c.muted) }
                        line.beforeCorrection?.let { Text(stringResource(R.string.fr_visit_was, visitSummary(it)),
                            fontSize = 12.sp, color = c.muted) }
                        val stamp = line.at?.let { formatters.second.format(Date(it)) }
                        val withdrawnStamp = (visit?.withdrawnAt ?: action?.withdrawnAt)?.let { formatters.second.format(Date(it)) }
                        val statusText = if (withdrawn) farrowingLogStatus(status, withdrawnStamp) else null
                        val operator = line.audit?.operator ?: (line.ledger?.operatorId ?: line.legacy?.operatorId)?.let(operators::get)
                        val meta = listOfNotNull(stamp, operator, statusText).joinToString(" · ")
                        if (meta.isNotBlank()) Text(meta, fontSize = 12.sp, color = c.muted)
                        val ledgerPhotos = line.ledger?.let { ledger ->
                            runCatching { org.json.JSONArray(ledger.photos.encoded).objects().mapNotNull { it.auditText("url") } }.getOrDefault(emptyList())
                        }.orEmpty()
                        MortalityPhotoStrip(farrowingRemotePhotos(ledgerPhotos + line.audit?.deathPhotos.orEmpty()), { viewingPhoto = it })
                        if (visit?.input?.photos != null) {
                            MortalityPhotoStrip(photosForVisit(visit.input), { viewingPhoto = it })
                        }
                        if (action != null) {
                            val photos = photosForAction(action.input)
                            if (photos.isNotEmpty()) MortalityPhotoStrip(photos, { viewingPhoto = it })
                        }
                    }
                    val serverRecord = line.ledger?.id
                    if (onLedgerUndo != null && serverRecord != null && serverRecord == row.pig.result?.ledgerRead?.undoableId)
                        TextButton({ ledgerFailed = false; ledgerConfirm = serverRecord }) {
                            Text(stringResource(R.string.fr_undo), fontSize = 12.sp, color = c.ink)
                        }
                    if (visit != null && visit == undoable) TextButton({ confirm = visit }) {
                        Text(stringResource(R.string.fr_undo), fontSize = 12.sp, color = c.ink)
                    }
                }
            }
        } }
    }
    ledgerConfirm?.let { id ->
        SentriSheet(stringResource(R.string.fr_undo), stringResource(R.string.fr_back), stringResource(R.string.home_close),
            { ledgerConfirm = null }, dismissEnabled = !ledgerBusy) {
            SentriButton(stringResource(R.string.fr_undo), {
                if (!ledgerBusy) scope.launch {
                    ledgerBusy = true
                    try { onLedgerUndo?.invoke(id); ledgerConfirm = null }
                    catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
                    catch (_: Exception) { ledgerFailed = true }
                    finally { ledgerBusy = false }
                }
            }, Modifier.fillMaxWidth(), enabled = !ledgerBusy)
            if (ledgerFailed) Text(stringResource(R.string.fr_ledger_action_failed), color = c.red)
        }
    }
    if (legacy.isNotEmpty()) Text(stringResource(R.string.fr_legacy_log_note), fontSize = 12.sp, color = c.muted)
    viewingPhoto?.let { uri -> FarrowingPhotoPreview(uri) { viewingPhoto = null } }

    confirm?.takeIf { it == undoable }?.let { visit ->
        SentriSheet(stringResource(R.string.fr_undo_question), stringResource(R.string.fr_back),
            stringResource(R.string.home_close), { confirm = null }, centeredTitle = true, compactHeader = true,
            footerContent = { back -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.fr_back), back, Modifier.weight(1f), primary = false, leadingIcon = "back", maxLines = 1)
                SentriButton(stringResource(R.string.fr_undo), { confirm = null; onUndo(visit) }, Modifier.weight(1f), maxLines = 1)
            } }) {
            Box(Modifier.testTag("farrowing-undo-sheet")) { FarrowingUndoFigures(row, visits, visit) }
        }
    }
}

@Composable private fun visitSummary(counts: FarrowingVisitDraft): String {
    val words = mutableListOf<String>()
    if (counts.bornAlive > 0) words += stringResource(R.string.fr_draft_births, counts.bornAlive)
    FarrowingDeathCause.entries.forEach { cause ->
        val value = counts.deaths.value(cause)
        if (value > 0) words += stringResource(R.string.fr_log_count_cause, value, stringResource(farrowingDeathLabel(cause)))
    }
    return words.joinToString(" · ")
}

@Composable private fun FarrowingUndoFigures(row: FarrowingRoomRow, visits: List<PendingFarrowingVisit>,
    undo: PendingFarrowingVisit) {
    val c = SentriTheme.colors
    val pending = visits.filter { it.status == CommandStatus.QUEUED }
    val before = remember(row, pending) { localFarrowingLitter(row, pending) }
    val after = remember(row, pending, undo) { localFarrowingLitter(row, pending.filterNot { it.id == undo.id }) }
    val figures = if (before != null && after != null) {
        listOf(Triple(R.string.fr_alive_now, before.alive, after.alive),
            Triple(R.string.fr_died_after, before.deaths.diedAfterBirth, after.deaths.diedAfterBirth),
            Triple(R.string.fr_born_dead, before.deaths.bornDead, after.deaths.bornDead),
            Triple(R.string.fr_born, before.born, after.born)).filter { it.second != it.third }
            .map { (label, old, new) -> label to stringResource(R.string.fr_undo_figure, old, new) }
    } else {
        val change = undo.input.counts
        listOf(R.string.fr_recorded_alive to change.bornAlive, R.string.fr_died_after to change.deaths.diedAfterBirth,
            R.string.fr_born_dead to change.deaths.bornDead).filter { it.second > 0 }
            .map { (label, count) -> label to stringResource(R.string.fr_undo_remove_count, count) }
    }
    SentriPanel {
        Column(Modifier.fillMaxWidth().padding(horizontal = 14.dp)) {
            figures.forEachIndexed { index, (label, value) ->
                if (index > 0) androidx.compose.material3.HorizontalDivider(color = c.rule)
                Row(Modifier.fillMaxWidth().padding(vertical = 12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(stringResource(label), Modifier.weight(1f), color = c.muted, fontSize = 13.sp)
                    Text(value, fontFamily = SentriType.mono, color = c.ink, fontSize = 14.sp)
                }
            }
        }
    }
}

@Composable private fun farrowingAuditText(event: FarrowingSowAudit, pig: String): Pair<String, String?> {
    fun detail(value: String?) = listOfNotNull(value, event.note).joinToString(" · ").takeIf(String::isNotBlank)
    return when (event.kind) {
        "PigPropertyUpdated" -> stringResource(R.string.fr_note_updated) to event.note
        "PigsWeightRecorded" -> stringResource(R.string.inspection_verify_weight) to detail(event.weight(pig)?.let { "${it.toPlainString()} kg" })
        "PigTemperatureRecorded" -> stringResource(R.string.inspection_verify_temperature) to detail(event.temperature?.let {
            val unit = when (event.unit) { "Celsius" -> "°C"; "Fahrenheit" -> "°F"; else -> "" }
            listOf(it.toPlainString(), unit).filter(String::isNotBlank).joinToString(" ")
        })
        else -> {
            val raw = event.data.auditText("reason")
            val cause = FarrowingSowDeathCause.entries.firstOrNull { it.name == raw?.substringBefore(": ") }
            val label = cause?.let { stringResource(it.label()) }
            stringResource(R.string.fr_sow_death_record) to (if (label == null) raw else
                listOfNotNull(label, raw?.substringAfter(": ", "")?.takeIf(String::isNotBlank)).joinToString(" · "))
        }
    }
}
