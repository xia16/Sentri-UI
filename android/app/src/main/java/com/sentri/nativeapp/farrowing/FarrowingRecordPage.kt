package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.homeMillis
import com.sentri.nativeapp.network.FarmTimezone
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal enum class FarrowingRecordMode { DETAILS, LOG, DEATHS }

/** Confirmed facts only; editing drafts are not spliced into the historical record. */
@Composable internal fun FarrowingRecordPage(row: FarrowingRoomRow, allRows: List<FarrowingRoomRow>, mode: FarrowingRecordMode,
    timezone: String?, onBack: () -> Unit, onLog: () -> Unit = {}, onDeaths: () -> Unit = {},
    pending: List<PendingFarrowingVisit> = emptyList(), visits: List<PendingFarrowingVisit> = pending,
    undoable: PendingFarrowingVisit? = null, undoFailed: Boolean = false, onUndo: (PendingFarrowingVisit) -> Unit = {},
    photosForVisit: (FarrowingVisitInput) -> List<android.net.Uri> = { emptyList() },
    readHistory: (suspend (Boolean) -> com.sentri.nativeapp.pigs.CachedResult<com.sentri.nativeapp.production.FarrowingHistory>)? = null,
    localActions: List<FarrowingLocalLogEntry> = emptyList(),
    photosForAction: (com.sentri.nativeapp.offline.CommandInput) -> List<android.net.Uri> = { emptyList() },
    onLedgerUndo: (suspend (String) -> Unit)? = null, model: FarrowingTaskViewModel? = null, historicalTarget: java.math.BigDecimal? = null) {
    val c = SentriTheme.colors
    val localFinish = remember(row.pig.id, localActions) {
        localActions.filter { it.input is FarrowingFinishInput && it.input.pigId == row.pig.id &&
            it.status !in setOf(com.sentri.nativeapp.offline.CommandStatus.CANCELLED,
                com.sentri.nativeapp.offline.CommandStatus.SYNCED) }.singleOrNull()
    }
    val local = remember(row, pending) { row.localRecording?.totals ?: localFarrowingLitter(row, pending) }
    val facts = remember(row, local) { FarrowingLitterReadout.from(row, local) }
    val locale = LocalConfiguration.current.locales[0]
    val records = remember(row.pig.result) { row.pig.result?.records.orEmpty().sortedByDescending { homeMillis(it.submittedAt) ?: Long.MIN_VALUE } }
    val ledger = row.pig.result?.ledgerRead
    val audit by key(row.pig.id, mode) { produceState<List<FarrowingSowAudit>>(emptyList(), localActions) {
        if (mode == FarrowingRecordMode.LOG && model != null) {
            for (cacheOnly in listOf(true, false)) {
                try { value = model.readSowAudit(row.pig.id, cacheOnly) }
                catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
                catch (_: Exception) { /* Keep the on-device log and any cached server history. */ }
            }
        }
    } }
    val operators by key(row.pig.id, mode) { produceState<Map<String, String>>(emptyMap(), ledger, records) {
        if (mode == FarrowingRecordMode.LOG && model != null) {
            val ids = (ledger?.records.orEmpty().mapNotNull { it.operatorId } + records.mapNotNull { it.operatorId }).toSet()
            try { if (ids.isNotEmpty()) value = model.readLogOperators(ids) }
            catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled }
            catch (_: Exception) { /* Some historical operators no longer have a visible name. */ }
        }
    } }
    val productionLog = row.status == FarrowingRoomStatus.LEFT || localActions.any { it.input is FarrowingSowDispositionInput &&
        it.input.kind == FarrowingSowDispositionKind.REMOVE_FROM_BATCH && it.status != com.sentri.nativeapp.offline.CommandStatus.CANCELLED }
    val stamps by produceState<Map<Int, String>>(emptyMap(), records, locale, timezone) {
        value = withContext(Dispatchers.Default) {
            val formatter = java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT, java.text.DateFormat.SHORT, locale)
            formatter.timeZone = FarmTimezone.zone(timezone) ?: java.util.TimeZone.getDefault()
            records.mapNotNull { r -> homeMillis(r.submittedAt)?.let { r.id to formatter.format(java.util.Date(it)) } }.toMap()
        }
    }
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().testTag("farrowing-record-${mode.name.lowercase()}")) {
        Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
            SentriIconButton("back", stringResource(R.string.fr_back), onBack)
            Column(Modifier.padding(start = 12.dp)) {
                Text(stringResource(when (mode) { FarrowingRecordMode.LOG -> if (productionLog) R.string.fr_production_log else R.string.fr_log; FarrowingRecordMode.DEATHS -> R.string.fr_death_breakdown; else -> R.string.fr_details }), fontSize = 20.sp, fontFamily = SentriType.sans)
            }
        }
        SentriScrollColumn(Modifier.weight(1f), contentPadding = PaddingValues(18.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
            when (mode) {
                FarrowingRecordMode.LOG -> item("log") {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        FarrowingLog(row, visits, records, undoable, undoFailed, timezone, onUndo, photosForVisit,
                            localActions, allRows, photosForAction, onLedgerUndo, audit, operators)
                    }
                }
                FarrowingRecordMode.DEATHS -> {
                    item { SentriPanel { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        if (local != null) {
                            FarrowingDeathCause.entries.forEach { cause ->
                                val count = local.deaths.value(cause)
                                if (count > 0) RecordFact(stringResource(farrowingDeathLabel(cause)), count.toString())
                            }
                            RecordFact(stringResource(R.string.fr_dead_total), local.deaths.total.toString())
                        } else {
                            listOf(com.sentri.nativeapp.production.FarrowingPigletType.STILLBORN to R.string.fr_dead_stillborn,
                                com.sentri.nativeapp.production.FarrowingPigletType.MUMMY to R.string.fr_dead_mummified,
                                com.sentri.nativeapp.production.FarrowingPigletType.OTHER to R.string.fr_dead_other).forEach { (type, name) ->
                                val result = row.pig.result
                                val value = result?.ledger?.let { facts -> when (type) {
                                    com.sentri.nativeapp.production.FarrowingPigletType.STILLBORN -> facts.stillborn
                                    com.sentri.nativeapp.production.FarrowingPigletType.MUMMY -> facts.mummified
                                    else -> null
                                } } ?: result?.counts?.firstOrNull { it.type == type }?.count
                                RecordFact(stringResource(name), value?.toString() ?: "—")
                            }
                            if (row.pig.result?.ledger == null)
                                Text(stringResource(R.string.fr_old_data), color = c.muted, fontSize = 12.sp)
                        }
                    } } }
                }
                FarrowingRecordMode.DETAILS -> {
                    item { SentriPanel { SentriRow(stringResource(R.string.fr_log),
                        records.firstOrNull()?.let { stamps[it.id] }, "history", onLog) } }
                    item {
                        SentriSectionHeading(stringResource(R.string.fr_this_litter), icon = "pig",
                            meta = facts.born?.let { stringResource(R.string.fr_litter_born, it) })
                    }
                    item {
                        SentriPanel {
                            Column {
                                FarrowingLitterBreakdown(facts)
                                if (row.finishedLitter || localFinish != null) {
                                    HorizontalDivider(color = c.rule, modifier = Modifier.padding(horizontal = 18.dp))
                                    Box(Modifier.padding(horizontal = 18.dp)) {
                                        FarrowingFinishFacts((localFinish?.input as? FarrowingFinishInput)?.details, row)
                                    }
                                }
                            }
                        }
                    }
                    if (row.finishedLitter || localFinish != null) {
                        item("batch-comparison") { FarrowingBatchComparison(facts, allRows) }
                        item("litter-history") { FarrowingSelfHistory(row, facts, readHistory, historicalTarget) }
                    }
                }
            }
        }
    }
}
@Composable private fun FarrowingDeathSummary(deaths: FarrowingDeaths, bornDead: Boolean): String? =
    FarrowingDeathCause.entries.filter { it.bornDead == bornDead && deaths.value(it) > 0 }
        .map { "${deaths.value(it)} ${stringResource(farrowingDeathLabel(it))}" }
        .joinToString(" · ").takeIf(String::isNotBlank)

