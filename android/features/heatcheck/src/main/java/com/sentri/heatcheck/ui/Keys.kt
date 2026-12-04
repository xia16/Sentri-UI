package com.sentri.heatcheck.ui

import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.drawText
import androidx.compose.ui.unit.Density
import androidx.compose.ui.util.lerp
import com.sentri.design.Ico
import com.sentri.design.Look
import com.sentri.design.Mono
import com.sentri.design.Sans
import com.sentri.design.icon
import com.sentri.design.text
import com.sentri.heatcheck.model.Answer
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.NoTag
import com.sentri.heatcheck.model.Place
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.model.Spot
import com.sentri.heatcheck.model.name
import com.sentri.heatcheck.model.put
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** Measured text, kept, so a moving board never measures anything twice. */
internal class Words(
    private val measurer: TextMeasurer,
    val density: Density,
    val inHeat: String,
    val signs: String,
    val noTag: String,
    val back: String,
    val looseIn: String,
    val you: String,
) {
    val dp get() = density.density
    private val kept = HashMap<Int, HashMap<String, TextLayoutResult>>()
    fun of(t: String, size: Double, weight: Int, mono: Boolean = false) = kept.getOrPut(
        (size * 2).toInt() * 2000 + weight * 2 + if (mono) 1 else 0
    ) { HashMap() }
        .getOrPut(t) {
            measurer.measure(
                t,
                text(size, weight, family = if (mono) Mono else Sans),
                maxLines = 1,
                softWrap = false,
            )
        }
    fun draw(d: DrawScope, t: TextLayoutResult, color: Color, x: Float, y: Float, alpha: Float = 1f) =
        with(d) { if (alpha > .01f) drawText(t, color, Offset(x, y), alpha) }
}

/**
 * How a key is being handled: [press] 1 = a finger is on it, [land] 0..1 = turning green, [spin] = degrees
 * the room still has to turn, [words] = how much of its text shows.
 */
internal class Touch(
    val press: Float = 0f,
    val land: Float = 1f,
    val spin: Float = 0f,
    val alpha: Float = 1f,
    words: Float = 1f,
) { val text = alpha * words }

private enum class Cap { Due, Done, Still, Empty }

/** The key itself: raised when there is something to do, flat when not, an outline when empty. */
private fun DrawScope.cap(rect: Rect, kind: Cap, round: Float, touch: Touch, dp: Float): Float {
    val c = CornerRadius(round)
    val a = touch.alpha
    if (kind == Cap.Empty) {
        val w = 1.5f * dp
        drawRoundRect(Look.page, rect.topLeft, rect.size, c, alpha = a)
        drawRoundRect(
            if (touch.press > 0) Look.wall else Look.line,
            rect.topLeft + Offset(w / 2, w / 2),
            Size(rect.width - w, rect.height - w),
            c,
            Stroke(w),
            a,
        )
        return 0f
    }

    val up = if (kind == Cap.Due) 1 - touch.press else if (kind == Cap.Done) 1 - touch.land else 0f
    val turn = touch.spin * PI.toFloat() / 180
    val off = Offset(sin(turn), cos(turn)) * (2 * dp * up)
    val face =
        if (kind == Cap.Due) Look.todo
        else if (kind == Cap.Done) lerp(Look.todo, Look.done, touch.land) else Look.still
    if (up > 0 && a == 1f)
        drawRoundRect(
            lerp(face, Look.todoEdge, if (kind == Cap.Due) 1f else up),
            rect.topLeft + off,
            rect.size,
            c,
        )
    drawRoundRect(
        if (touch.press > 0 && kind != Cap.Due) lerp(face, Look.wall, .25f) else face,
        rect.topLeft - off,
        rect.size,
        c,
        alpha = a,
    )
    return -2 * dp * up
}

private fun ink(k: Cap) = when (k) {
    Cap.Due -> Look.todoInk
    Cap.Done -> Look.doneInk
    else -> Look.quiet
}

