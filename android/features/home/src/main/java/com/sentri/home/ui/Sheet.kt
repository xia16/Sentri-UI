package com.sentri.home.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.Mono
import com.sentri.design.text
import com.sentri.home.model.Day
import com.sentri.home.model.Focus
import com.sentri.home.model.Grouping
import com.sentri.home.model.Room
import com.sentri.home.model.Step

/** What the sheet under the map says, for what is in focus. */
@Composable
internal fun ColumnScope.SheetBody(day: Day, on: (Day.() -> Day) -> Unit) {
    when (val f = day.focus) {
        Focus.Day -> DayBody(day, on)
        is Focus.Chosen -> StepBody(day, day.step(f.step), on)
        is Focus.Doing -> {
            val s = day.step(f.step)
            if (s.grouping == Grouping.ByTask) DoingByTask(day, s, on) else DoingByRoom(day, s, on)
        }
        is Focus.InRoom -> RoomBody(day, day.farm.room(f.room), on)
    }
}

// ---------- the day: done folded on top, the next step to start, then the rest in order ----------
@Composable
private fun ColumnScope.DayBody(day: Day, on: (Day.() -> Day) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text("Good morning", Modifier.weight(1f), style = text(24.0, 600))
        Text("${day.doneSteps.size} of ${day.steps.size} done", style = text(13.5, 500, Hue.quiet))
    }
    Text("Your day · ${day.steps.size} steps", style = text(14.0, 400, Hue.quiet))
    Spacer(Modifier.height(6.dp))
    if (day.doneSteps.isNotEmpty()) {
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Color.White).padding(horizontal = 14.dp)
                .height(44.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(22.dp).background(Hue.done, CircleShape), Alignment.Center) { Icon(Ico.Tick, 13.dp, Hue.doneInk, 3f) }
            Spacer(Modifier.width(10.dp))
            Text(day.doneSteps.joinToString(", ") { it.title }, Modifier.weight(1f), style = text(14.5, 400, Hue.quiet),
                maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
    val next = day.next
    if (next == null) {
        Card { Text("Everything for today is done.", Modifier.padding(16.dp), style = text(16.0, 500)) }
        return
    }
    Text("Next", Modifier.padding(start = 4.dp, top = 6.dp), style = text(13.5, 600, Hue.blueInk))
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Color.White)
            .border(2.dp, Hue.blue, RoundedCornerShape(18.dp)).padding(12.dp),
        Arrangement.spacedBy(12.dp),
    ) {
        Row(Modifier.fillMaxWidth().clickable { on { choose(next.id) } }, verticalAlignment = Alignment.CenterVertically) {
            StepLine(day, next)
        }
        Go("Start · ${next.title}") { on { choose(next.id).start(next.id) } }
    }
    if (day.later.isNotEmpty()) {
        Text("Then", Modifier.padding(start = 4.dp, top = 6.dp), style = text(13.5, 500, Hue.quiet))
        Card {
            day.later.forEachIndexed { i, s ->
                if (i > 0) Divider()
                Row(
                    Modifier.fillMaxWidth().clickable { on { choose(s.id) } }.padding(horizontal = 12.dp).heightIn(min = 64.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    StepLine(day, s)
                    Icon(Ico.Right, 16.dp, Hue.muted)
                }
            }
        }
    }
}

/**
 * One step on one line. By task the job leads and its rooms follow, in walking order; by room the room leads
 * and its jobs follow. The lead says what the step is about.
 */
