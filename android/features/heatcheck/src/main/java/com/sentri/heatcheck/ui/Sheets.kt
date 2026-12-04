package com.sentri.heatcheck.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.sentri.design.Drawer
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.Look
import com.sentri.design.Mono
import com.sentri.design.SquareButton
import com.sentri.design.bar
import com.sentri.design.plainTap
import com.sentri.design.text
import com.sentri.heatcheck.R
import com.sentri.heatcheck.model.Answer
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.model.Spot
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

// What opens over the room: search, and the short lists.

internal enum class Over { Search, Scan, Rooms, Missing, Finish }

@Composable
private fun Line(onClick: () -> Unit, content: @Composable RowScope.() -> Unit) = Row(
    Modifier
        .fillMaxWidth()
        .height(60.dp)
        .clip(RoundedCornerShape(15.dp))
        .background(Look.still)
        .clickable(onClick = onClick)
        .padding(horizontal = 16.dp),
    Arrangement.spacedBy(10.dp),
    Alignment.CenterVertically,
    content = content,
)

@Composable
internal fun Rooms(check: HeatCheck, onClose: () -> Unit, onPick: (String) -> Unit) = Drawer(
    stringResource(R.string.heat_check),
    onClose,
) { close ->
    check.rooms.values.forEach { b ->
        Line({ close { if (b.id != check.roomId) onPick(b.id) } }) {
            val n = check.due(b)
            Text(b.name, Modifier.weight(1f), style = text(17.0, if (b.id == check.roomId) 700 else 500))
            if (n > 0) Left(n) else Icon(Ico.Tick, 20.dp, Look.doneInk, 3f)
        }
    }
}

/** Sows pushed out of a stall, or not in it. Tap one to see where she was last. */
@Composable
internal fun Missing(
    s: HeatCheck,
    words: Words,
    onClose: () -> Unit,
    onVisit: (Spot) -> Unit,
) = Drawer(stringResource(R.string.not_found, s.notFound.size), onClose) { close ->
    s.notFound.map { s.sows.getValue(it) }.chunked(3).forEach { row ->
        SowRow(
            words,
            s,
            row,
            { g -> s.lastSeen[g.id]?.let { s.rooms.getValue(it.room).place(it.place).label } },
        ) { g -> s.lastSeen[g.id]?.let { close { onVisit(it) } } }
    }
}

@Composable
internal fun Finish(check: HeatCheck, onClose: () -> Unit, onLeave: () -> Unit) = Drawer(
    stringResource(R.string.heat_check),
    onClose,
) { close ->
    Row(Modifier.height(96.dp), Arrangement.spacedBy(8.dp)) {
        listOf(Answer.InHeat, Answer.Signs).forEach { a ->
            Column(
                Modifier
                    .weight(1f)
                    .fillMaxHeight()
                    .clip(RoundedCornerShape(18.dp))
                    .background(fillOf(a)),
                Arrangement.Center,
                Alignment.CenterHorizontally,
            ) {
                Text(
                    "${check.rooms.values.sumOf { check.count(it, a) }}",
                    style = text(32.0, 700, inkOf(a)),
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Ico.Heat, 16.dp, inkOf(a), 2.2f, fill = a == Answer.InHeat)
                    Text(
                        stringResource(if (a == Answer.InHeat) R.string.in_heat else R.string.signs),
                        style = text(15.0, 600, inkOf(a)),
                    )
                }
            }
        }
    }
    if (check.notFound.isNotEmpty()) Row(
        Modifier.height(44.dp).padding(start = 6.dp),
        Arrangement.spacedBy(9.dp),
        Alignment.CenterVertically,
    ) {
        Icon(Ico.Missing, 20.dp, Look.quietInk)
        Text(stringResource(R.string.to_recount, check.notFound.size), style = text(15.0, 500, Look.quietInk))
    }
    Box(
        Modifier
            .fillMaxWidth()
            .height(60.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(Look.done)
            .clickable { close(onLeave) },
        Alignment.Center,
    ) { Text(stringResource(R.string.finish), style = text(18.0, 600, Look.doneInk)) }
}