private fun ink2(k: Cap) = when (k) {
    Cap.Due -> Look.todoInk2
    Cap.Done -> Look.doneInk2
    else -> Look.quiet
}

/** In heat is a full flame, signs an open one. A sow that was checked and is neither has none. */
private fun DrawScope.flame(answer: Answer?, size: Float, c: Color, x: Float, y: Float) {
    if (answer == Answer.InHeat || answer == Answer.Signs)
        icon(Ico.Heat, size, c, 2.4f, x, y, fill = answer == Answer.InHeat)
}

private fun HeatCheck.cap(sow: Sow?) = when {
    sow == null -> Cap.Empty
    isDue(sow) -> Cap.Due
    sow.inCheck -> Cap.Done
    else -> Cap.Still
}

internal fun HeatCheck.fill(sow: Sow?) = when (cap(sow)) {
    Cap.Due -> Look.todo
    Cap.Done -> Look.done
    Cap.Still -> Look.still
    Cap.Empty -> Look.page
}

/** One key on the board: on the map, or a [card] in a row with her ear tag. */
internal fun DrawScope.key(words: Words, check: HeatCheck, spot: Spot, rect: Rect, card: Boolean, touch: Touch) {
    val place = check.rooms.getValue(spot.room).place(spot.place)
    if (spot.stall == null && !place.isStall) return penKey(words, check, spot, place, rect, touch)
    val dp = words.density.density
    val g = check.sow(spot)
    val kind = check.cap(g)
    val answer = g?.let { check.answers[it.id] }
    val inPen = spot.stall != null
    val off = cap(rect, kind, (if (card) 14 else if (inPen) 7 else 13) * dp, touch, dp)
    val put: DrawScope.() -> Unit = {
        val name = words.of(
            if (inPen) "${spot.stall}" else place.label,
            if (inPen && !card) 13.5 else 16.0,
            if (kind == Cap.Due || kind == Cap.Done) 600 else 400,
        )
        if (card && rect.height > rect.width) upright(words, check, g, kind, rect, name, touch.text)
        else if (card) {
            words.draw(
                this,
                name,
                ink2(kind),
                rect.right - 11 * dp - name.size.width,
                rect.top + 9 * dp,
                touch.text,
            )
            if (g != null) lines(words, check, g, kind, rect, g.status, touch.text)
        } else {
            // the name on top, the flame under it
            val thin = rect.width < 50 * dp
            words.draw(
                this,
                name,
                ink(kind),
                if (thin) rect.center.x - name.size.width / 2 else rect.left + 8 * dp,
                if (thin) rect.top + 8 * dp else rect.center.y - name.size.height / 2,
                touch.text,
            )
            flame(
                answer,
                13 * dp,
                ink(kind).copy(alpha = touch.text),
                if (thin) rect.center.x - 6.5f * dp else rect.right - 18 * dp,
                if (thin) rect.top + 28 * dp else rect.center.y - 6.5f * dp,
            )
        }
    }

    // words stay upright while the room turns
    if (touch.spin == 0f && off == 0f) put()
    else rotate(-touch.spin, rect.center) { translate(top = off) { put() } }
}

/**
 * A stall that stands as it does in its pen: its number on top, then her tag and up to three lines about her.
 * Tags stay in one line across the row.
 */
private fun DrawScope.upright(
    words: Words,
    check: HeatCheck,
    sow: Sow?,
    kind: Cap,
    rect: Rect,
    number: TextLayoutResult,
    alpha: Float,
) {
    val dp = words.density.density
    val x = rect.left + 11 * dp
    words.draw(this, number, ink2(kind), x, rect.top + 9 * dp, alpha)
    if (sow == null) return
    val a = check.answers[sow.id]
    val main = if (kind == Cap.Still) Look.quietInk else ink(kind)
    val marked = a == Answer.InHeat || a == Answer.Signs
    val y = rect.bottom - 69 * dp
    words.of(sow.tag, 19.0, 500, true).let { words.draw(this, it, main, x, y - it.size.height, alpha) }
    val lines =
        if (marked) listOf(if (a == Answer.InHeat) words.inHeat else words.signs)
        else sow.about.take(3)
    if (marked) flame(a, 15 * dp, main.copy(alpha = alpha), x - dp, y + 1.5f * dp)
    lines.forEachIndexed { i, t ->
        words.draw(
            this,
            words.of(t, 14.0, if (kind == Cap.Still) 400 else 500),
            if (kind == Cap.Still) Look.quiet else main,
            x + (if (marked) 18 else 0) * dp,
            y + i * 18 * dp,
            alpha,
        )
    }
}

