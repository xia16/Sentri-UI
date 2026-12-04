package com.sentri.heatcheck.examples

import android.widget.Toast as Passing
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.design.Drawer
import com.sentri.design.Look
import com.sentri.design.Mono
import com.sentri.design.text
import com.sentri.heatcheck.model.Ahead
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.model.Spot
import com.sentri.heatcheck.model.shortTag

/** Stands in for Actions, which is a feature of its own. */
@Composable
fun ExampleActions(sow: Sow, onClose: () -> Unit) = Drawer(sow.tag, onClose) { close ->
    val context = LocalContext.current
    val not = stringResource(R.string.not_in_trial)
    listOf(R.string.move, R.string.treat, R.string.note, R.string.death).chunked(2).forEach { r ->
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            r.forEach { n ->
                Box(
                    Modifier
                        .weight(1f)
                        .height(64.dp)
                        .clip(RoundedCornerShape(15.dp))
                        .background(Look.still)
                        .clickable { close { Passing.makeText(context, not, Passing.LENGTH_SHORT).show() } }
                        .padding(horizontal = 16.dp),
                    Alignment.CenterStart,
                ) { Text(stringResource(n), style = text(17.0, 600)) }
            }
        }
    }
}

/** Stands in for the tag reader: pick the tag it would read. */
@Composable
fun ExampleScanner(check: HeatCheck, onClose: () -> Unit, onScan: (String) -> Unit) = Drawer(
    stringResource(R.string.trial_scan),
    onClose,
) { close ->
    val tags = remember(check) { samples(check) }
    tags.forEach { (what, id) ->
        Row(
            Modifier
                .fillMaxWidth()
                .height(50.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(Look.still)
                .clickable { close { onScan(id) } }
                .padding(horizontal = 14.dp),
            Arrangement.spacedBy(14.dp),
            Alignment.CenterVertically,
        ) {
            Text(shortTag(id), style = text(18.0, 500, family = Mono))
            Text(stringResource(what), style = text(15.5, 400, Look.quietInk))
        }
    }
}

private fun samples(check: HeatCheck): List<Pair<Int, String>> {
    val here = check.here
    val pen = check.penOpen
    val inRoom = check.where.filter { it.value.room == check.roomId }
    fun stall(spot: Spot) = check.sow(spot) != null
    fun due(ids: Collection<String>) =
        ids.sorted().let { l -> l.firstOrNull { check.isDue(check.sows.getValue(it)) } ?: l.firstOrNull() }
    val next = (check.ahead as? Ahead.To)?.spot?.takeIf { !check.loose && stall(it) }
    return listOfNotNull(
        (if (check.loose) null else check.sow)?.let { R.string.t_here to it.id },
        next?.let { R.string.t_next to check.sow(it)!!.id },
        (
            check.at?.let { at ->
                check.room.strip(at).side(at).let { r ->
                    listOf(3, 4, 5, -3, -4, -5).firstNotNullOfOrNull { d ->
                        r.getOrNull(r.indexOf(at) + d)?.let(check::sow)?.id
                    }
                }
            } ?: due(inRoom.filter { it.value != next && stall(it.value) }.keys)
        )?.let { R.string.t_stall to it },
        pen?.let { p -> due(inRoom.filter { it.value == check.room.spot(p) }.keys.sorted().drop(7)) }?.let {
            R.string.t_loose to it
        },
        due(inRoom.filter { !stall(it.value) && it.value.place != pen?.code }.keys)?.let {
            R.string.t_pen to it
        },
        due(check.where.filter { it.value.room != check.roomId }.keys)?.let { R.string.t_room to it },
        check.notFound.firstOrNull()?.let { R.string.t_lost to it },
        check.gone.keys.firstOrNull()?.let { R.string.t_sold to it },
        R.string.t_unknown to "098317",
    ).map { (what, id) -> what to (check.sows[id]?.earTag ?: id) }
}