@Composable
private fun RowScope.StepLine(day: Day, s: Step) {
    if (s.grouping == Grouping.ByTask) MarkTile(s.mark, s.area) else RoomTile(day.farm.room(s.rooms[0]))
    Spacer(Modifier.width(12.dp))
    Column(Modifier.weight(1f).padding(vertical = 10.dp)) {
        Text(s.title, style = text(16.0, 500), maxLines = 1, overflow = TextOverflow.Ellipsis)
        Text("Step ${day.number(s)} · ${s.detail}", style = text(13.0, 400, Hue.quiet), maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
    Spacer(Modifier.width(8.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        if (s.grouping == Grouping.ByTask) {
            val show = if (s.rooms.size > 3) s.rooms.take(2) else s.rooms
            show.forEach { RoomChip(day.farm.room(it), day.roomDone(s, it)) }
            if (s.rooms.size > 3) MoreChip(s.rooms.size - 2)
        } else {
            s.jobs.take(3).forEachIndexed { i, j -> Box(Modifier.clip(RoundedCornerShape(8.dp))) { MarkTile(j.mark, j.area, 28.dp) } }
            if (s.jobs.size > 3) MoreChip(s.jobs.size - 3)
        }
    }
    Spacer(Modifier.width(6.dp))
}

// ---------- a step chosen: its rooms in walking order, or its jobs ----------
@Composable
private fun ColumnScope.StepBody(day: Day, s: Step, on: (Day.() -> Day) -> Unit) {
    TopRow(back = "Your day", right = "Step ${day.number(s)} of ${day.steps.size}") { on { back() } }
    Row(verticalAlignment = Alignment.CenterVertically) {
        if (s.grouping == Grouping.ByTask) MarkTile(s.mark, s.area, 48.dp) else RoomTile(day.farm.room(s.rooms[0]), 48.dp)
        Spacer(Modifier.width(12.dp))
        Column {
            Text(s.title, style = text(22.0, 600))
            Text(s.detail, style = text(14.0, 400, Hue.quiet))
        }
    }
    if (s.grouping == Grouping.ByTask) {
        Label("Rooms, in order")
        Card {
            s.rooms.forEachIndexed { i, id ->
                if (i > 0) Divider()
                val r = day.farm.room(id)
                Row(
                    Modifier.fillMaxWidth().clickable { on { openRoom(id) } }.padding(horizontal = 12.dp).height(60.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    NumberDot(i + 1, day.roomDone(s, id))
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(r.name, style = text(16.0, 500))
                        Text(r.about, style = text(13.0, 400, Hue.quiet), maxLines = 1)
                    }
                    if (day.roomDone(s, id)) Text("Done", style = text(14.0, 500, Hue.doneInk))
                }
            }
        }
    } else {
        Label("Jobs in ${s.title}")
        Card {
            s.jobs.forEachIndexed { i, j ->
                if (i > 0) Divider()
                Row(Modifier.padding(horizontal = 12.dp).height(60.dp), verticalAlignment = Alignment.CenterVertically) {
                    MarkTile(j.mark, j.area, 36.dp)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(j.name, style = text(16.0, 500))
                        Text(j.detail, style = text(13.0, 400, Hue.quiet))
                    }
                    if (day.jobDone(s, i)) Text("Done", style = text(14.0, 500, Hue.doneInk))
                }
            }
        }
    }
    if (day.isDone(s)) Text("Done", style = text(16.0, 600, Hue.doneInk))
    else {
        val where = if (s.grouping == Grouping.ByTask) day.here(s)?.let { day.farm.room(it).name } else s.title
        Go("Start in $where") { on { start(s.id) } }
    }
}

// ---------- doing a step by task: the room you are in, and the one after ----------
@Composable
private fun ColumnScope.DoingByTask(day: Day, s: Step, on: (Day.() -> Day) -> Unit) {
    val here = day.here(s) ?: return
    val r = day.farm.room(here)
    TopRow(back = s.title, right = "Room ${s.rooms.indexOf(here) + 1} of ${s.rooms.size}") { on { back() } }
    Text("You’re in", style = text(14.0, 400, Hue.quiet))
    Text(r.name, style = text(26.0, 600))
    Text(r.about, style = text(14.0, 400, Hue.quiet))
    Card {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            MarkTile(s.mark, s.area, 36.dp)
            Spacer(Modifier.width(12.dp))
            Text("The ${s.title.lowercase()} for ${r.name} opens here", style = text(14.5, 400, Hue.quiet))
        }
    }
    day.after(s)?.let { a ->
        Row(Modifier.padding(start = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Then ", style = text(14.0, 400, Hue.quiet))
            Text(day.farm.room(a).name, style = text(14.0, 600))
        }
    }
    Go("Done in ${r.name}") { on { doneHere() } }
}

// ---------- doing a step by room: tick its jobs off ----------
@Composable
private fun ColumnScope.DoingByRoom(day: Day, s: Step, on: (Day.() -> Day) -> Unit) {
    val r = day.farm.room(s.rooms[0])
    TopRow(back = "Step ${day.number(s)}", right = "${day.doneParts(s).size} of ${s.jobs.size} done") { on { back() } }
    Text("You’re in", style = text(14.0, 400, Hue.quiet))
    Text(r.name, style = text(26.0, 600))
    Text(r.about, style = text(14.0, 400, Hue.quiet))
    Card {
        s.jobs.forEachIndexed { i, j ->
            if (i > 0) Divider()
            val done = day.jobDone(s, i)
            Row(
                Modifier.fillMaxWidth().clickable { on { toggleJob(i) } }.padding(horizontal = 12.dp).height(64.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                MarkTile(j.mark, j.area, 36.dp)
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(j.name, style = text(16.0, 500, if (done) Hue.quiet else Hue.ink))
                    Text(j.detail, style = text(13.0, 400, Hue.quiet))
                }
                Box(
                    Modifier.size(44.dp).clip(CircleShape).background(if (done) Hue.done else Color.White)
                        .border(2.dp, if (done) Hue.done else Hue.greyEdge, CircleShape),
                    Alignment.Center,
                ) { if (done) Icon(Ico.Tick, 20.dp, Hue.doneInk, 3f) }
            }
        }
    }
}

// ---------- a room tapped: what you do there today, step by step ----------
@Composable
private fun ColumnScope.RoomBody(day: Day, r: Room, on: (Day.() -> Day) -> Unit) {
    TopRow(back = "Your day", right = r.building) { on { back() } }
    Row(verticalAlignment = Alignment.CenterVertically) {
        RoomTile(r, 48.dp)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(r.name, style = text(22.0, 600))
            Text(r.about, style = text(14.0, 400, Hue.quiet))
        }
        r.worker?.let { Face(it, 32.dp) }
    }
    val visits = day.stepsIn(r.id)
    Label(if (visits.size > 1) "You’re here ${visits.size} times today" else "Today here")
    Card {
        if (visits.isEmpty()) Text(
            r.worker?.let { "${it.initials}’s room. Nothing for you here today." } ?: "Nothing for you here today.",
            Modifier.padding(16.dp), style = text(15.0, 400, Hue.quiet),
        )
        visits.forEachIndexed { i, s ->
            if (i > 0) Divider()
            Row(
                Modifier.fillMaxWidth().clickable { on { choose(s.id) } }.padding(horizontal = 12.dp).height(60.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                NumberDot(day.number(s), day.roomDone(s, r.id) || day.isDone(s))
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(s.title, style = text(16.0, 500))
                    Text("Step ${day.number(s)} · ${s.detail}", style = text(13.0, 400, Hue.quiet), maxLines = 1)
                }
                Icon(Ico.Right, 16.dp, Hue.muted)
            }
        }
    }
}

// ---------- parts ----------
@Composable
private fun TopRow(back: String, right: String, onBack: () -> Unit) = Row(verticalAlignment = Alignment.CenterVertically) {
    Row(
        Modifier.clip(RoundedCornerShape(12.dp)).background(Color.White).clickable(onClick = onBack)
            .height(44.dp).padding(start = 8.dp, end = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Ico.Left, 18.dp, Hue.ink, 2.2f)
        Spacer(Modifier.width(4.dp))
        Text(back, style = text(15.0, 500))
    }
    Spacer(Modifier.weight(1f))
    Text(right, style = text(13.5, 500, Hue.quiet))
}

@Composable
private fun Label(t: String) = Text(t, Modifier.padding(start = 4.dp, top = 4.dp), style = text(13.5, 500, Hue.quiet))

@Composable
private fun Card(content: @Composable ColumnScope.() -> Unit) =
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(Color.White), content = content)