private fun DrawScope.lines(
    words: Words,
    check: HeatCheck,
    sow: Sow,
    kind: Cap,
    rect: Rect,
    status: String,
    alpha: Float,
) {
    val dp = words.density.density
    val a = check.answers[sow.id]
    val main = if (kind == Cap.Still) Look.quietInk else ink(kind)
    val marked = a == Answer.InHeat || a == Answer.Signs
    words.draw(this, words.of(sow.tag, 19.0, 500, true), main, rect.left + 12 * dp, rect.top + 8 * dp, alpha)
    val t = words.of(
        if (!marked) status else if (a == Answer.InHeat) words.inHeat else words.signs,
        14.0,
        if (kind == Cap.Still) 400 else 500,
    )

    val y = rect.bottom - t.size.height - 9 * dp
    if (marked)
        flame(a, 15 * dp, main.copy(alpha = alpha), rect.left + 11 * dp, y + t.size.height / 2 - 7.5f * dp)
    words.draw(
        this,
        t,
        if (kind == Cap.Still) Look.quiet else main,
        rect.left + (if (marked) 30 else 12) * dp,
        y,
        alpha,
    )
}

/** A pen: its name, and what is left to check in it. Nothing left, no number. */
private fun DrawScope.penKey(
    words: Words,
    check: HeatCheck,
    spot: Spot,
    place: Place,
    rect: Rect,
    touch: Touch,
) {
    val dp = words.density.density
    val n = check.due(check.room, place)
    val kind =
        if (n > 0) Cap.Due
        else if (check.pigs(place) == 0) Cap.Empty
        else if (check.checks(place) || spot in check.counted) Cap.Done else Cap.Still
    val off = cap(rect, kind, 13 * dp, touch, dp)
    val c = ink(kind)
    rotate(-touch.spin, rect.center) {
        translate(top = off) {
            val number = if (n > 0) words.of("$n", 26.0, 700) else null
            val nw = number?.size?.width?.toFloat() ?: if (kind == Cap.Done) 22 * dp else 0f
            fun put(x: Float, mid: Float) {
                if (number != null) words.draw(this, number, c, x, mid - number.size.height / 2, touch.text)
                else if (kind == Cap.Done)
                    icon(Ico.Tick, 20 * dp, c.copy(alpha = touch.text), 2.6f, x, mid - 10 * dp)
            }
            run {
                val name = words.of(place.label, 16.0, 600)
                val mid = rect.center.y
                // by the gate, so the aisle shows it
                if (rect.height > 96 * dp) {
                    words.draw(this, name, c, rect.left + 12 * dp, rect.top + 10 * dp, touch.text)
                    put(rect.left + 12 * dp, rect.bottom - 25 * dp)
                } else if (rect.width < 200 * dp) {
                    words.draw(this, name, c, rect.left + 11 * dp, mid - name.size.height / 2, touch.text)
                    put(rect.right - nw - 11 * dp, mid)
                } else if (check.room.leftOfAisle(place) != check.turned) {
                    words.draw(
                        this,
                        name,
                        c,
                        rect.right - name.size.width - 14 * dp,
                        mid - name.size.height / 2,
                        touch.text,
                    )
                    put(rect.right - name.size.width - 28 * dp - nw, mid)
                } else {
                    words.draw(this, name, c, rect.left + 14 * dp, mid - name.size.height / 2, touch.text)
                    put(rect.left + 28 * dp + name.size.width, mid)
                }
            }
        }
    }
}

