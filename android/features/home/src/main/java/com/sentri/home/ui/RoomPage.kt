package com.sentri.home.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.Mono
import com.sentri.design.text
import com.sentri.home.model.Area
import com.sentri.home.model.Home
import com.sentri.home.model.Mark

/** A line between rows inside a white card. */
private fun Modifier.lineAbove(inset: Float = 0f) = drawBehind {
    drawLine(Hue.line, Offset(inset * density, 0f), Offset(size.width - inset * density, 0f), 1.dp.toPx())
}

/**
 * A room's page, over the plan: its name with ✕ level with it (as map apps close a place), then one card of how it
 * is now (tap it to go in), then what's to do here today, each job its own row. "Room jobs" is only how the plan
 * groups a walk: it never shows in a room.
 */
@Composable
internal fun RoomPage(home: Home, code: String, act: PlanActions, goIn: (String) -> Unit, onClose: () -> Unit) {
    val r = home.farm.room(code)
    val state = home.stateOf(code)
    Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        Row(
            Modifier.fillMaxWidth().heightIn(min = 52.dp).padding(bottom = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            val t = r.kind.tint()
            Box(Modifier.size(44.dp).background(t.fill, RoundedCornerShape(13.dp)), Alignment.Center) {
                Text(r.code, style = text(14.0, 500, t.ink))
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(r.name, style = text(19.0, 500, Hue.ink), maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(
                    if (r.kind.name == "Quarantine") r.about else state.summary(r.about),
                    style = text(13.0, 400, Hue.quiet), maxLines = 1, overflow = TextOverflow.Ellipsis
                )
            }
            Faces(r.people, 28.dp, 3, r.mine)
            Spacer(Modifier.width(12.dp))
            Box(
                Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(Color.White).clickable(onClick = onClose)
                    .semantics { contentDescription = "Close ${r.name}" },
                Alignment.Center,
            ) { Icon(Ico.Close, 20.dp, Hue.ink) }
        }
        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color.White).clickable { goIn(code) }
                .semantics { contentDescription = "Go in to ${r.name}" },
        ) {
            // only what's there: categories with nothing recorded are left out; with nothing at all, so is the area
            val cells = state.recorded
            if (cells.isNotEmpty()) Column(
                Modifier.padding(horizontal = 12.dp).padding(top = 14.dp, start = 2.dp, end = 2.dp),
                Arrangement.spacedBy(6.dp),
            ) {
                cells.chunked(2).forEach { pair ->
                    Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                        pair.forEach { (c, n) ->
                            Row(Modifier.weight(1f).height(30.dp), verticalAlignment = Alignment.CenterVertically) {
                                MarkTile(c.mark, c.area, 28.dp)
                                Spacer(Modifier.width(8.dp))
                                Text(c.label, Modifier.weight(1f), style = text(14.0, 400, Hue.ink), maxLines = 1)
                                Text("$n", Modifier.padding(end = 2.dp), style = text(15.0, 500, Hue.ink, Mono))
                            }
                        }
                        if (pair.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }
            // the readings, and the way in
            Row(
                Modifier.fillMaxWidth().heightIn(min = 52.dp)
                    .padding(start = 12.dp, end = 12.dp, top = if (cells.isEmpty()) 0.dp else 12.dp)
                    .then(if (cells.isEmpty()) Modifier else Modifier.lineAbove())
                    .padding(start = 4.dp, top = if (cells.isEmpty()) 0.dp else 11.dp, bottom = if (cells.isEmpty()) 0.dp else 13.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(Modifier.weight(1f), Arrangement.SpaceBetween) {
                    state.readings.forEach { Text(it, style = text(13.0, 500, Color(0xFF3F4A3D), Mono)) }
                }
                Spacer(Modifier.width(8.dp))
                Icon(Ico.Right, 18.dp, Hue.muted)
            }
        }
        Text(
            "Today here", Modifier.padding(top = 14.dp, start = 4.dp).height(30.dp).padding(top = 7.dp),
            style = text(13.0, 400, Hue.soft)
        )
        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color.White)) {
            val cur = home.current
            var first = true
            home.stepsIn(code).forEach { s ->
                val d = home.roomDone(s, code)
                val now = s == cur && !d
                val rows = if (s.byTask) {
                    listOf(Triple(s.mark to s.area, s.title, s.detail))
                } else {
                    s.jobs.getValue(code).map { j -> Triple(j.mark to j.area, j.name, j.at.ifEmpty { j.detail }) }
                }
                rows.forEachIndexed { i, (tile, title, sub) ->
                    // one green Start: the first job, while this room is next
                    TodayRow(tile.first, tile.second, title, sub, d, now && i == 0, !first) { act.start(s, code) }
                    first = false
                }
            }
            if (first) Text(
                "Nothing for you here today", Modifier.padding(horizontal = 14.dp, vertical = 22.dp),
                style = text(13.0, 400, Hue.quiet)
            )
        }
    }
}

@Composable
private fun TodayRow(
    mark: Mark, area: Area, title: String, sub: String, done: Boolean, now: Boolean, line: Boolean,
    onStart: () -> Unit
) = Row(
    Modifier.fillMaxWidth().then(if (line) Modifier.lineAbove() else Modifier).heightIn(min = 64.dp)
        .padding(horizontal = 14.dp, vertical = 10.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    MarkTile(mark, area, 36.dp)
    Spacer(Modifier.width(12.dp))
    Column(Modifier.weight(1f)) {
        Text(title, style = text(16.0, 400, Hue.ink), maxLines = 1, overflow = TextOverflow.Ellipsis)
        if (sub.isNotEmpty()) {
            Text(sub, style = text(13.0, 400, Hue.quiet), maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
    Spacer(Modifier.width(12.dp))
    if (done) Row(
        Modifier.padding(end = 4.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        GlyphIcon(Glyph.Tick, 16.dp, Hue.doneInk, 2.4f)
        Text("Done", style = text(14.0, 400, Hue.doneInk))
    } else Box(
        Modifier.height(44.dp).clip(RoundedCornerShape(12.dp)).background(if (now) Hue.go else Hue.grey)
            .clickable(onClick = onStart)
            .padding(horizontal = 18.dp).semantics { contentDescription = "Start $title" },
        Alignment.Center,
    ) { Text("Start", style = if (now) text(15.0, 500, Color.White) else text(15.0, 400, Hue.ink)) }
}