@Composable
private fun Divider() = Box(Modifier.fillMaxWidth().padding(start = 60.dp).height(1.dp).background(Hue.line))

@Composable
private fun Go(t: String, onClick: () -> Unit) = Box(
    Modifier.fillMaxWidth().height(56.dp).clip(RoundedCornerShape(16.dp)).background(Hue.go).clickable(onClick = onClick),
    Alignment.Center,
) { Text(t, style = text(17.0, 600, Color.White), maxLines = 1, overflow = TextOverflow.Ellipsis) }

@Composable
internal fun RoomTile(r: Room, size: androidx.compose.ui.unit.Dp = 40.dp) {
    val t = if (r.mine) r.kind.tint() else Other
    Box(Modifier.size(size).background(t.fill, RoundedCornerShape(size * .3f)), Alignment.Center) {
        Text(r.code, style = text(if (r.code.length > 2) 12.5 else 14.0, 700, t.ink))
    }
}

@Composable
private fun RoomChip(r: Room, done: Boolean) {
    val t = r.kind.tint()
    Box(
        Modifier.height(30.dp).clip(RoundedCornerShape(9.dp)).background(if (done) Hue.done else t.fill).padding(horizontal = 7.dp),
        Alignment.Center,
    ) {
        if (done) Icon(Ico.Tick, 13.dp, Hue.doneInk, 3f)
        else Text(r.code, style = text(13.0, 600, t.ink))
    }
}

@Composable
private fun MoreChip(n: Int) = Box(
    Modifier.height(30.dp).clip(RoundedCornerShape(9.dp)).background(Hue.grey).padding(horizontal = 7.dp),
    Alignment.Center,
) { Text("+$n", style = text(13.0, 600, Hue.quiet)) }

@Composable
private fun NumberDot(n: Int, done: Boolean) = Box(
    Modifier.size(30.dp).clip(CircleShape).background(if (done) Hue.done else Color.White)
        .border(2.dp, if (done) Hue.done else Hue.ink, CircleShape),
    Alignment.Center,
) {
    if (done) Icon(Ico.Tick, 14.dp, Hue.doneInk, 3f)
    else Text("$n", style = text(13.5, 500, Hue.ink, Mono))
}