@Composable private fun FarrowingFinishFacts(details: FarrowingFinishDetails?, row: FarrowingRoomRow) {
    val c = SentriTheme.colors
    Column(Modifier.fillMaxWidth().padding(vertical = 12.dp).testTag("farrowing-at-finish"),
        verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(stringResource(R.string.fr_at_finish), Modifier.weight(1f), fontSize = 12.sp, color = c.muted)

        }
        val ledger = row.pig.result?.ledger
        val assisted = details?.assisted ?: ledger?.assisted
        val facts = listOf(
            Triple(R.string.fr_weak, (details?.weak ?: ledger?.weak ?: row.pig.result?.counts?.firstOrNull { it.type == com.sentri.nativeapp.production.FarrowingPigletType.WEAK }?.count)?.toString(), "weak"),
            Triple(R.string.fr_deformed, (details?.deformed ?: ledger?.deformed ?: row.pig.result?.counts?.firstOrNull { it.type == com.sentri.nativeapp.production.FarrowingPigletType.MALFORMED }?.count)?.toString(), "deformed"),
            Triple(R.string.fr_assisted, assisted?.let { stringResource(if (it) R.string.fr_yes else R.string.fr_no) }, "assisted"),
            Triple(R.string.fr_litter_weight_short, (details?.litterWeightKg ?: ledger?.weightKg)?.let { "${it.toPlainString()} kg" }, "weight"))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            facts.forEach { (label, value, tag) ->
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(stringResource(label), fontSize = 12.sp, fontWeight = FontWeight.SemiBold,
                        color = c.inkSecondary, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                    Text(value ?: if (tag == "assisted") stringResource(R.string.fr_no_record) else "—",
                        Modifier.testTag("farrowing-finish-fact-$tag"),
                        fontFamily = if (tag == "assisted") SentriType.sans else SentriType.mono,
                        fontSize = if (tag == "assisted") 12.sp else 15.sp, lineHeight = 17.sp, color = c.ink,
                        maxLines = if (tag == "assisted") 2 else 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                }
            }
        }
    }
}

@Composable private fun RecordFact(label: String, value: String, marker: Color? = null, detail: String? = null) {
    Row(Modifier.fillMaxWidth().heightIn(min = 38.dp), horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically) {
        if (marker != null) Box(Modifier.size(7.dp).background(marker, RoundedCornerShape(2.dp)))
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(label, color = SentriTheme.colors.ink, fontSize = 13.sp)
            detail?.let { Text(it, color = SentriTheme.colors.muted, fontSize = 11.sp) }
        }
        Text(value, fontFamily = SentriType.mono, fontSize = 16.sp)
    }
}
