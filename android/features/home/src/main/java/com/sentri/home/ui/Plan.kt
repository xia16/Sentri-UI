package com.sentri.home.ui

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.geometry.Size
import com.sentri.home.model.TaskCount
import com.sentri.home.model.Tier
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.text
import com.sentri.home.model.Home
import com.sentri.home.model.Job
import com.sentri.home.model.Stage
import com.sentri.home.model.Step

/** How the plan's lines look: the sizes the board agreed on. */
internal object PlanLook {
    /** The "Daily plan" header, with its ring. */
    val HELLO = 52.dp
    /** A building's name over its steps. */
    val BUILDING = 36.dp
    /** An opened step's row of cards: one card wide, the next and the last peeking either side. */
    val CARD_SIDE = 34.dp
    val CARD_GAP = 10.dp
    /** Every task card is this tall, whatever it holds: swiping never makes the drawer jump. */
    val TASK_CARD = 236.dp
    /** Past this, the check-in's marks on a card end in a count (+2). */
    const val ICONS_SHOWN = 4
    /** Up to this many jobs sit side by side in a card's tray; more stack. */
    const val TRAY_FLAT = 2
    /** At most this many marks in a stack, then +n. */
    const val TRAY_MARKS = 3
}

/** What the drawer's buttons do. Start stands in for doing the work until the features behind it are connected. */
internal class PlanActions(
    val change: (Home.() -> Home) -> Unit,
    val start: (Step, String) -> Unit,
)

/** A building's rail: its kind's ink, half way to the drawer's colour. */
internal fun Home.rail(building: String) = lerp(farm.kindOf(building).tint().ink, Hue.sheet, .5f)

/**
 * Progress: one ring in one colour, how many steps are done out of all in the middle; a tick once the day is done.
 */
@Composable
internal fun Ring(home: Home, size: Dp = 44.dp) {
    val all = home.steps.size
    val n = home.steps.count(home::stepDone)
    Box(
        Modifier.size(size).semantics { contentDescription = "$n of $all done" }.drawBehind {
            val sw = 4.5.dp.toPx()
            val r = size.toPx() / 2 - 6.dp.toPx()
            val tl = Offset(this.size.width / 2 - r, this.size.height / 2 - r)
            val box = androidx.compose.ui.geometry.Size(2 * r, 2 * r)
            drawArc(Hue.ringTrack, 0f, 360f, false, tl, box, style = Stroke(sw))
            if (n > 0) drawArc(Hue.go, -90f, 360f * n / all, false, tl, box, style = Stroke(sw))
        },
        Alignment.Center,
    ) {
        if (home.current == null) GlyphIcon(Glyph.Tick, 18.dp, Hue.go, 3f)
        else Row(verticalAlignment = Alignment.Bottom) {
            Text("$n", style = text(13.0, 600, Hue.ink))
            Text("/$all", style = text(11.0, 500, Hue.quiet))
        }
    }
}

/**
 * The plan minimised: still the plan, as one bar under the map: its ring and what's next. A tap (or a swipe up)
 * puts it back as it was.
 */
@Composable
internal fun MinBar(home: Home, modifier: Modifier, onClick: () -> Unit) {
    val f = home.focus?.let(home::step)
    val line = when {
        f != null && home.at != null -> "${f.title} · ${home.farm.room(home.at).name}"
        home.free -> "Any order · ${home.workRooms.size} rooms with work"
        else -> "All done today"
    }
    Row(
        modifier.fillMaxWidth().height(64.dp).shadow(10.dp, RoundedCornerShape(18.dp)).clip(RoundedCornerShape(18.dp))
            .background(Color.White).clickable(onClick = onClick).semantics { contentDescription = "Open the daily plan" }
            .padding(start = 12.dp, end = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Ring(home)
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f), Arrangement.spacedBy(2.dp)) {
            Text("Daily plan", style = text(16.0, 400, Hue.ink), maxLines = 1)
            Text(
                line,
                style = text(13.0, 400, Hue.quiet), maxLines = 1, overflow = TextOverflow.Ellipsis
            )
        }
        Icon(Ico.Up, 20.dp, Hue.muted)
    }
}

