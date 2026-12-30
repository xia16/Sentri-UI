package com.sentri.home.model

import kotlin.math.exp
import kotlin.math.ln

/** How the farm sits on screen: screen = (farm - [x],[y]) * [scale]. */
data class View(val scale: Float, val x: Float, val y: Float) {
    fun toScreenX(fx: Float) = (fx - x) * scale
    fun toScreenY(fy: Float) = (fy - y) * scale
    fun toFarmX(sx: Float) = sx / scale + x
    fun toFarmY(sy: Float) = sy / scale + y
}

/**
 * The map's window on screen: its top is under the search bar and the place pill, its bottom is where the drawer
 * starts.
 */
data class Window(val w: Float, val top: Float, val bottom: Float) {
    val h get() = bottom - top
    val mid get() = (top + bottom) / 2
}

object Zoom {
    /** A room's smallest side on screen when it's meant to be tapped: a gloved fingertip. */
    const val FINGER = 44f
    /** The farm view's floor: the smallest room never drawn smaller than this. A bigger farm pans. */
    const val FARM_ROOM = 28f
    /** How close the map goes. */
    const val CLOSEST = 1.6f
    /** The closest a framed step comes: its rooms with their neighbours round them. */
    const val COMFORT = .9f
    /** Room kept round framed rooms, on screen. */
    const val PAD = 22f
    /** Room kept round the whole farm in the farm view. */
    const val EDGE = 14f

    /** The zoom at which the smallest room can be tapped. Further out is the farm view. */
    fun tappable(farm: Farm) = FINGER / farm.smallestSide

    /** The pinch's end: the whole farm if it fits, never smaller than [FARM_ROOM]. */
    fun furthest(farm: Farm, win: Window): Float {
        val all = farm.all
        return maxOf(minOf((win.w - 2 * EDGE) / all.w, (win.h - 2 * EDGE) / all.h), FARM_ROOM / farm.smallestSide)
    }

    /** Pinched out past tappable: the farm view. Rooms are too small to tap; a tap goes in to a building. */
    fun isFarmView(v: View, farm: Farm) = v.scale < tappable(farm) - .001f

    /** A view with the farm point ([fx],[fy]) in the middle of the window. */
    fun centre(fx: Float, fy: Float, s: Float, win: Window) = View(s, fx - win.w / 2 / s, fy - win.mid / s)

    fun farmView(farm: Farm, win: Window) = farm.all.let { centre(it.cx, it.cy, furthest(farm, win), win) }

    /**
     * Frames [boxes] in [win], no closer than [closest]. If they can't all be framed at a tappable size, frames the
     * first one (where the walk starts) as close as fits.
     */
    fun frame(boxes: List<Box>, win: Window, farm: Farm, closest: Float = COMFORT): View {
        if (boxes.isEmpty()) return farmView(farm, win)
        val all = boxes.reduce(Box::union)
        val s = minOf((win.w - 2 * PAD) / all.w, (win.h - 2 * PAD) / all.h, closest)
        val tap = tappable(farm)
        if (s >= tap) return centre(all.cx, all.cy, s, win)
        val first = boxes.first()
        return centre(first.cx, first.cy, maxOf(tap, minOf(closest, (win.w - 2 * PAD) / first.w)), win)
    }

    /** Keeps the farm on screen: the view can't drift more than a little past the farm's edge. */
    fun clamp(v: View, farm: Farm, win: Window): View {
        val s = v.scale.coerceIn(furthest(farm, win), CLOSEST)
        val all = farm.all
        val mx = win.w / 2 / s
        val my = win.h / 2 / s
        val cx = v.toFarmX(win.w / 2)
            .coerceIn(all.x + minOf(mx, all.w / 2) - 40 / s, all.right - minOf(mx, all.w / 2) + 40 / s)
        val cy = v.toFarmY(win.mid)
            .coerceIn(all.y + minOf(my, all.h / 2) - 40 / s, all.bottom - minOf(my, all.h / 2) + 40 / s)
        return centre(cx, cy, s, win)
    }

    /** Zoom by [k] round the screen point ([px],[py]), kept between the limits. */
    fun pinch(v: View, k: Float, px: Float, py: Float, farm: Farm, win: Window): View {
        val s = (v.scale * k).coerceIn(furthest(farm, win), CLOSEST)
        return clamp(View(s, v.toFarmX(px) - px / s, v.toFarmY(py) - py / s), farm, win)
    }

    /** Part way from [a] to [b]: the zoom changes evenly in steps of scale, the centre glides in a line. */
    fun between(a: View, b: View, t: Float, win: Window): View {
        val s = exp(ln(a.scale) + (ln(b.scale) - ln(a.scale)) * t)
        val ax = a.toFarmX(win.w / 2)
        val ay = a.toFarmY(win.mid)
        return centre(ax + (b.toFarmX(win.w / 2) - ax) * t, ay + (b.toFarmY(win.mid) - ay) * t, s, win)
    }

    fun inView(b: Box, v: View, win: Window): Boolean {
        val l = v.toScreenX(b.x)
        val r = v.toScreenX(b.right)
        val t = v.toScreenY(b.y)
        val btm = v.toScreenY(b.bottom)
        return r > 8 && l < win.w - 8 && btm > win.top + 8 && t < win.bottom - 8
    }
}
