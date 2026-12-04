package com.sentri.heatcheck.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.sentri.design.Look
import com.sentri.design.plainTap
import com.sentri.design.text
import com.sentri.heatcheck.R
import com.sentri.heatcheck.model.Answer
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.model.Spot

internal val EDGE = 10.dp
internal val FIND = 54.dp
internal val CARD = 108.dp
internal val HEADS = 42.dp
internal val TABS = 58.dp

internal fun inkOf(answer: Answer) = if (answer == Answer.InHeat) Look.doneInk else Look.signsInk
internal fun fillOf(answer: Answer) = if (answer == Answer.InHeat) Look.done else Look.signs

/** A place by its own name, wherever you are. */
@Composable internal fun placeName(check: HeatCheck, spot: Spot): String {
    val p = check.rooms.getValue(spot.room).place(spot.place)
    return if (spot.stall == null) p.label else stringResource(R.string.pen_stall, p.label, spot.stall)
}

@Composable internal fun spotName(check: HeatCheck, spot: Spot): String {
    val p = check.rooms.getValue(spot.room).place(spot.place)
    if (spot.room != check.roomId) return "${check.rooms.getValue(spot.room).name}, ${p.label}"
    return if (spot.stall == null) p.label
    else if (check.penOpen == p && spot.room == check.roomId) stringResource(R.string.stall_n, spot.stall)
    else stringResource(R.string.pen_stall, p.label, spot.stall)
}

/**
 * What is left to check, beside what it counts. It only tells, so it is never a key: raised keys are places
 * and sows you tap.
 */
@Composable
internal fun Left(n: Int, modifier: Modifier = Modifier) =
    Text("$n", modifier, style = text(17.0, 600, Look.todoInk2))

/** One sow as a key: the loose list, search and lists of sows. */
@Composable
internal fun SowKey(
    words: Words,
    check: HeatCheck,
    sow: Sow,
    corner: String?,
    on: Boolean,
    modifier: Modifier,
    onClick: () -> Unit,
) = Box(
    modifier
        .height(64.dp)
        .semantics { contentDescription = "${sow.tag} ${sow.status}" }
        .plainTap(onClick)
        .drawBehind { sowKey(words, check, sow, corner, on) }
)

/** Three keys to a row. */
@Composable
internal fun SowRow(
    words: Words,
    check: HeatCheck,
    sows: List<Sow>,
    corner: (Sow) -> String?,
    onClick: (Sow) -> Unit,
) = Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp)) {
    sows.forEach { g -> SowKey(words, check, g, corner(g), false, Modifier.weight(1f)) { onClick(g) } }
    repeat(3 - sows.size) { Box(Modifier.weight(1f)) }
}