/** The drawer's top line on the plan: its ring, its name, and a chevron that minimises it (it stays the plan). */
@Composable
internal fun PlanHeader(home: Home, onMinimise: () -> Unit) = Row(
    Modifier.fillMaxWidth().height(PlanLook.HELLO).padding(start = 16.dp, end = 16.dp, bottom = 6.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    Ring(home)
    Spacer(Modifier.width(12.dp))
    Text("Daily plan", Modifier.weight(1f), style = text(20.0, 500, Hue.ink))
    Box(
        Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(Color.White).clickable(onClick = onMinimise)
            .semantics { contentDescription = "Minimise the daily plan" },
        Alignment.Center,
    ) { Icon(Ico.Down, 22.dp, Hue.ink) }
}

/** Where each line of the plan sits in its list, so the drawer can rest on a step. */
internal fun Home.planIndex(): Map<Int, Int> {
    var i = 0
    val at = mutableMapOf<Int, Int>()
    sections.forEachIndexed { k, sec ->
        if (k > 0) i++          // the walk between buildings
        i++                     // the building's name
        sec.steps.forEach { at[it.n] = i++ }
    }
    return at
}

/**
 * The plan, building by building, down one rail in each building's colour; the rail breaks to dots where you walk
 * between buildings. Steps carry no number: a tick once done, blue while you're on it, an empty square ahead.
 * Done steps stay where they were, keeping their icon, greyed.
 * A step opens in place: a walk of rooms (by task) or a strip of room cards (room jobs).
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
internal fun PlanList(
    home: Home, list: LazyListState, scrolls: Boolean, bottom: Dp, act: PlanActions, modifier: Modifier
) {
    LazyColumn(
        modifier, list, contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = bottom),
        userScrollEnabled = scrolls
    ) {
        home.sections.forEachIndexed { k, sec ->
            val rail = home.rail(sec.building)
            val kind = home.farm.kindOf(sec.building).tint()
            val fill = kind.fill
            if (k > 0) item(key = "walk$k") {
                Box(Modifier.fillMaxWidth().height(22.dp).drawBehind {
                    drawLine(
                        Color(0xFFA9B1A1), Offset(14.dp.toPx(), 0f), Offset(14.dp.toPx(), size.height), 2.dp.toPx(),
                        StrokeCap.Round, PathEffect.dashPathEffect(floatArrayOf(.1f, 4.dp.toPx())))
                })
            }
            stickyHeader(key = "b$k") {
                Row(
                    Modifier.fillMaxWidth().height(PlanLook.BUILDING).background(Hue.sheet).drawBehind {
                        drawRect(
                            rail, Offset(12.dp.toPx(), size.height / 2),
                            androidx.compose.ui.geometry.Size(4.dp.toPx(), size.height / 2)
                        )
                    },
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        Modifier.padding(horizontal = 7.dp).size(14.dp).background(fill, RoundedCornerShape(5.dp))
                            .border(2.dp, kind.ink, RoundedCornerShape(5.dp))
                    )
                    Spacer(Modifier.width(3.dp))
                    Text(sec.building, style = text(13.0, 400, kind.ink))
                }
            }
            sec.steps.forEachIndexed { i, s ->
                item(key = "s${s.n}") {
                    val stage = home.stage(s)
                    Row(
                        Modifier.fillMaxWidth().drawBehind {
                            drawRect(
                                rail, Offset(12.dp.toPx(), 0f),
                                androidx.compose.ui.geometry.Size(4.dp.toPx(), size.height)
                            )
                        }.padding(bottom = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        StepMark(stage, Modifier.padding(start = 4.dp, top = 27.dp))
                        Column(Modifier.weight(1f).clip(RoundedCornerShape(16.dp)).background(Color.White)) {
                            StepBlock(home, s, s.n in home.open, act)
                        }
                    }
                }
            }
        }
        item(key = "end") {
            Text("That’s the day.", Modifier.padding(start = 38.dp, top = 12.dp), style = text(13.0, 400, Hue.quiet))
        }
    }
}

/** A step's place on the rail, without a number: numbers are for rooms within a step. */
@Composable
private fun StepMark(stage: Stage, modifier: Modifier) {
    val m = modifier.size(20.dp)
    when (stage) {
        Stage.Done -> Box(m.background(Hue.done, RoundedCornerShape(6.dp)), Alignment.Center) {
            GlyphIcon(Glyph.Tick, 12.dp, Hue.doneInk, 3f)
        }
        Stage.Now -> Box(m.drawBehind {
            drawRoundRect(
                Hue.halo, Offset(-4.dp.toPx(), -4.dp.toPx()),
                androidx.compose.ui.geometry.Size(size.width + 8.dp.toPx(), size.height + 8.dp.toPx()),
                androidx.compose.ui.geometry.CornerRadius(10.dp.toPx()))
        }.background(Hue.you, RoundedCornerShape(6.dp)))
        Stage.Later -> Box(
            m.background(Color.White, RoundedCornerShape(6.dp)).border(1.5.dp, Hue.hollow, RoundedCornerShape(6.dp))
        )
    }
}

/** A room's place within its step: its number, a tick once done, blue for the next one on the step you're on. */
@Composable
internal fun OrderMark(n: Int, at: Stage) {
    val shape = RoundedCornerShape(7.dp)
    val m = Modifier.size(24.dp).drawBehind {
        drawRoundRect(
            Color.White, Offset(-3.dp.toPx(), -3.dp.toPx()),
            androidx.compose.ui.geometry.Size(size.width + 6.dp.toPx(), size.height + 6.dp.toPx()),
            androidx.compose.ui.geometry.CornerRadius(10.dp.toPx()))
    }
    when (at) {
        Stage.Done -> Box(m.background(Hue.done, shape), Alignment.Center) {
            GlyphIcon(Glyph.Tick, 12.dp, Hue.doneInk, 3f)
        }
        Stage.Now -> Box(m.background(Hue.you, shape), Alignment.Center) {
            Text("$n", style = text(13.0, 500, Color.White))
        }
        Stage.Later -> Box(m.background(Color.White, shape).border(1.5.dp, Hue.hollow, shape), Alignment.Center) {
            Text("$n", style = text(13.0, 500, Hue.label))
        }
    }
}

/**
 * What a step is at a glance: a job's tile by task; the room-jobs tile (four rooms) in its building's colour. A done
 * step keeps its icon, greyed: green is already Production's colour.
 */
@Composable
internal fun StepTile(home: Home, s: Step, done: Boolean = false) = when {
    done -> Tile(if (s.byTask) s.mark.glyph else Glyph.Rooms, Hue.grey, Hue.muted, 36.dp, if (s.byTask) 2f else 1.9f)
    s.byTask -> MarkTile(s.mark, s.area, 36.dp)
    else -> home.farm.room(s.rooms.first()).kind.tint().let { Tile(Glyph.Rooms, it.fill, it.ink, 36.dp, 1.9f) }
}

@Composable
private fun StepBlock(home: Home, s: Step, open: Boolean, act: PlanActions) {
    val stage = home.stage(s)
    val toggle = Modifier.clickable { act.change { toggle(s.n) } }
        .semantics { contentDescription = "${s.title}, ${if (open) "open" else "closed"}" }
    if (stage == Stage.Done) Row(
        toggle.fillMaxWidth().heightIn(min = 74.dp).padding(start = 14.dp, end = 12.dp, top = 12.dp, bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        StepTile(home, s, done = true)
        Spacer(Modifier.width(10.dp))
        Column(Modifier.weight(1f), Arrangement.spacedBy(3.dp)) {
            Text(s.title, style = text(16.0, 400, Hue.label), maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(
                home.doneLine(s),
                style = text(13.0, 400, Hue.doneInk), maxLines = 1
            )
        }
        Spacer(Modifier.width(10.dp))
        Icon(if (open) Ico.Up else Ico.Down, 20.dp, Hue.muted)
    } else Row(
        toggle.fillMaxWidth().heightIn(min = 74.dp).padding(start = 14.dp, end = 12.dp, top = 12.dp, bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        StepTile(home, s)
        Spacer(Modifier.width(10.dp))
        Column(Modifier.weight(1f), Arrangement.spacedBy(3.dp)) {
            Text(s.title, style = text(16.0, 400, Hue.ink), maxLines = 1, overflow = TextOverflow.Ellipsis)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    if (s.byTask) s.line else jobsText(s.jobCount), Modifier.padding(end = 4.dp),
                    style = text(13.0, 400, Hue.quiet), maxLines = 1
                )
                // a task that runs over days has its day and round on the line: no room for the chips
                if (!open && s.window == null) s.rooms.forEach { c -> RoomChip(home, s, c) }
            }
        }
        Spacer(Modifier.width(10.dp))
        Icon(if (open) Ico.Up else Ico.Down, 20.dp, Hue.muted)
    }
    if (!open) return
    CardRow(home, s, act)
}

internal fun jobsText(n: Int) = if (n == 1) "1 job" else "$n jobs"

@Composable
private fun RoomChip(home: Home, s: Step, code: String) {
    val t = home.farm.room(code).kind.tint()
    Box(
        Modifier.alpha(if (home.roomDone(s, code)) .45f else 1f).heightIn(min = 24.dp).width(IntrinsicSize.Max)
            .background(t.fill, RoundedCornerShape(8.dp)).padding(horizontal = 6.dp),
        Alignment.Center,
    ) { Text(code, style = text(12.0, 500, t.ink)) }
}

/**
 * An opened step, either kind: one row of room cards in walking order. Swipe it: the card that settles in the middle
 * is the room in view, and the map moves to it (its number turns blue). Finishing a room slides the next one in.
 */
@Composable
private fun CardRow(home: Home, s: Step, act: PlanActions) {
    val first = s.rooms.indexOf(home.at).coerceAtLeast(0)
    val pager = rememberPagerState(initialPage = first) { s.rooms.size }
    val at by rememberUpdatedState(home.at)
    LaunchedEffect(pager, s.n) {
        snapshotFlow { pager.settledPage }.collect { p ->
            val code = s.rooms[p]
            if (code != at) act.change { swipeTo(code) }
        }
    }
    LaunchedEffect(home.at) {
        val i = s.rooms.indexOf(home.at)
        if (i >= 0 && i != pager.currentPage) pager.animateScrollToPage(i)
    }
    val on = home.working == s
    HorizontalPager(
        pager, Modifier.fillMaxWidth(),
        contentPadding = PaddingValues(start = PlanLook.CARD_SIDE, end = PlanLook.CARD_SIDE, top = 2.dp, bottom = 14.dp),
        pageSpacing = PlanLook.CARD_GAP, verticalAlignment = Alignment.Top, key = { s.rooms[it] },
    ) { i ->
        val code = s.rooms[i]
        val fin = home.roomDone(s, code)
        val lit = code == home.at
        if (s.byTask) TaskCard(home, s, code, i + 1, fin, lit, on, act)
        else RoomCard(home, s, code, i + 1, fin, lit) { act.change { openRoom(code) } }
    }
}

/** Start: green only on the step you're on; quiet on a step still to come. */
@Composable
internal fun StartButton(now: Boolean, modifier: Modifier, label: String, onClick: () -> Unit) = Box(
    modifier.height(if (now) 56.dp else 48.dp).clip(RoundedCornerShape(if (now) 16.dp else 14.dp))
        .background(if (now) Hue.go else Hue.grey).clickable(onClick = onClick)
        .semantics { contentDescription = label },
    Alignment.Center,
) { Text("Start", style = if (now) text(17.0, 500, Color.White) else text(15.0, 400, Hue.ink)) }

private fun Tier.dot() = when (this) {
    Tier.Urgent -> Hue.urgent
    Tier.Now -> Hue.hollow
    Tier.Watch -> Hue.watch
    Tier.Done -> Hue.doneDot
}

/** The rest of a task's counts in a room, small: a dot in its status's colour, the figure, the word. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StatusLine(counts: List<TaskCount>) = FlowRow(
    horizontalArrangement = Arrangement.spacedBy(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp),
) {
    counts.forEach { c ->
        val ink = if (c.tier == Tier.Urgent) Hue.urgentInk else Hue.label
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(8.dp).background(c.tier.dot(), CircleShape))
            Spacer(Modifier.width(5.dp))
            Text("${c.n}", style = text(14.0, 600, if (c.tier == Tier.Urgent) Hue.urgentInk else Hue.ink))
            Text(" ${c.word}", style = text(14.0, 400, ink), maxLines = 1)
        }
    }
}

/**
 * A room in a step by task: the same card for every task. It says what this task has here and how far you are, never
 * what else the room holds (that's the room's page and the Room jobs cards). Three rows, one look: the room (name, batch
 * line, its place in the step); one big figure, what this round still has for you here, the other counts small beside
 * their status's dot; the action (Start, Continue), or the tick, what it means and what comes next. Done is for this
 * round or today, never the task's end.
 */
@Composable
private fun TaskCard(
    home: Home, s: Step, code: String, n: Int, fin: Boolean, lit: Boolean, on: Boolean, act: PlanActions
) {
    val r = home.farm.room(code)
    val edge = r.kind.tint().edge
    val t = home.taskIn(s, code)
    val shape = RoundedCornerShape(14.dp)
    val go = lit && on
    Column(
        Modifier.fillMaxWidth().height(PlanLook.TASK_CARD).clip(shape).background(if (fin) Hue.finCard else Color.White)
            .drawBehind { drawRect(if (fin) Hue.finStrip else edge, size = Size(5.dp.toPx(), size.height)) }
            .border(if (lit) 2.5.dp else 1.dp, if (lit) Hue.you else Hue.taskEdge, shape)
            .clickable { act.change { openRoom(code) } }
            .semantics { contentDescription = "${r.name}, ${s.title}" }
            .padding(start = 18.dp, end = 14.dp, top = 14.dp, bottom = 14.dp),
    ) {
        Row(verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f), Arrangement.spacedBy(1.dp)) {
                Text(r.name, style = text(16.0, 500, Hue.ink), maxLines = 1)
                Text(home.stateOf(code).stage(r.about), style = text(12.0, 400, Hue.soft), maxLines = 1)
            }
            Spacer(Modifier.width(10.dp))
            OrderMark(n, if (fin) Stage.Done else if (lit) Stage.Now else Stage.Later)
        }
        if (t == null) {   // nothing known about the task here: who's in there, and Start
            Spacer(Modifier.weight(1f))
            Row(Modifier.heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
                Faces(r.people, 24.dp, 2)
                Spacer(Modifier.weight(1f))
                if (fin) Done("Checked")
                else GoButton(go, "Start", "Start ${s.title} in ${r.name}", Modifier.width(104.dp)) { act.start(s, code) }
            }
            return@Column
        }
        // the figure takes the middle; the action (or what was seen) always sits on the bottom edge
        Column(Modifier.padding(top = 14.dp).weight(1f), Arrangement.spacedBy(6.dp)) {
            if (fin) {
                val (said, next) = home.doneFor(s, code)
                Done(said)
                if (next.isNotEmpty()) Text(next, style = text(14.0, 400, Hue.soft))
            } else {
                val big = t.counts.firstOrNull { it.tier == Tier.Now }
                val left = t.due - t.checked
                Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("${big?.n ?: left}", style = text(30.0, 600, Hue.ink))
                    Text(
                        big?.word ?: if (t.checked > 0) "${s.unit} left" else s.unit,
                        Modifier.padding(bottom = 4.dp), style = text(16.0, 400, Hue.label)
                    )
                }
                val rest = t.counts.filter { it != big }
                if (rest.isNotEmpty()) StatusLine(rest)
            }
        }
        if (fin) {
            val kept = if (t.after != null) emptyList() else t.counts.filter { it.tier == Tier.Watch || it.tier == Tier.Done }
            if (kept.isNotEmpty()) Box(Modifier.padding(top = 12.dp)) { StatusLine(kept) }
        } else Column(Modifier.padding(top = 12.dp), Arrangement.spacedBy(10.dp)) {
            if (t.checked > 0) Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.weight(1f).height(6.dp).clip(RoundedCornerShape(3.dp)).background(Hue.track)
                        .drawBehind {
                            drawRect(Hue.go, size = Size(size.width * t.checked / t.due, size.height))
                        }
                )
                Spacer(Modifier.width(10.dp))
                Text("${t.checked} done", style = text(13.0, 400, Hue.label))
            }
            GoButton(
                go, if (t.checked > 0) "Continue" else "Start", "Start ${s.title} in ${r.name}", Modifier.fillMaxWidth()
            ) { act.start(s, code) }
        }
    }
}

