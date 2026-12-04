package com.sentri.heatcheck.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.Look
import com.sentri.design.Mono
import com.sentri.design.Sans
import com.sentri.design.solid
import com.sentri.design.text
import com.sentri.heatcheck.R
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Place
import com.sentri.heatcheck.model.Room

private val R12 = RoundedCornerShape(12.dp)
/** One or the other: a trough with the chosen side raised. */
@Composable
internal fun Either(
    second: Boolean,
    modifier: Modifier,
    onPick: (Boolean) -> Unit,
    label: @Composable RowScope.(Boolean) -> Unit,
) = Row(modifier.clip(RoundedCornerShape(16.dp)).background(Color(0xFFE0E5DA)).padding(4.dp)) {
    listOf(false, true).forEach { side ->
        Row(
            Modifier
                .weight(1f)
                .fillMaxHeight()
                .then(if (side == second) Modifier.shadow(2.dp, R12).background(Color.White) else Modifier)
                .clip(R12)
                .selectable(side == second, role = Role.Tab) { onPick(side) },
            Arrangement.spacedBy(7.dp, Alignment.CenterHorizontally),
            Alignment.CenterVertically,
        ) { label(side) }
    }
}

/**
 * The top of an open pen: its name, and its stalls or its loose sows. It covers the map's headings before its
 * own words come in.
 */
@Composable
internal fun PenHead(
    check: HeatCheck,
    place: Place,
    top: Dp,
    shown: () -> Float,
    ground: Color,
    onLoose: (Boolean) -> Unit,
) = Row(
    Modifier
        .drawBehind { drawRect(ground, alpha = (shown() * 5).coerceIn(0f, 1f)) }
        .graphicsLayer { alpha = ((shown() - .5f) * 2).coerceIn(0f, 1f) }
        .fillMaxWidth()
        .height(top + TABS)
        .solid()
        .padding(start = 8.dp, end = 8.dp, top = top + 2.dp, bottom = 8.dp),
    Arrangement.spacedBy(12.dp),
    Alignment.CenterVertically,
) {
    val loose = check.due(check.room.spot(place))
    val stalls = check.dueStalls(place)
    if (place != check.room.onlyPen)
        Text(place.label, Modifier.padding(start = 8.dp), style = text(20.0, 700))
    @Composable fun count(n: Int, checked: Boolean) {
        if (n > 0) Left(n) else if (checked) Icon(Ico.Tick, 17.dp, Look.doneInk, 3f)
    }
    if (place.stalls == 0) count(loose, check.checksLoose(place))
    else Either(check.loose, Modifier.weight(1f).fillMaxHeight(), onLoose) { side ->
        Text(
            stringResource(if (side) R.string.loose_title else R.string.stalls),
            style = text(16.0, 600, if (side == check.loose) Look.ink else Look.quietInk),
        )
        count(if (side) loose else stalls, if (side) check.checksLoose(place) else check.checksStalls(place))
    }
}