/** Any ear tag, or a pen by its number. The results sit right above the keyboard, this room's nearest. */
@Composable
internal fun Search(
    check: HeatCheck,
    words: Words,
    top: Dp,
    rest: () -> Float,
    onClose: () -> Unit,
    onScan: () -> Unit,
    onPlace: (Spot) -> Unit,
    onPick: (Sow) -> Unit,
) {
    var tag by remember { mutableStateOf("") }
    val focus = remember { FocusRequester() }
    val label = { g: Sow -> check.where[g.id]?.let { check.rooms.getValue(it.room).place(it.place).label } }
    val found = if (tag.isEmpty()) emptyList() else matches(check, tag)
    val pen = if (check.loose) check.room.spot(check.penOpen!!) else null
    val groups = found.groupBy { g ->
        val w = check.where[g.id]
        if (w != null && w == pen) -1
        else check.rooms.values.indexOfFirst { it.id == w?.room }.let {
            if (w?.room == check.roomId) 0 else it + 1
        }
    }
        .toSortedMap().entries
        .take(3)
    val places = tag.trimStart('0')
        .toIntOrNull()
        ?.let { n -> check.room.places.filter { it.code.drop(1) == "$n" } }
        .orEmpty()
        .take(4)
    // the bar rises with the keyboard and goes back down with it; the room stays in sight until there is
    // something to show
    val keys = LocalSoftwareKeyboardController.current
    val ime = WindowInsets.ime
    val density = LocalDensity.current
    val scope = rememberCoroutineScope()
    var leaving by remember { mutableStateOf(false) }
    val cover by animateFloatAsState(if (leaving) 0f else if (tag.isEmpty()) .6f else 1f, tween(160))
    fun leave() {
        if (!leaving) {
            leaving = true
            tag = ""
            keys?.hide()
            scope.launch {
                withTimeoutOrNull(600) { snapshotFlow { ime.getBottom(density) }.first { it == 0 } }
                onClose()
            }
        }
    }
    LaunchedEffect(Unit) { focus.requestFocus() }
    BackHandler(onBack = ::leave)
    Column(
        Modifier
            .fillMaxSize()
            .drawBehind { drawRect(Look.page, alpha = cover) }
            .plainTap(::leave)
            .padding(top = top, start = EDGE, end = EDGE)
            .layout { m, c ->
                val low = maxOf(ime.getBottom(this) + EDGE.toPx(), rest()).toInt()
                val p = m.measure(c.copy(minHeight = 0, maxHeight = (c.maxHeight - low).coerceAtLeast(0)))
                layout(c.maxWidth, c.maxHeight) { p.place(0, c.maxHeight - low - p.height) }
            },
        Arrangement.spacedBy(8.dp, Alignment.Bottom),
    ) {
        if (tag.isNotEmpty() && found.isEmpty() && places.isEmpty())
            Text(
                stringResource(R.string.no_match, tag),
                Modifier.padding(16.dp),
                style = text(16.0, 400, Look.quiet),
            )
        groups.reversed().forEach { (k, l) ->
            Text(
                if (k == -1) "${stringResource(R.string.loose_title)} ${check.penOpen!!.label}"
                else if (l.first().id in check.where)
                    check.rooms.getValue(check.where.getValue(l.first().id).room).name
                else stringResource(R.string.not_found, l.size),
                Modifier.padding(start = 4.dp, top = 8.dp),
                style = text(14.0, 400, Look.quiet),
            )
            l.take(if (k <= 0) 6 else 3).chunked(3).forEach {
                SowRow(words, check, it, label) { g ->
                    onPick(g)
                    leave()
                }
            }
        }
        if (places.isNotEmpty()) Row(Modifier.padding(top = 8.dp), Arrangement.spacedBy(8.dp)) {
            places.forEach { p ->
                val spot = check.room.spot(p)
                val due = check.due(check.room, p) > 0
                Box(
                    Modifier
                        .weight(1f)
                        .height(52.dp)
                        .clip(RoundedCornerShape(13.dp))
                        .background(if (due) Look.todo else Look.still)
                        .clickable {
                            onPlace(spot)
                            leave()
                        },
                    Alignment.Center,
                ) { Text(p.label, style = text(17.0, 600, if (due) Look.todoInk else Look.quietInk)) }
            }
            repeat(4 - places.size) { Box(Modifier.weight(1f)) }
        }
        Row(
            Modifier.fillMaxWidth().height(FIND).bar(18.dp).padding(start = 14.dp, end = 5.dp),
            Arrangement.spacedBy(9.dp),
            Alignment.CenterVertically,
        ) {
            Icon(Ico.Search, 18.dp, Look.quiet)
            Box(Modifier.weight(1f)) {
                if (tag.isEmpty()) Text(stringResource(R.string.find), style = text(17.0, 400, Look.quiet))
                BasicTextField(
                    tag,
                    { tag = it.filter(Char::isDigit).take(6) },
                    Modifier.fillMaxWidth().focusRequester(focus),
                    singleLine = true,
                    textStyle = text(18.0, 500, Look.ink, Mono),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                )
            }
            SquareButton(
                Ico.Scan,
                stringResource(R.string.scan),
                {
                    keys?.hide()
                    onScan()
                },
                fill = Look.todo,
                ink = Look.todoInk,
            )
            SquareButton(Ico.Close, stringResource(R.string.close), ::leave)
        }
    }
}