/** A room ticked for a task: the tick and what it means. */
@Composable
private fun Done(said: String) = Row(verticalAlignment = Alignment.CenterVertically) {
    GlyphIcon(Glyph.Tick, 22.dp, Hue.go, 2.6f)
    Spacer(Modifier.width(8.dp))
    Text(said, style = text(18.0, 500, Hue.doneInk))
}

/** A card's action: green on the room in view of the step you're on, quiet otherwise. */
@Composable
private fun GoButton(now: Boolean, word: String, label: String, modifier: Modifier, onClick: () -> Unit) = Box(
    modifier.height(48.dp).clip(RoundedCornerShape(14.dp)).background(if (now) Hue.go else Hue.grey)
        .clickable(onClick = onClick).semantics { contentDescription = label },
    Alignment.Center,
) { Text(word, style = if (now) text(16.0, 500, Color.White) else text(16.0, 400, Hue.ink)) }

/**
 * A room in room jobs, at a glance: its name and stage, what the daily check-in has recorded there as marks (four
 * at most, then a count), and its jobs in a white tray. One job says its name; several always say how many: side
 * by side while they fit, else stacked, three at most, the rest as +n. A finished room greys; an empty room is hatched.
 */
@Composable
private fun RoomCard(
    home: Home, s: Step, code: String, n: Int, fin: Boolean, lit: Boolean, onClick: () -> Unit
) {
    val r = home.farm.room(code)
    val t = r.kind.tint()
    val state = home.stateOf(code)
    val checks = state.recorded
    val jobs = s.jobs.getValue(code)
    val shape = RoundedCornerShape(14.dp)
    val fill = if (fin) Modifier.background(Hue.finished, shape) else if (r.empty) Modifier.background(
        Brush.linearGradient(
            0f to t.fill, .5f to t.fill, .5f to lerp(t.fill, Color.White, .45f), 1f to lerp(t.fill, Color.White, .45f),
            start = Offset.Zero, end = Offset(14f, 14f), tileMode = androidx.compose.ui.graphics.TileMode.Repeated,
        ), shape,
    ) else Modifier.background(t.fill, shape)
    val edge = when {
        lit -> Modifier.border(2.5.dp, Hue.you, shape)
        fin -> Modifier.border(1.dp, Hue.cardEdge, shape)
        else -> Modifier.border(1.dp, t.edge, shape)
    }
    Box(
        Modifier.fillMaxWidth().heightIn(min = 136.dp).clip(shape).then(fill).then(edge)
            .clickable(onClick = onClick)
            .semantics { contentDescription = "${r.name}: ${jobs.joinToString { it.name }}" },
    ) {
        Column(Modifier.padding(start = 12.dp, end = 12.dp, top = 12.dp, bottom = 10.dp).heightIn(min = 114.dp)) {
            Text(r.name, style = text(15.0, 500, if (fin) Hue.soft else Hue.ink), maxLines = 1)
            Text(state.stage(r.about), style = text(12.0, 400, Hue.soft), maxLines = 1)
            if (checks.isNotEmpty()) Row(
                Modifier.padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                val shown = if (checks.size > PlanLook.ICONS_SHOWN) checks.take(PlanLook.ICONS_SHOWN - 1) else checks
                shown.forEach { (c, _) ->
                    Box(
                        Modifier.size(26.dp).background(Color.White, RoundedCornerShape(7.dp))
                            .border(1.dp, Hue.cardEdge, RoundedCornerShape(7.dp)),
                        Alignment.Center
                    ) {
                        GlyphIcon(c.mark.glyph, 15.dp, if (fin) Hue.muted else Hue.ink, 1.8f)
                    }
                }
                if (checks.size > shown.size) Box(
                    Modifier.size(26.dp).background(Color.White.copy(alpha = .8f), RoundedCornerShape(7.dp))
                        .border(1.dp, Hue.cardEdge, RoundedCornerShape(7.dp)),
                    Alignment.Center
                ) {
                    Text("+${checks.size - shown.size}", style = text(12.0, 500, Hue.label))
                }
            }
            Spacer(Modifier.weight(1f).heightIn(min = 8.dp))
            Tray(jobs, fin)
        }
        Box(Modifier.align(Alignment.TopEnd).padding(8.dp)) {
            OrderMark(n, if (fin) Stage.Done else if (lit) Stage.Now else Stage.Later)
        }
    }
}

