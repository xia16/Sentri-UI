package com.sentri.heatcheck.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.Look
import com.sentri.design.Mono
import com.sentri.design.SquareButton
import com.sentri.design.plainTap
import com.sentri.design.solid
import com.sentri.design.text
import com.sentri.heatcheck.R
import com.sentri.heatcheck.model.Ahead
import com.sentri.heatcheck.model.Answer
import com.sentri.heatcheck.model.Ask
import com.sentri.heatcheck.model.Event
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Sow

// The panel under your thumb: answers for the sow you are at or the loose sows you ticked, or an ear tag box
// for an empty stall.
internal val REMOTE = 200.dp
internal val TYPING = 184.dp
private val BIG = 104.dp
private val STEP = 72.dp
private val R18 = RoundedCornerShape(18.dp)

/** What the panel asks for that isn't a change to the records. */
internal class Wants(
    val typing: (Boolean) -> Unit,
    val scan: () -> Unit,
    val actions: (Sow) -> Unit,
    val answer: (Sow, Answer) -> Unit,
)

@Composable
internal fun Panel(
    check: HeatCheck,
    words: Words,
    typing: Boolean,
    onEvent: (Event) -> Unit,
    wants: Wants,
    foot: Dp,
    modifier: Modifier,
) {
    val ask = check.ask
    val shape = RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp)
    Box(modifier.fillMaxWidth().shadow(12.dp, shape).background(Color.White, shape).clip(shape).solid()) {
        Box(
            Modifier
                .fillMaxSize()
                .padding(start = 12.dp, end = 12.dp, top = 14.dp, bottom = if (typing) 12.dp else foot)
        ) {
            if (ask != null) Question(check, ask, onEvent)
            else if (check.loose) Loose(check, words, typing, onEvent, wants)
            else Remote(check, words, typing, onEvent, wants)
        }
    }
}

/** She was looked up and is listed elsewhere. The board shows both places. */
@Composable
private fun Question(check: HeatCheck, ask: Ask, onEvent: (Event) -> Unit) = Box(Modifier.fillMaxSize()) {
    val g = check.sows.getValue(ask.sow)
    val spot = ask.spot
    val place = spot?.let { placeName(check, it) }
    Column(Modifier.fillMaxSize(), Arrangement.spacedBy(14.dp, Alignment.Bottom)) {
        Column(Modifier.padding(start = 4.dp, end = 52.dp), Arrangement.spacedBy(2.dp)) {
            Text(
                if (place == null) stringResource(R.string.was_not_found, g.tag)
                else stringResource(
                    if (ask.listed != null) R.string.listed_in else R.string.last_seen_in,
                    g.tag,
                    place,
                ),
                style = text(19.0, 700),
            )
            Text(g.status, maxLines = 1, style = text(15.0, 400, Look.quiet))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (place != null && spot != check.here)
                Choice(Ico.Place, stringResource(R.string.go_to, place)) { onEvent(Event.GoToHer) }
            check.here?.let {
                Choice(Ico.Transfer, stringResource(R.string.put_in, placeName(check, it))) {
                    onEvent(Event.PutHerHere)
                }
            }
        }
    }
    Box(Modifier.align(Alignment.TopEnd)) {
        SquareButton(Ico.Close, stringResource(R.string.close), { onEvent(Event.Dismiss) })
    }
}

@Composable
private fun RowScope.Choice(i: Ico, label: String, onClick: () -> Unit) = Column(
    Modifier
        .weight(1f)
        .height(BIG)
        .clip(R18)
        .background(Look.still)
        .clickable(onClick = onClick),
    Arrangement.spacedBy(8.dp, Alignment.CenterVertically),
    Alignment.CenterHorizontally,
) {
    Icon(i, 26.dp, Look.todoInk, 2f)
    Text(label, style = text(16.5, 600))
}

