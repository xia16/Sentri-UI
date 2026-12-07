package com.sentri.home.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import com.sentri.design.Mono
import com.sentri.design.text
import com.sentri.home.model.Box
import com.sentri.home.model.Day
import com.sentri.home.model.Decor
import com.sentri.home.model.Focus
import com.sentri.home.model.Grouping
import com.sentri.home.model.Room
import com.sentri.home.model.View

/** How a room is marked on the map for what is in focus. */
internal sealed interface Badge {
    data object None : Badge
    data object Tick : Badge
    data class Number(val n: Int, val now: Boolean = false) : Badge
}

internal data class RoomLook(val faded: Boolean, val ring: Color?, val dashed: Boolean, val badge: Badge)

/**
 * What the map shows on a room. At rest: no numbers anywhere, the next step's rooms outlined, a tick on rooms
 * whose visits are all done. A step chosen or started: only that step's rooms, numbered in walking order.
 */
internal fun Day.look(r: Room): RoomLook {
    val f = focus
    return when (f) {
        Focus.Day, is Focus.InRoom -> {
            val inNext = next?.rooms?.contains(r.id) == true
            val sel = f is Focus.InRoom && f.room == r.id
            RoomLook(false, if (sel) Hue.ink else if (inNext) Hue.blue else null, inNext && !sel,
                if (roomFinished(r.id)) Badge.Tick else Badge.None)
        }
        is Focus.Chosen, is Focus.Doing -> {
            val s = step(if (f is Focus.Chosen) f.step else (f as Focus.Doing).step)
            val i = s.rooms.indexOf(r.id)
            if (i < 0) return RoomLook(true, null, false, Badge.None)
            val doing = f is Focus.Doing
            when {
                s.grouping == Grouping.ByRoom -> RoomLook(false, Hue.blue, false, Badge.None)
                roomDone(s, r.id) -> RoomLook(false, null, false, Badge.Tick)
                doing && here(s) == r.id -> RoomLook(false, Hue.blue, false, Badge.Number(i + 1, now = true))
                doing && after(s) == r.id -> RoomLook(false, Hue.blue, true, Badge.Number(i + 1))
                else -> RoomLook(false, null, false, Badge.Number(i + 1))
            }
        }
    }
}

/** The farm, drawn as the farm laid it out, never turned. One finger pans, two zoom, a tap picks a room. */
@Composable
internal fun FarmMap(
    day: Day,
    view: View,
    modifier: Modifier,
    labelsFrom: Float,
    onMove: (pan: Offset, zoom: Float, at: Offset) -> Unit,
    onRoom: (String) -> Unit,
) {
    val measurer = rememberTextMeasurer(240)
    val now by rememberUpdatedState(view)
    val move by rememberUpdatedState(onMove)
    val tap by rememberUpdatedState(onRoom)
    Canvas(
        modifier
            .pointerInput(Unit) {
                detectTransformGestures { at, pan, zoom, _ -> move(pan / density, zoom, at / density) }
            }
            .pointerInput(day.farm) {
                detectTapGestures { p ->
                    val fx = now.toFarmX(p.x / density)
                    val fy = now.toFarmY(p.y / density)
                    day.farm.rooms.firstOrNull { it.box.contains(fx, fy) }?.let { tap(it.id) }
                }
            }
    ) {
        drawRect(Hue.ground)
        val d = density
        fun rect(b: Box) = Offset(view.toScreenX(b.x) * d, view.toScreenY(b.y) * d) to Size(b.w * view.scale * d, b.h * view.scale * d)
        fun visible(b: Box) = view.toScreenX(b.right) * d > -40 && view.toScreenX(b.x) * d < size.width + 40 &&
            view.toScreenY(b.bottom) * d > -40 && view.toScreenY(b.y) * d < size.height + 40
        val s = view.scale * d
        // around the farm: fields and trees, nothing that could mislead
        day.farm.decor.forEach { dec ->
            when (dec) {
                is Decor.Field -> if (visible(dec.box)) {
                    val (o, sz) = rect(Box(dec.box.x + 8, dec.box.y + 8, dec.box.w - 16, dec.box.h - 16))
                    drawRoundRect(Hue.field, o, sz, CornerRadius(14 * s))
                    clipRect(o.x, o.y, o.x + sz.width, o.y + sz.height) {
                        val step = 18 * s
                        if (dec.across) {
                            var y = o.y
                            while (y < o.y + sz.height) { drawRect(Hue.stripe, Offset(o.x, y), Size(sz.width, step / 2)); y += step }
                        } else {
                            var x = o.x
                            while (x < o.x + sz.width) { drawRect(Hue.stripe, Offset(x, o.y), Size(step / 2, sz.height)); x += step }
                        }
                    }
                }
                is Decor.Tree -> {
                    val c = Offset(view.toScreenX(dec.x) * d, view.toScreenY(dec.y) * d)
                    val r = dec.r * s
                    drawCircle(Hue.shade, r, c + Offset(2 * s, 5 * s))
                    drawCircle(Brush.radialGradient(listOf(Hue.leafLight, Hue.leaf), c - Offset(r * .3f, r * .35f), r * 1.3f), r, c)
                }
            }
        }
        // buildings: raised white boxes; the gaps between rooms are the corridors
        day.farm.buildings.forEach { b ->
            if (!visible(b.box)) return@forEach
            val (o, sz) = rect(b.box)
            val cr = CornerRadius(minOf(10 * s, 14 * d))
            drawRoundRect(Hue.buildingFoot, o + Offset(0f, 3 * d), sz, cr)
            drawRoundRect(Hue.building, o, sz, cr)
            drawRoundRect(Hue.buildingEdge, o, sz, cr, style = Stroke(1.5f * d))
        }
        day.farm.rooms.forEach { r -> if (visible(r.box)) room(r, day.look(r), view, measurer) }
        // building names, above each box; kept on screen while the box is
        day.farm.buildings.forEach { b ->
            if (!visible(b.box)) return@forEach
            val x = maxOf(view.toScreenX(b.box.x) * d, 12 * d)
            val y = view.toScreenY(b.box.y) * d - 22 * d
            if (y < labelsFrom * d) return@forEach
            val l = measurer.measure(b.name, text(13.0, 600, Hue.ink), softWrap = false, maxLines = 1)
            if (x + l.size.width < minOf(view.toScreenX(b.box.right) * d, size.width - 8 * d)) drawText(l, topLeft = Offset(x, y))
        }
    }
}