/** A sow as a key on its own: the loose list, search results, and the card under your finger. */
internal fun DrawScope.sowKey(
    words: Words,
    check: HeatCheck,
    sow: Sow,
    corner: String?,
    on: Boolean,
    rect: Rect = Rect(Offset.Zero, size),
    touch: Touch = Touch(),
) {
    val dp = words.density.density
    val kind = check.cap(sow)
    val off = cap(rect, kind, 13 * dp, touch, dp)
    translate(top = off) {
        lines(
            words,
            check,
            sow,
            kind,
            rect,
            sow.status.takeIf { words.of(it, 14.0, 500).size.width <= rect.width - 24 * dp }
                ?: sow.short,
            touch.text,
        )
        if (corner != null) words.of(corner, 14.0, 500).let {
            words.draw(this, it, ink2(kind), rect.right - it.size.width - 10 * dp, rect.top + 10 * dp)
        }
    }
    if (on) {
        tick(rect, dp)
        ring(rect, dp, false, 1f)
    }
}

internal fun DrawScope.tick(rect: Rect, dp: Float) {
    val b = 20 * dp
    drawRoundRect(
        Look.todoInk,
        Offset(rect.right - b - 8 * dp, rect.top + 9 * dp),
        Size(b, b),
        CornerRadius(6 * dp),
    )
    icon(Ico.Tick, 14 * dp, Color.White, 3.4f, rect.right - b - 5 * dp, rect.top + 12 * dp)
}

/** Pigs without an ear tag. */
internal fun DrawScope.groupKey(words: Words, group: NoTag, due: Boolean, rect: Rect, touch: Touch) {
    val dp = words.density.density
    val kind = if (due) Cap.Due else Cap.Still
    val off = cap(rect, kind, 13 * dp, touch, dp)
    translate(top = off) {
        words.draw(
            this,
            words.of("${group.count} ${words.noTag}", 16.0, 600),
            if (due) Look.todoInk else Look.quietInk,
            rect.left + 12 * dp,
            rect.top + 9 * dp,
            touch.text,
        )
        words.of(group.status, 14.0, 400).let {
            words.draw(
                this,
                it,
                if (due) Look.todoInk else Look.quiet,
                rect.left + 12 * dp,
                rect.bottom - it.size.height - 9 * dp,
                touch.text,
            )
        }
    }
}

/** Room for one more. */
internal fun DrawScope.addKey(rect: Rect, dp: Float, press: Float, on: Boolean) {
    cap(rect, Cap.Empty, 13 * dp, Touch(press), dp)
    icon(Ico.Plus, 22 * dp, Look.todoInk, 2.4f, rect.center.x - 11 * dp, rect.center.y - 11 * dp)
    if (on) ring(rect, dp, false, 1f)
}

/** Where you are (solid), or where a scanned sow is listed (dashed). */
internal fun DrawScope.ring(rect: Rect, dp: Float, dashed: Boolean, alpha: Float, round: Float = 15f) {
    val w = 3 * dp
    drawRoundRect(
        Look.todoInk,
        rect.topLeft - Offset(w / 2, w / 2),
        Size(rect.width + w, rect.height + w),
        CornerRadius(round * dp),
        Stroke(w, pathEffect = if (dashed) PathEffect.dashPathEffect(floatArrayOf(7 * dp, 5 * dp)) else null),
        alpha,
    )
}

/** The same place saying only which it is. */
internal fun DrawScope.quietKey(
    words: Words,
    check: HeatCheck,
    spot: Spot,
    rect: Rect,
    card: Boolean,
    touch: Touch,
) {
    val dp = words.dp
    val inPen = spot.stall != null && !card
    drawRoundRect(Look.still, rect.topLeft, rect.size, CornerRadius((if (inPen) 7 else 14) * dp))
    if (inPen) return
    val t = words.of(if (spot.stall != null) "${spot.stall}" else spot.name(check), 16.0, 400)
    val left = rect.height > rect.width || !check.room.place(spot.place).isStall
    rotate(-touch.spin, rect.center) {
        words.draw(
            this,
            t,
            Look.quiet,
            if (left) rect.left + 11 * dp else rect.right - 11 * dp - t.size.width,
            rect.top + 9 * dp,
            touch.text,
        )
    }
}