/** Sows left to check off the screen, waiting in the alley at the side they are on. */
@Composable
internal fun Beyond(check: HeatCheck, view: BoardView) {
    val off by remember(check, view) { derivedStateOf { view.beyond(check) } }
    val density = LocalDensity.current
    fun px(v: Dp) = with(density) { v.toPx() }
    off.forEach { (side, spots) ->
        val flat = side == Ico.Left || side == Ico.Right
        val w = if (flat) 60.dp else 40.dp
        val h = if (flat) 44.dp else 52.dp
        val parts: @Composable () -> Unit = {
            if (side == Ico.Left || side == Ico.Up) Icon(side, 16.dp, Color.White, 2.8f)
            Text("${spots.size}", style = text(16.0, 700, Color.White))
            if (side == Ico.Right || side == Ico.Down) Icon(side, 16.dp, Color.White, 2.8f)
        }
        Box(
            Modifier
                .graphicsLayer {
                    val way = view.inside() ?: Rect.Zero
                    alpha =
                        if (way.isEmpty || view.q.value < 1f || view.slide > 0f || view.held != null) 0f
                        else 1 - view.spin / 180f
                    translationX = when (side) {
                        Ico.Left -> px(12.dp)
                        Ico.Right -> view.width - px(72.dp)
                        else -> way.center.x - px(20.dp)
                    }
                    translationY = when (side) {
                        Ico.Up -> view.tabs + px(4.dp)
                        Ico.Down -> view.height - view.foot - px(60.dp)
                        else -> way.center.y - px(22.dp)
                    }
                }
                .size(w, h)
                .clip(R12)
                .background(Look.ink)
                .clickable { view.bring(spots) },
            Alignment.Center,
        ) {
            if (flat) Row(
                horizontalArrangement = Arrangement.spacedBy(4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) { parts() }
            else Column(horizontalAlignment = Alignment.CenterHorizontally) { parts() }
        }
    }
}

/** Over the map: each row with what is left in it. Rows off the side wait at that edge. */
@Composable
internal fun Header(check: HeatCheck, frame: Frame, view: BoardView, top: Dp, modifier: Modifier) = Box(
    modifier
        .fillMaxWidth()
        .height(top + if (frame.plan.heads.isEmpty()) 0.dp else HEADS + 10.dp)
        .background(Look.page)
        .solid()
) {
    val dp = view.dp
    // which rows are over the screen, and which wait at its sides: this changes rarely, the sliding itself
    // doesn't come through here
    val sides by remember(frame, frame.plan) { derivedStateOf { waiting(frame, view.width, dp) } }
    // while the room turns, its headings wait
    fun still() = (1 - view.spin / 60f).coerceAtLeast(0f)
    frame.plan.heads.forEachIndexed { i, h ->
        val n = remember(check, h) {
            h.spots.sumOf {
                val room = check.rooms.getValue(it.room)
                if (it.stall != null) check.due(it) else check.due(room, room.place(it.place))
            }
        }
        Row(
            Modifier
                .graphicsLayer {
                    translationX = h.left - frame.x
                    translationY = (top + 4.dp).toPx()
                    alpha = if (i in sides) still() else 0f
                }
                .size((h.width / dp).dp, HEADS),
            Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
            Alignment.CenterVertically,
        ) {
            Text(
                h.label,
                maxLines = 1,
                softWrap = false,
                style = text(if (h.label.length > 1) 19.0 else 25.0, 700),
            )
            if (n > 0) Left(n)
        }
    }

    @Composable fun more(heads: List<Head>, right: Boolean) {
        if (heads.isNotEmpty()) Row(
            Modifier
                .align(if (right) Alignment.TopEnd else Alignment.TopStart)
                .graphicsLayer { alpha = still() }
                .padding(top = top + 4.dp)
                .height(38.dp)
                .clip(
                    if (right) RoundedCornerShape(12.dp, 0.dp, 0.dp, 12.dp)
                    else RoundedCornerShape(0.dp, 12.dp, 12.dp, 0.dp)
                )
                .background(Look.ink)
                .clickable { view.slideTo(right) }
                .padding(horizontal = 10.dp),
            Arrangement.spacedBy(4.dp),
            Alignment.CenterVertically,
        ) {
            if (!right) Icon(Ico.Left, 16.dp, Color.White, 2.8f)
            Text(heads.joinToString(" · ") { it.label }, style = text(16.0, 700, Color.White))
            if (right) Icon(Ico.Right, 16.dp, Color.White, 2.8f)
        }
    }
    if (frame.plan.heads.isNotEmpty()) {
        more(frame.plan.heads.take(if (sides.isEmpty()) 0 else sides.first), false)
        more(frame.plan.heads.drop(if (sides.isEmpty()) 0 else sides.last + 1), true)
    }
}

/** The rows whose headings show. One that would sit under the waiting ones waits with them. */
private fun waiting(frame: Frame, width: Float, dp: Float): IntRange {
    val mid = { h: Head -> h.left + h.width / 2 - frame.x }
    val edge = 34 * dp
    val lo = if (frame.plan.heads.any { mid(it) < edge }) 84 * dp else edge
    val hi = width - if (frame.plan.heads.any { mid(it) > width - edge }) 100 * dp else edge
    val a = frame.plan.heads.indexOfFirst { mid(it) in lo..hi }
    return if (a < 0) IntRange.EMPTY else a..frame.plan.heads.indexOfLast { mid(it) in lo..hi }
}

/** The way there: your room (solid), what is between, hers (dashed). */
@Composable
internal fun Way(rooms: List<Room>, tag: String) = Row(
    Modifier.padding(horizontal = EDGE, vertical = 10.dp).fillMaxWidth().height(WAY - 20.dp),
    Arrangement.spacedBy(2.dp, Alignment.CenterHorizontally),
    Alignment.CenterVertically,
) {
    @Composable fun stop(who: String?, name: String, her: Boolean) {
        val ink = if (who != null) Look.todoInk else Look.quietInk
        Column(
            Modifier.weight(1f, false).widthIn(max = 124.dp).fillMaxHeight().fillMaxWidth().drawBehind {
                drawRoundRect(
                    if (who != null) Look.todo else Look.page,
                    cornerRadius = CornerRadius(13.dp.toPx()),
                )
                if (who != null) ring(Rect(Offset.Zero, size).deflate(3.dp.toPx()), density, her, 1f, 12f)
            },
            Arrangement.Center,
            Alignment.CenterHorizontally,
        ) {
            if (who != null) Text(who, style = text(16.0, 600, ink, if (her) Mono else Sans))
            Text(name, textAlign = TextAlign.Center, style = text(14.0, 500, ink))
        }
    }

    @Composable fun then() = Icon(Ico.Right, 16.dp, Look.quietInk, 2.4f)
    val between = rooms.drop(1).dropLast(1)
    stop(stringResource(R.string.you), rooms.first().name, false)
    then()
    if (between.isNotEmpty()) {
        stop(null, between.singleOrNull()?.name ?: stringResource(R.string.rooms, between.size), false)
        then()
    }
    stop(tag, rooms.last().name, true)
}
