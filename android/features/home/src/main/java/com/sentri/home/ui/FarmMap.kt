package com.sentri.home.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import com.sentri.design.text
import com.sentri.home.model.Box
import com.sentri.home.model.Decor
import com.sentri.home.model.Home
import com.sentri.home.model.MapMark
import com.sentri.home.model.Person
import com.sentri.home.model.Room
import com.sentri.home.model.Stage
import com.sentri.home.model.View
import com.sentri.home.model.Window
import com.sentri.home.model.Zoom

/** Below this width a room's job count is just a dot: the number would crowd the code. */
private const val DOT_BELOW = 44f

/**
 * The farm, drawn as the farm laid it out, never turned. One finger pans, two zoom, a tap opens a room. Pinched all
 * the way out is the farm view: the whole farm, short names, people by building; a tap there goes in to a building.
 *
 * What a room carries comes from [Home.mark]: with the plan closed, how many jobs it has (a dot when small); on the
 * plan, its place within the step. People show only on the plan.
 */
@Composable
internal fun FarmMap(
    home: Home,
    view: View,
    win: Window,
    modifier: Modifier,
    onMove: (pan: Offset, zoom: Float, at: Offset) -> Unit,
    onTap: (fx: Float, fy: Float) -> Unit,
    onRelease: () -> Unit = {},
) {
    val measurer = rememberTextMeasurer(400)
    val now by rememberUpdatedState(view)
    val move by rememberUpdatedState(onMove)
    val tap by rememberUpdatedState(onTap)
    val release by rememberUpdatedState(onRelease)
    Canvas(
        modifier
            .pointerInput(Unit) {
                // every finger lifted: the drawer comes back from its fade
                awaitEachGesture {
                    awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                    do {
                        val e = awaitPointerEvent(PointerEventPass.Initial)
                    } while (e.changes.any { it.pressed })
                    release()
                }
            }
            .pointerInput(Unit) {
                detectTransformGestures { at, pan, zoom, _ -> move(pan / density, zoom, at / density) }
            }
            .pointerInput(Unit) {
                detectTapGestures { p -> tap(now.toFarmX(p.x / density), now.toFarmY(p.y / density)) }
            },
    ) {
        drawRect(Hue.ground)
        val d = density
        val far = Zoom.isFarmView(view, home.farm)
        fun rect(b: Box) =
            Offset(view.toScreenX(b.x) * d, view.toScreenY(b.y) * d) to
                Size(b.w * view.scale * d, b.h * view.scale * d)
        fun visible(b: Box) = view.toScreenX(b.right) * d > -40 && view.toScreenX(b.x) * d < size.width + 40 &&
            view.toScreenY(b.bottom) * d > -40 && view.toScreenY(b.y) * d < size.height + 40
        val s = view.scale * d
        // round the farm: fields and trees, nothing that could mislead
        home.farm.decor.forEach { dec ->
            when (dec) {
                is Decor.Field -> if (visible(dec.box)) {
                    val (o, sz) = rect(dec.box)
                    drawRoundRect(Hue.field, o, sz, CornerRadius(10 * s))
                    clipRect(o.x, o.y, o.x + sz.width, o.y + sz.height) {
                        val step = maxOf(6 * d, 16 * s)
                        if (dec.across) {
                            var y = o.y + step
                            while (y < o.y + sz.height) {
                                drawRect(Hue.stripe, Offset(o.x, y), Size(sz.width, step))
                                y += 2 * step
                            }
                        } else {
                            var x = o.x + step
                            while (x < o.x + sz.width) {
                                drawRect(Hue.stripe, Offset(x, o.y), Size(step, sz.height))
                                x += 2 * step
                            }
                        }
                    }
                }
                is Decor.Tree -> {
                    val c = Offset(view.toScreenX(dec.x) * d, view.toScreenY(dec.y) * d)
                    drawCircle(Hue.shade, dec.r * s, c + Offset(0f, 2 * s))
                    drawCircle(Hue.leaf, dec.r * s, c)
                }
            }
        }
        // buildings: raised white boxes; the gaps between rooms are the corridors
        home.farm.buildings.forEach { b ->
            if (!visible(b.box)) return@forEach
            val (o, sz) = rect(b.box)
            val cr = CornerRadius(maxOf(6 * d, 12 * s))
            drawRoundRect(Hue.buildingFoot, o + Offset(0f, 3 * d), sz, cr)
            drawRoundRect(Hue.building, o, sz, cr)
            drawRoundRect(Hue.buildingEdge, o, sz, cr, style = Stroke(1 * d))
        }
        home.farm.rooms.forEach { r -> if (visible(r.box)) room(r, home, view, far, measurer) }
        buildingLabels(home, view, win, far, measurer)
    }
}