private fun DrawScope.room(r: Room, look: RoomLook, view: View, measurer: TextMeasurer) {
    val d = density
    val s = view.scale * d
    val o = Offset(view.toScreenX(r.box.x) * d + 2 * d, view.toScreenY(r.box.y) * d + 2 * d)
    val sz = Size(r.box.w * s - 4 * d, r.box.h * s - 4 * d)
    val t = if (r.mine) r.kind.tint() else Other
    val alpha = if (look.faded) .38f else 1f
    val cr = CornerRadius(minOf(8 * s, 10 * d))
    drawRoundRect(t.fill.copy(alpha = alpha), o, sz, cr)
    drawRoundRect(t.edge.copy(alpha = alpha), o, sz, cr, style = Stroke(1f * d))
    look.ring?.let { c ->
        val w = if (c == Hue.ink) 3f * d else 2.5f * d
        drawRoundRect(c, o, sz, cr, style = Stroke(w, pathEffect = if (look.dashed) PathEffect.dashPathEffect(floatArrayOf(7 * d, 5 * d)) else null))
    }
    // the name: the code when the room is narrow, the full name when it fits
    val full = sz.width >= 116 * d
    val label = if (full) r.name else r.code
    drawText(measurer, label, o + Offset(8 * d, 6 * d), text(13.0, 600, t.ink.copy(alpha = alpha)), maxLines = 1,
        size = Size(maxOf(sz.width - 12 * d, 1f), 20 * d))
    // someone else's room: their face, bottom right
    r.worker?.let { p ->
        val pt = p.tint()
        val fs = 24 * d
        if (sz.width > 52 * d && sz.height > 52 * d) {
            val fo = o + Offset(sz.width - fs - 5 * d, sz.height - fs - 5 * d)
            drawRoundRect(pt.fill.copy(alpha = alpha), fo, Size(fs, fs), CornerRadius(8 * d))
            val l = measurer.measure(p.initials, text(11.0, 700, pt.ink.copy(alpha = alpha)))
            drawText(l, topLeft = fo + Offset((fs - l.size.width) / 2, (fs - l.size.height) / 2))
        }
    }
    // the badge: a tick, or the room's number inside the chosen step
    val bs = 26 * d
    // bottom right: the corner a face takes on someone else's room, and badges are only ever on yours
    val bc = o + Offset(sz.width - bs / 2 - 6 * d, sz.height - bs / 2 - 6 * d)
    when (val b = look.badge) {
        Badge.None -> {}
        Badge.Tick -> {
            drawCircle(Color.White, bs / 2 + 2 * d, bc)
            drawCircle(Hue.done, bs / 2, bc)
            drawTick(bc, bs * .42f)
        }
        is Badge.Number -> {
            if (b.now) drawCircle(Hue.blueSoft, bs / 2 + 6 * d, bc)
            drawCircle(if (b.now) Color.White else Hue.ink, bs / 2 + 2 * d, bc)
            drawCircle(if (b.now) Hue.blue else Color.White, bs / 2, bc)
            val l = measurer.measure(b.n.toString(), TextStyle(color = if (b.now) Color.White else Hue.ink,
                fontSize = text(13.0).fontSize, fontFamily = Mono))
            drawText(l, topLeft = bc - Offset(l.size.width / 2f, l.size.height / 2f))
        }
    }
}

private fun DrawScope.drawTick(c: Offset, w: Float) {
    val p = androidx.compose.ui.graphics.Path().apply {
        moveTo(c.x - w * .5f, c.y)
        lineTo(c.x - w * .12f, c.y + w * .38f)
        lineTo(c.x + w * .5f, c.y - w * .36f)
    }
    drawPath(p, Hue.doneInk, style = Stroke(2.6f * density, cap = androidx.compose.ui.graphics.StrokeCap.Round,
        join = androidx.compose.ui.graphics.StrokeJoin.Round))
}