/** A place on the small map, and who it is: you (solid), or the sow you looked up (dashed). */
internal fun DrawScope.pin(
    words: Words,
    who: String,
    place: String,
    fill: Color,
    rect: Rect,
    dashed: Boolean,
    above: Boolean,
    edge: Rect,
) {
    val dp = words.dp
    val r = rect.inflate(maxOf(0f, 11 * dp - rect.minDimension / 2))
    drawRoundRect(fill, r.topLeft, r.size, CornerRadius(7 * dp))
    ring(r, dp, dashed, 1f, 8f)
    val a = words.of(who, 16.0, 600, dashed)
    val b = words.of(place, 16.0, 500)
    val pad = 12 * dp
    val w = a.size.width + b.size.width + 8 * dp + 2 * pad
    val h = 36 * dp
    val x = (r.center.x - w / 2).coerceIn(edge.left + pad, edge.right - pad - w)
    val top = r.top - h - 9 * dp
    val low = r.bottom + 9 * dp
    val y = if (above && top >= edge.top || low + h > edge.bottom) top else low
    val ink = if (dashed) Look.todoInk else Look.page
    val round = CornerRadius(12 * dp)
    drawRoundRect(ink, Offset(x, y), Size(w, h), round)
    if (!dashed) drawRoundRect(Look.todoInk, Offset(x, y), Size(w, h), round, Stroke(2 * dp))
    val c = if (dashed) Color.White else Look.todoInk
    words.draw(this, a, c, x + pad, y + h / 2 - a.size.height / 2)
    words.draw(this, b, c, x + pad + a.size.width + 8 * dp, y + h / 2 - b.size.height / 2)
}

/** While a sow is held: a stall she can go into, the one she is over, and the one she came from. */
internal fun DrawScope.target(words: Words, rect: Rect, name: String, over: Boolean, origin: Boolean) {
    val dp = words.density.density
    val w = 2 * dp
    val c = CornerRadius(14 * dp)
    drawRoundRect(if (over) Look.todo else Look.page, rect.topLeft, rect.size, c)
    drawRoundRect(
        if (origin) Look.wall else Look.blue,
        rect.topLeft + Offset(w / 2, w / 2),
        Size(rect.width - w, rect.height - w),
        c,
        Stroke(w, pathEffect = if (origin) PathEffect.dashPathEffect(floatArrayOf(7 * dp, 5 * dp)) else null),
    )
    words.of(name, 16.0, 600).let {
        words.draw(
            this,
            it,
            if (origin) Look.quiet else Look.todoInk,
            if (rect.height > rect.width) rect.left + 11 * dp else rect.right - it.size.width - 11 * dp,
            rect.top + 9 * dp,
        )
    }
    if (over) ring(rect, dp, false, 1f)
}

/** The same for a pen's floor, where she goes loose. In a narrow alley its name runs up the screen. */
internal fun DrawScope.floorTarget(words: Words, rect: Rect, name: String, over: Boolean) {
    val dp = words.density.density
    val w = 2 * dp
    val round = CornerRadius(14 * dp)
    drawRoundRect(if (over) Look.todo else Look.page, rect.topLeft, rect.size, round)
    drawRoundRect(
        Look.blue,
        rect.topLeft + Offset(w / 2, w / 2),
        Size(rect.width - w, rect.height - w),
        round,
        Stroke(w),
    )
    val text = words.of(name, 16.0, 600)
    rotate(if (rect.width < text.size.width) -90f else 0f, rect.center) {
        val corner = rect.center - Offset(text.size.width / 2f, text.size.height / 2f)
        words.draw(this, text, Look.todoInk, corner.x, corner.y)
    }
    if (over) ring(rect, dp, false, 1f)
}