private fun DrawScope.room(r: Room, home: Home, view: View, far: Boolean, measurer: TextMeasurer) {
    val d = density
    val o = Offset(view.toScreenX(r.box.x) * d, view.toScreenY(r.box.y) * d)
    val w = r.box.w * view.scale
    val h = r.box.h * view.scale
    val sz = Size(w * d, h * d)
    val t = if (r.mine) r.kind.tint() else Other
    val alpha = if (home.faded(r)) .38f else 1f
    val cr = CornerRadius((if (far) 4 else 8) * d)
    drawRoundRect(t.fill.copy(alpha = alpha), o, sz, cr)
    drawRoundRect(
        t.edge.copy(alpha = alpha), o + Offset(.5f * d, .5f * d), Size(sz.width - d, sz.height - d), cr,
        style = Stroke(1 * d)
    )
    // the room whose page is open: an ink ring round it
    if (home.room == r.code) {
        drawRoundRect(
            Hue.ink, o - Offset(3.5f * d, 3.5f * d), Size(sz.width + 7 * d, sz.height + 7 * d),
            CornerRadius(cr.x + 3 * d), style = Stroke(3 * d)
        )
    }
    // the name: the code when the room is narrow, the full name when it fits
    val showLabel = if (far) w >= 24 && h >= 18 else w >= 30
    if (showLabel) {
        val label = if (w >= 116 && !far) r.name else r.code
        val lp = if (far) Offset(4 * d, 3 * d) else Offset(8 * d, 6 * d)
        drawText(measurer, label, o + lp, text(if (far) 11.0 else 13.0, 500, t.ink.copy(alpha = alpha)), maxLines = 1,
            overflow = TextOverflow.Clip, size = Size(maxOf(sz.width - lp.x - 4 * d, 1f), 20 * d))
    }
    // the room in view on the step picked (its card in the middle of the row): ringed in blue
    if (home.inView(r)) {
        drawRoundRect(
            Hue.you, o - Offset(1.5f * d, 1.5f * d), Size(sz.width + 3 * d, sz.height + 3 * d),
            CornerRadius(cr.x + 1.5f * d), style = Stroke(3 * d)
        )
    }
    // who else is in: only on a step, and only where a face fits (a bare count would read as an order number)
    if (home.showPeople && !far && r.people.isNotEmpty() && w >= 60 && h >= 52) {
        val max = if (w >= (if (r.mine) 72 else 64)) 2 else 1
        val all = r.people.size + if (r.mine) 1 else 0
        if (max > 1 || all <= 1) faces(r.people, max, r.mine, measurer, o + Offset(sz.width - 6 * d, sz.height - 6 * d), 24f)
    }
    when (val m = home.mark(r)) {
        MapMark.None -> {}
        is MapMark.Count -> if (home.room != r.code) {
            if (far || w < DOT_BELOW) {
                val c = o + Offset(sz.width - (if (far) 8 else 11) * d, (if (far) 8 else 11) * d)
                drawCircle(Color.White, 6 * d, c)
                drawCircle(Hue.ink, 4 * d, c)
            } else {
                // free flow: how many jobs the room still has, no order, nothing blue
                val c = o + Offset(sz.width - 18 * d, 18 * d)
                drawCircle(Color.White, 12 * d, c)
                drawCircle(Hue.hollow, 11.25f * d, c, style = Stroke(1.5f * d))
                centred(measurer, "${m.jobs}", c, text(13.0, 500, Hue.ink))
            }
        }
        is MapMark.Order -> {
            val z = (if (far) 18 else 26) * d
            val tl = o + Offset(sz.width - z - (if (far) 3 else 6) * d, (if (far) 3 else 6) * d)
            val c = tl + Offset(z / 2, z / 2)
            val rr = CornerRadius(7 * d)
            when (m.at) {
                Stage.Done -> {
                    drawRoundRect(Hue.done, tl, Size(z, z), CornerRadius(z * .28f))
                    glyph(Glyph.Tick, z * .55f, Hue.doneInk, c.x - z * .275f, c.y - z * .275f, 3f)
                }
                Stage.Now -> {
                    drawRoundRect(Hue.halo, tl - Offset(4 * d, 4 * d), Size(z + 8 * d, z + 8 * d), CornerRadius(11 * d))
                    drawRoundRect(Hue.you, tl, Size(z, z), rr)
                    centred(measurer, "${m.n}", c, text(if (far) 11.0 else 13.0, 500, Color.White))
                }
                Stage.Later -> {
                    drawRoundRect(Hue.ink, tl - Offset(2 * d, 2 * d), Size(z + 4 * d, z + 4 * d), CornerRadius(9 * d))
                    drawRoundRect(Color.White, tl, Size(z, z), rr)
                    centred(measurer, "${m.n}", c, text(if (far) 11.0 else 13.0, 500, Hue.ink))
                }
            }
        }
    }
}

private fun DrawScope.centred(measurer: TextMeasurer, s: String, c: Offset, style: TextStyle) {
    val l = measurer.measure(s, style)
    drawText(l, topLeft = c - Offset(l.size.width / 2f, l.size.height / 2f))
}

