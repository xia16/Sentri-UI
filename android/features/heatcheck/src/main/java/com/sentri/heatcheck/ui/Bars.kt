package com.sentri.heatcheck.ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.Look
import com.sentri.design.SquareButton
import com.sentri.design.bar
import com.sentri.design.plainTap
import com.sentri.design.solid
import com.sentri.design.text
import com.sentri.heatcheck.R
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Note
import com.sentri.heatcheck.model.Spot
import com.sentri.heatcheck.model.shortTag

@Composable
internal fun BarButton(i: Ico, label: String, onClick: () -> Unit) = Box(
    Modifier.size(FIND).bar(18.dp).clip(RoundedCornerShape(18.dp)).clickable(onClick = onClick).semantics {
        contentDescription = label
    },
    Alignment.Center,
) { Icon(i, 22.dp, Look.ink, 2.4f) }

@Composable
internal fun Find(modifier: Modifier, onSearch: () -> Unit, onScan: () -> Unit) = Row(
    modifier
        .height(FIND)
        .bar(18.dp)
        .clip(RoundedCornerShape(18.dp))
        .clickable(onClick = onSearch)
        .padding(start = 14.dp, end = 7.dp),
    Arrangement.spacedBy(9.dp),
    Alignment.CenterVertically,
) {
    Icon(Ico.Search, 18.dp, Look.quiet)
    Text(
        stringResource(R.string.find),
        Modifier.weight(1f),
        maxLines = 1,
        softWrap = false,
        style = text(15.5, 400, Look.quiet),
    )
    Row(
        Modifier
            .height(40.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(Look.todo)
            .clickable(onClick = onScan)
            .padding(horizontal = 11.dp),
        Arrangement.spacedBy(6.dp),
        Alignment.CenterVertically,
    ) {
        Icon(Ico.Scan, 17.dp, Look.todoInk)
        Text(
            stringResource(R.string.scan),
            maxLines = 1,
            softWrap = false,
            style = text(14.0, 600, Look.todoInk),
        )
    }
}

/** Turns the room. The blue end points at the room's far end. */
@Composable
internal fun Compass(degrees: Float, onClick: () -> Unit) {
    val a by animateFloatAsState(degrees, spring(stiffness = 120f))
    val label = stringResource(R.string.turn)
    Box(
        Modifier
            .size(FIND)
            .bar(18.dp)
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
            .semantics { contentDescription = label },
        Alignment.Center,
    ) {
        Canvas(Modifier.size(28.dp)) {
            fun half(tip: Float, c: Color) = drawPath(
                Path().apply {
                    moveTo(size.width / 2, size.height * tip)
                    lineTo(size.width * .72f, size.height / 2)
                    lineTo(size.width * .28f, size.height / 2)
                    close()
                },
                c,
            )
            rotate(a) {
                half(.05f, Look.blue)
                half(.95f, Color(0xFFCFD6C8))
            }
        }
    }
}

@Composable
internal fun HomeCard(
    check: HeatCheck,
    onLeave: () -> Unit,
    onRooms: () -> Unit,
    onMissing: () -> Unit,
    onFinish: () -> Unit,
    onRoom: (String) -> Unit,
    modifier: Modifier,
) = Column(
    modifier.fillMaxWidth().height(CARD).bar(20.dp).padding(start = 16.dp, end = 10.dp, top = 9.dp),
    Arrangement.spacedBy(6.dp),
) {
    val left = check.left
    val lost = check.notFound.size
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Column(Modifier.weight(1f)) {
            Text(stringResource(R.string.heat_check), maxLines = 1, style = text(17.0, 700))
            Row(
                Modifier.height(32.dp).plainTap(onRooms),
                Arrangement.spacedBy(5.dp),
                Alignment.CenterVertically,
            ) {
                if (left > 0) Left(left) else Icon(Ico.Tick, 18.dp, Look.doneInk, 3f)
                Text(
                    stringResource(if (left > 0) R.string.to_check_in else R.string.checked_in) +
                        " " +
                        check.room.name,
                    maxLines = 1,
                    softWrap = false,
                    style = text(14.0, 400, Look.quietInk),
                )
                Icon(Ico.Down, 14.dp, Look.quietInk, 2.4f)
            }
        }
        if (lost > 0 && left > 0) Box(
            Modifier
                .height(44.dp)
                .clip(RoundedCornerShape(13.dp))
                .background(Look.still)
                .clickable(onClick = onMissing)
                .padding(horizontal = 11.dp),
            Alignment.Center,
        ) {
            Text(
                stringResource(R.string.not_found, lost),
                maxLines = 1,
                softWrap = false,
                style = text(14.0, 600),
            )
        }
        if (left == 0) check.nextRoom.let { to ->
            Box(
                Modifier
                    .height(44.dp)
                    .clip(RoundedCornerShape(13.dp))
                    .background(if (to != null) Look.todo else Look.done)
                    .clickable { if (to != null) onRoom(to) else onFinish() }
                    .padding(horizontal = 15.dp),
                Alignment.Center,
            ) {
                Text(
                    stringResource(if (to != null) R.string.next_room else R.string.finish),
                    style = text(15.0, 600, if (to != null) Look.todoInk else Look.doneInk),
                )
            }
        }
        SquareButton(Ico.Close, stringResource(R.string.leave), onLeave)
    }
    Row(Modifier.padding(end = 4.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically) {
        Text("${check.inHeat}", style = text(17.0, 700))
        Text(stringResource(R.string.in_heat_count), style = text(13.0, 400, Look.quietInk))
        val part by animateFloatAsState((check.inHeat / check.room.target.toFloat()).coerceAtMost(1f))
        Box(
            Modifier.weight(1f).height(8.dp).drawBehind {
                val r = CornerRadius(size.height / 2)
                drawRoundRect(Color(0xFFE8EDDF), cornerRadius = r)
                drawRoundRect(Look.doneMark, size = Size(size.width * part, size.height), cornerRadius = r)
            }
        )
        Text(stringResource(R.string.target, check.room.target), style = text(13.0, 400, Look.quietInk))
    }
}

/** A dark line that fades, with Undo when something changed. */
@Composable
internal fun Toast(check: HeatCheck, note: Note, onUndo: () -> Unit, modifier: Modifier) = Row(
    modifier
        .shadow(10.dp, RoundedCornerShape(16.dp))
        .background(Look.ink, RoundedCornerShape(16.dp))
        .solid()
        .padding(start = 16.dp, end = if (check.undo != null) 6.dp else 16.dp)
        .height(52.dp),
    Arrangement.spacedBy(10.dp),
    Alignment.CenterVertically,
) {
    val tag = { id: String -> check.sows.getValue(id).tag }
    val good = note is Note.IsIn || note is Note.Moved || note is Note.Checked
    Icon(
        if (good) Ico.Tick else Ico.Missing,
        18.dp,
        if (good) Color(0xFF9FD08B) else Color(0xFFF2CE7A),
        if (good) 3f else 2f,
    )

    fun loose(spot: Spot) = spot.stall == null && !check.rooms.getValue(spot.room).place(spot.place).isStall
    Text(
        when (note) {
            is Note.IsIn ->
                if (loose(note.spot)) stringResource(R.string.is_loose, tag(note.sow))
                else stringResource(R.string.is_in, tag(note.sow), spotName(check, note.spot))
            is Note.Moved ->
                if (note.lost != null)
                    stringResource(
                        R.string.moved_lost,
                        tag(note.sow),
                        spotName(check, note.spot),
                        tag(note.lost),
                    )
                else if (loose(note.spot)) stringResource(R.string.is_loose, tag(note.sow))
                else stringResource(R.string.is_in, tag(note.sow), spotName(check, note.spot))
            is Note.NotFound -> stringResource(R.string.note_not_found, tag(note.sow))
            is Note.Checked -> stringResource(R.string.note_checked, note.count)
            is Note.NoPlace -> stringResource(R.string.note_no_place, tag(note.sow))
            is Note.Gone -> stringResource(R.string.note_gone, shortTag(note.tag), note.how)
            is Note.Unknown -> stringResource(R.string.note_unknown, shortTag(note.tag))
        },
        maxLines = 1,
        softWrap = false,
        style = text(15.0, 600, Color.White),
    )
    if (check.undo != null) Box(
        Modifier
            .height(40.dp)
            .clip(RoundedCornerShape(11.dp))
            .background(Color(0xFF434B42))
            .clickable(onClick = onUndo)
            .padding(horizontal = 14.dp),
        Alignment.Center,
    ) { Text(stringResource(R.string.undo), style = text(15.0, 600, Color.White)) }
}