@Composable
private fun Remote(
    check: HeatCheck,
    words: Words,
    typing: Boolean,
    onEvent: (Event) -> Unit,
    wants: Wants,
) = Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
    val sow = check.sow
    val at = check.at
    val place = at?.let { check.room.place(it.place) }
    val pen = at != null && at.stall == null && !place!!.isStall
    var more by remember(sow?.id) { mutableStateOf(false) }
    if (at != null && sow == null && !pen)
        TagForm(check, words, typing, wants) { onEvent(Event.Move(it.id, at)) }
    else Row(Modifier.height(BIG), Arrangement.spacedBy(8.dp)) {
        if (pen) (check.due(check.room, place!!) > 0).let { due ->
            Big(
                stringResource(R.string.go_in),
                if (due) Look.todo else Look.still,
                if (due) Look.todoInk else Look.ink,
                null,
            ) { onEvent(Event.Open(at)) }
        }
        else if (sow != null && more) {
            Big(stringResource(R.string.not_here), Look.still, Look.ink, Ico.Missing) {
                onEvent(Event.NotHere)
            }
            Big(stringResource(R.string.actions), Look.still, Look.ink, Ico.More) { wants.actions(sow) }
        } else if (sow != null && sow.inCheck) listOf(Answer.InHeat, Answer.Signs).forEach { a ->
            AnswerButton(a, check.answers[sow.id] == a, true) { wants.answer(sow, a) }
        }
        else if (sow != null) {
            Box(Modifier.weight(1f).fillMaxHeight(), Alignment.Center) {
                Text(
                    stringResource(R.string.not_in_check),
                    textAlign = TextAlign.Center,
                    style = text(16.0, 400, Look.quiet),
                )
            }
            Big(stringResource(R.string.actions), Look.still, Look.ink, Ico.More) { wants.actions(sow) }
        }
    }
    if (!typing) Row(Modifier.height(STEP), Arrangement.spacedBy(8.dp)) {
        val back = check.behind != null
        Box(
            Modifier
                .width(72.dp)
                .fillMaxHeight()
                .graphicsLayer { alpha = if (back) 1f else .35f }
                .clip(R18)
                .background(Look.still)
                .clickable(back) { onEvent(Event.Back) }
                .semantics { contentDescription = words.back },
            Alignment.Center,
        ) { Step(check, Ico.Down, words.back) }
        Column(
            Modifier
                .weight(1f)
                .fillMaxHeight()
                .clip(R18)
                .background(if (more) Look.todo else Look.still)
                .clickable(sow != null) { more = !more },
            Arrangement.spacedBy(1.dp, Alignment.CenterVertically),
            Alignment.CenterHorizontally,
        ) {
            Text(
                sow?.tag ?: if (at?.stall != null) "${at.stall}" else place?.label.orEmpty(),
                style = text(20.0, 500, if (more) Look.todoInk else Look.ink, Mono),
            )
            if (!pen)
                Text(
                    sow?.status ?: stringResource(R.string.empty),
                    maxLines = 1,
                    softWrap = false,
                    style = text(14.0, 400, if (more) Look.todoInk else Look.quiet),
                )
        }
        NextButton(check) { onEvent(Event.Next) }
    }
}

/** You walk up the screen; inside a pen you also walk across it and back, so there it is a word. */
@Composable
private fun Step(check: HeatCheck, i: Ico, label: String) =
    if (check.sideways) Text(label, style = text(16.0, 600)) else Icon(i, 24.dp, Look.ink, 2.6f)

/** Next along, or what comes after the last one. */
@Composable
private fun NextButton(check: HeatCheck, onClick: () -> Unit) {
    val a = if (check.loose) Ahead.Done else check.ahead
    val label = when (a) {
        is Ahead.To -> if (a.turns && !check.sideways) stringResource(R.string.turn) else null
        is Ahead.Loose -> "${a.count} ${stringResource(R.string.loose)}"
        is Ahead.NextAisle -> check.room.lanes.drop(2 * a.index).take(2).joinToString(" · ")
        Ahead.Out, Ahead.Done -> stringResource(R.string.done)
    }

    val next = stringResource(R.string.next)
    if (label == null) Box(
        Modifier
            .width(72.dp)
            .fillMaxHeight()
            .clip(R18)
            .background(Look.still)
            .clickable(onClick = onClick)
            .semantics { contentDescription = next },
        Alignment.Center,
    ) { Step(check, Ico.Up, next) }
    else Row(
        Modifier
            .fillMaxHeight()
            .clip(R18)
            .background(Look.ink)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp),
        Arrangement.spacedBy(7.dp),
        Alignment.CenterVertically,
    ) {
        Icon(
            if (a is Ahead.To) Ico.Round else if (a == Ahead.Out || a == Ahead.Done) Ico.Tick else Ico.Right,
            18.dp,
            Color.White,
            2.6f,
        )
        Text(label, maxLines = 1, softWrap = false, style = text(15.5, 600, Color.White))
    }
}