@Composable
private fun JobMark(j: Job, fin: Boolean, w: Dp = 28.dp, modifier: Modifier = Modifier) {
    val t = j.area.tint()
    Box(modifier.size(w, 28.dp).background(if (fin) Hue.grey else t.fill, RoundedCornerShape(8.dp)), Alignment.Center) {
        GlyphIcon(j.mark.glyph, 15.dp, if (fin) Hue.muted else t.ink, 1.9f)
    }
}

/** A card's jobs: their marks in their area's tint on a white tray, and the name or how many. */
@Composable
private fun Tray(jobs: List<Job>, fin: Boolean) = Row(
    Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(Color.White).padding(4.dp),
    horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically,
) {
    @Composable fun RowScope.Name(s: String) = Text(
        s, Modifier.weight(1f, fill = false).padding(start = 4.dp, end = 6.dp),
        style = text(13.0, 400, if (fin) Hue.soft else Hue.ink), maxLines = 1, overflow = TextOverflow.Ellipsis)
    when {
        jobs.size == 1 -> { JobMark(jobs[0], fin); Name(jobs[0].name) }
        jobs.size <= PlanLook.TRAY_FLAT -> { jobs.forEach { JobMark(it, fin) }; Name(jobsText(jobs.size)) }
        else -> {
            val shown = jobs.take(PlanLook.TRAY_MARKS)
            val more = jobs.size - shown.size
            Row(horizontalArrangement = Arrangement.spacedBy((-4).dp)) {
                shown.forEach { j ->
                    JobMark(j, fin, 26.dp, Modifier.border(2.dp, Color.White, RoundedCornerShape(8.dp)))
                }
                if (more > 0) Box(
                    Modifier.size(26.dp, 28.dp).background(Hue.grey, RoundedCornerShape(8.dp))
                        .border(2.dp, Color.White, RoundedCornerShape(8.dp)),
                    Alignment.Center
                ) {
                    Text("+$more", style = text(12.0, 500, Hue.label))
                }
            }
            Name(jobsText(jobs.size))
        }
    }
}