/** Faces drawn right to left from [br] (bottom right). You first in a shared room of yours; past [max], a count. */
private fun DrawScope.faces(
    people: List<Person>, max: Int, withYou: Boolean, measurer: TextMeasurer, br: Offset, sizeDp: Float
) {
    val d = density
    val z = sizeDp * d
    val all: List<Person?> = (if (withYou) listOf(null) else emptyList<Person?>()) + people
    val shown = if (all.size > max) all.take(max - 1) else all
    val more = all.size - shown.size
    val items = shown.map { p -> p?.initials ?: "You" } +
        if (more > 0) listOf(if (shown.isEmpty()) "${all.size}" else "+$more") else emptyList()
    val styles = shown.map { p -> if (p == null) text(11.0, 500, Color.White) else text(11.0, 500, p.tint().ink) } +
        if (more > 0) listOf(text(11.0, 500, if (withYou) Hue.blueInk else Hue.ink)) else emptyList()
    val layouts = items.zip(styles).map { (s, st) -> measurer.measure(s, st) }
    val widths = layouts.mapIndexed { i, l -> if (items[i] == "You") maxOf(z, l.size.width + 12 * d) else z }
    var x = br.x - (widths.sum() + 3 * d * (widths.size - 1))
    val y = br.y - z
    layouts.forEachIndexed { i, l ->
        val w = widths[i]
        val p = shown.getOrNull(i)
        val isMore = i >= shown.size
        val fill = when {
            isMore -> Color.White
            p == null -> Hue.you
            else -> p.tint().fill
        }
        drawRoundRect(fill, Offset(x, y), Size(w, z), CornerRadius(8 * d))
        if (isMore) {
            drawRoundRect(
                if (withYou) Hue.you else Hue.buildingEdge, Offset(x + .75f * d, y + .75f * d),
                Size(w - 1.5f * d, z - 1.5f * d), CornerRadius(8 * d), style = Stroke(1.5f * d)
            )
        }
        drawText(l, topLeft = Offset(x + (w - l.size.width) / 2, y + (z - l.size.height) / 2))
        x += w + 3 * d
    }
}

/**
 * Building names, above each box, drawn last so rooms never cover them. A name never runs into the next building on
 * its row. In the farm view the people working in a building follow its name (on the plan); they give way first,
 * then the name takes its short form.
 */
private fun DrawScope.buildingLabels(home: Home, view: View, win: Window, far: Boolean, measurer: TextMeasurer) {
    val d = density
    val style = text(13.0, 500, Hue.label).copy(shadow = Shadow(Hue.ground, Offset.Zero, 6f))
    home.farm.buildings.forEach { b ->
        val x = view.toScreenX(b.box.x)
        val y = view.toScreenY(b.box.y)
        val w = b.box.w * view.scale
        if (x + w < 0 || x > win.w || y - 22 > size.height / d) return@forEach
        if (y - 22 < win.top + 38 && !far) return@forEach   // under the place pill: hidden, the pill already names it
        val right = (listOf(win.w - 6) + home.farm.buildings
            .filter { o -> o != b && o.box.x > b.box.x && o.box.y < b.box.y + 40 && o.box.bottom > b.box.y }
            .map { o -> view.toScreenX(o.box.x) - 8 }).min()
        val room = right - maxOf(6f, if (far) x - 36 else x)
        val people = if (home.showPeople) home.farm.roomsIn(b.name).flatMap { it.people }.distinct() else emptyList()
        // the name first, people after it; people give way first (3, then 1 and a count, then none), then the short
        // name
        var name = b.name
        var max = 0
        var fitW = room
        val names = if (far) listOf(b.name, b.short) else listOf(b.name)
        val maxes = if (far) listOf(3, 2, 0) else listOf(0)
        run search@{
            names.forEach { n ->
                maxes.forEach { m ->
                    val nw = measurer.measure(n, style).size.width / d
                    val fw = if (m > 0 && people.isNotEmpty()) minOf(people.size, m) * 23f + 5 else 0f
                    if (nw + fw <= room) {
                        name = n
                        max = if (people.isEmpty()) 0 else m
                        fitW = nw + fw
                        return@search
                    }
                }
            }
            name = names.last(); max = 0
        }
        val lx = if (far) maxOf(6f, minOf(x, right - fitW)) else maxOf(6f, x)
        val l = measurer.measure(name, style, maxLines = 1, overflow = TextOverflow.Ellipsis,
            constraints = androidx.compose.ui.unit.Constraints(maxWidth = maxOf(1, ((right - lx) * d).toInt())))
        val top = (y - 21) * d
        drawText(l, topLeft = Offset(lx * d, top))
        if (max > 0) {
            val fx = lx + l.size.width / d + 5 + (minOf(people.size, max).let { n -> n * 23f - 3 })
            faces(people, max, false, measurer, Offset(fx * d, top + 19 * d), 20f)
        }
    }
}
