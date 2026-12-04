package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.SentriPanel
import com.sentri.nativeapp.design.SentriRow
import com.sentri.nativeapp.design.SentriTheme
import com.sentri.nativeapp.production.LogicalPigletLocation

@Composable internal fun logicalPigletPen(location: String?): String =
    location?.takeIf(String::isNotBlank)?.let(::farrowingPenLabel) ?: stringResource(R.string.fr_no_pen)

@Composable internal fun FarrowingLogicalStockPanel(stock: List<LogicalPigletLocation>) {
    if (stock.isEmpty()) return
    SentriPanel { Column {
        stock.groupBy { it.locationCode }.forEach { (location, pigs) ->
            val ids = pigs.mapNotNull { it.label }
            val untagged = pigs.size - ids.size
            val subtitle = (ids + listOfNotNull(untagged.takeIf { it > 0 }?.let { stringResource(R.string.fr_piglets_without_id, it) }))
                .joinToString(" · ")
            SentriRow(logicalPigletPen(location), subtitle, "pen", null)
        }
    } }
}

@Composable internal fun FarrowingLedgerLogText(record: com.sentri.nativeapp.production.FarrowingLedgerRecord) {
    val move = record.move()
    val title = when (record.kind) {
        "MOVE" -> if (move == null) stringResource(R.string.fr_move_piglets) else
            "${logicalPigletPen(move.source)} → ${logicalPigletPen(move.target)}"
        "VISIT" -> stringResource(R.string.fr_recorded_births, record.bornAliveDelta, record.stillbornDelta + record.mummifiedDelta)
        "FINISH" -> stringResource(R.string.fr_finished_record)
        "DEATH" -> stringResource(R.string.fr_record_dead)
        "UNDO" -> stringResource(R.string.fr_undo)
        "RECONCILE" -> stringResource(R.string.fr_ledger_adjustment)
        "EXIT" -> stringResource(R.string.fr_ledger_outcome)
        else -> stringResource(R.string.fr_log)
    }
    val c = SentriTheme.colors
    Text(title, fontSize = 15.sp, color = if (record.reversed) c.muted else c.ink)
    if (move != null) {
        val tags = move.tags.filterNotNull()
        val untagged = move.total - tags.size
        val details = tags + listOfNotNull(untagged.takeIf { it > 0 }?.let { stringResource(R.string.fr_piglets_without_id, it) })
        if (details.isNotEmpty()) Text(details.joinToString(" · "), color = c.muted, fontSize = 12.sp)
    } else {
        val location = record.locationCode?.let { logicalPigletPen(it) }
        listOfNotNull(location, record.reason).takeIf { it.isNotEmpty() }?.let {
            Text(it.joinToString(" · "), color = c.muted, fontSize = 12.sp)
        }
    }
}