@Composable
private fun RowScope.Big(label: String, fill: Color, ink: Color, i: Ico?, onClick: () -> Unit) = Row(
    Modifier.weight(1f).fillMaxHeight().clip(R18).background(fill).clickable(onClick = onClick),
    Arrangement.spacedBy(9.dp, Alignment.CenterHorizontally),
    Alignment.CenterVertically,
) {
    if (i != null) Icon(i, 22.dp, ink, if (i == Ico.More) 4f else 2f)
    Text(label, style = text(18.0, 600, ink))
}

@Composable
private fun RowScope.AnswerButton(answer: Answer, on: Boolean, enabled: Boolean, onClick: () -> Unit) {
    val c = inkOf(answer)
    Row(
        Modifier
            .weight(1f)
            .fillMaxHeight()
            .graphicsLayer { alpha = if (enabled) 1f else .5f }
            .clip(R18)
            .background(if (on) c else fillOf(answer))
            .padding(if (on) 3.dp else 0.dp)
            .clip(RoundedCornerShape(if (on) 15.dp else 18.dp))
            .background(fillOf(answer))
            .clickable(enabled, onClick = onClick),
        Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        Alignment.CenterVertically,
    ) {
        Icon(Ico.Heat, 22.dp, c, 2.2f, fill = answer == Answer.InHeat)
        Text(
            stringResource(if (answer == Answer.InHeat) R.string.in_heat else R.string.signs),
            style = text(19.0, 600, c),
        )
    }
}

/** An empty place: type her tag, or scan her, and she is in. */
@Composable
private fun TagForm(
    s: HeatCheck,
    words: Words,
    typing: Boolean,
    wants: Wants,
    auto: Boolean = false,
    onNever: () -> Unit = {},
    onPick: (Sow) -> Unit,
) {
    var tag by remember(s.here) { mutableStateOf("") }
    val focus = remember { FocusRequester() }
    if (auto) LaunchedEffect(Unit) { focus.requestFocus() }
    val enter = {
        matches(s, tag).takeIf { tag.isNotEmpty() && (it.size == 1 || it.firstOrNull()?.tag == tag) }?.let {
            onPick(it.first())
            wants.typing(false)
        }
        Unit
    }
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        if (typing || auto) Box(Modifier.fillMaxWidth().height(64.dp), Alignment.CenterStart) {
            if (tag.isEmpty()) {
                Text(
                    s.here?.let { spotName(s, it).replaceFirstChar(Char::uppercase) } ?: "",
                    Modifier.padding(start = 6.dp),
                    style = text(20.0, 700),
                )
                Box(Modifier.align(Alignment.CenterEnd)) {
                    SquareButton(
                        Ico.Close,
                        stringResource(R.string.close),
                        {
                            wants.typing(false)
                            if (auto) onNever()
                        },
                        48.dp,
                    )
                }
            }
            if (tag.isNotEmpty()) matches(s, tag).take(3).let { m ->
                if (m.isEmpty())
                    Text(
                        stringResource(R.string.no_match, tag),
                        Modifier.padding(6.dp),
                        style = text(16.0, 400, Look.quiet),
                    )
                else SowRow(
                    words,
                    s,
                    m,
                    { g -> s.where[g.id]?.let { s.rooms.getValue(it.room).place(it.place).label } },
                ) {
                    onPick(it)
                    wants.typing(false)
                }
            }
        }
        Row(Modifier.height(if (typing || auto) 84.dp else BIG), Arrangement.spacedBy(8.dp)) {
            Box(
                Modifier
                    .weight(1f)
                    .fillMaxHeight()
                    .border(if (typing) 3.dp else 2.dp, if (typing) Look.todoInk else Look.wall, R18)
                    .clip(R18)
                    .plainTap { focus.requestFocus() }
                    .padding(horizontal = 18.dp),
                Alignment.CenterStart,
            ) {
                if (tag.isEmpty()) Text(stringResource(R.string.her_tag), style = text(18.0, 400, Look.quiet))
                BasicTextField(
                    tag,
                    { tag = it.filter(Char::isDigit).take(6) },
                    Modifier.fillMaxWidth().focusRequester(focus).onFocusChanged {
                        if (it.isFocused) wants.typing(true)
                    },
                    singleLine = true,
                    textStyle = text(24.0, 500, Look.ink, Mono),
                    keyboardOptions =
                        KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions { enter() },
                )
            }
            Column(
                Modifier.width(108.dp).fillMaxHeight().clip(R18).background(Look.todo).clickable {
                    wants.typing(false)
                    wants.scan()
                },
                Arrangement.spacedBy(6.dp, Alignment.CenterVertically),
                Alignment.CenterHorizontally,
            ) {
                Icon(Ico.Scan, 24.dp, Look.todoInk)
                Text(stringResource(R.string.scan_her), style = text(16.0, 600, Look.todoInk))
            }
        }
    }
}

/** The whole tag first, then this room, then tags ending in what was typed. */
internal fun matches(check: HeatCheck, tag: String) = check.sows.values
    .filter { tag in it.tag || tag.length > 4 && tag in it.earTag }
    .sortedWith(
        compareBy(
            { it.tag != tag },
            { check.where[it.id]?.room != check.roomId },
            { !it.earTag.endsWith(tag) },
            { it.earTag },
        )
    )

/**
 * The pen's loose sows: tick the ones showing heat and answer, or only count them. The button on the right
 * passes the rest.
 */
@Composable
private fun Loose(check: HeatCheck, words: Words, typing: Boolean, onEvent: (Event) -> Unit, wants: Wants) {
    val p = check.penOpen!!
    val idle = !check.checksLoose(p)
    check.fill?.let { f ->
        return TagForm(check, words, typing, wants, auto = true, { onEvent(Event.Fill(null)) }) {
            onEvent(Event.Move(it.id, f))
        }
    }
    Column(Modifier.fillMaxSize(), Arrangement.spacedBy(10.dp)) {
        if (check.counting) Row(Modifier.height(BIG), Arrangement.spacedBy(8.dp)) {
            Tally(check, Answer.InHeat, onEvent)
            Tally(check, Answer.Signs, onEvent)
        }
        else if (idle) Box(Modifier.height(BIG).fillMaxWidth(), Alignment.Center) {
            Text(
                stringResource(
                    if (check.at(check.room.spot(p)).isEmpty() && p.noTag.isEmpty()) R.string.empty
                    else R.string.not_in_check
                ).replace('\n', ' '),
                style = text(16.0, 400, Look.quiet),
            )
        }
        else Row(Modifier.height(BIG), Arrangement.spacedBy(8.dp)) {
            listOf(Answer.InHeat, Answer.Signs).forEach { a ->
                AnswerButton(
                    a,
                    check.asked.isNotEmpty() && check.asked.all { check.answers[it] == a },
                    check.asked.isNotEmpty(),
                ) { onEvent(Event.RecordPicked(a)) }
            }
        }
        Row(Modifier.height(STEP), Arrangement.spacedBy(8.dp)) {
            if (idle) Box(Modifier.weight(1f))
            else Either(check.counting, Modifier.weight(1f).fillMaxHeight(), { onEvent(Event.Counting(it)) }) { side ->
                Text(
                    stringResource(if (side) R.string.count else R.string.identify),
                    style = text(16.0, 600, if (side == check.counting) Look.ink else Look.quietInk),
                )
            }
            NextButton(check) { onEvent(Event.Next) }
        }
    }
}

/** How many: tap the number to add one. */
@Composable
private fun RowScope.Tally(check: HeatCheck, answer: Answer, onEvent: (Event) -> Unit) = Row(
    Modifier.weight(1f).fillMaxHeight().clip(R18).background(fillOf(answer))
) {
    val c = inkOf(answer)
    val fewer = stringResource(R.string.fewer)
    Box(
        Modifier
            .width(48.dp)
            .fillMaxHeight()
            .clickable { onEvent(Event.Tally(answer, -1)) }
            .semantics { contentDescription = fewer },
        Alignment.Center,
    ) { Icon(Ico.Minus, 22.dp, c, 2.6f) }
    Row(
        Modifier.weight(1f).fillMaxHeight().clickable { onEvent(Event.Tally(answer, 1)) },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
            Text("${check.tallied(answer)}", style = text(36.0, 700, c))
            Text(
                stringResource(if (answer == Answer.InHeat) R.string.in_heat else R.string.signs),
                maxLines = 1,
                softWrap = false,
                style = text(15.5, 600, c),
            )
        }
        Box(Modifier.width(48.dp), Alignment.Center) { Icon(Ico.Plus, 22.dp, c, 2.6f) }
    }
}
