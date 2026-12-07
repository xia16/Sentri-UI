package com.sentri.home.model

/** How the farm sits in the map's window: screen = (farm - [x],[y]) * [scale], inside the window. */
data class View(val scale: Float, val x: Float, val y: Float) {
    fun toScreenX(fx: Float) = (fx - x) * scale
    fun toScreenY(fy: Float) = (fy - y) * scale
    fun toFarmX(sx: Float) = sx / scale + x
    fun toFarmY(sy: Float) = sy / scale + y
    fun lerp(o: View, t: Float) = View(scale + (o.scale - scale) * t, x + (o.x - x) * t, y + (o.y - y) * t)
}

/** The map's window on screen: its top is under the search bar, its bottom is where the sheet starts. */
data class Window(val w: Float, val top: Float, val bottom: Float) {
    val h get() = bottom - top
}

object Zoom {
    /** A room's smallest side on screen, at the furthest zoom: a gloved fingertip. */
    const val FINGER = 44f
    /** How close the map goes. */
    const val CLOSEST = 1.6f
    /** The closest a framed step comes: its rooms with their neighbours round them. */
    const val COMFORT = .9f
    /** Room kept round framed rooms, on screen. */
    const val PAD = 28f

    fun furthest(farm: Farm) = FINGER / farm.smallestSide

    /**
     * Frames [boxes] in [win]. If they don't all fit at [furthest] zoom, frames the first one (where the
     * step starts) at that zoom; the others point from the edge.
     */
    fun frame(boxes: List<Box>, win: Window, furthest: Float, closest: Float = COMFORT): View {
        if (boxes.isEmpty()) return View(furthest, 0f, 0f)
        val all = boxes.reduce(Box::union)
        val fit = minOf((win.w - 2 * PAD) / all.w, (win.h - 2 * PAD) / all.h)
        val (box, s) = if (fit >= furthest) all to fit.coerceAtMost(closest) else boxes.first() to furthest
        return centre(box.cx, box.cy, s, win)
    }

    /** A view with the farm point ([fx],[fy]) in the middle of the window. */
    fun centre(fx: Float, fy: Float, s: Float, win: Window) =
        View(s, fx - win.w / 2 / s, fy - (win.top + win.h / 2) / s)

    /** Zoom by [k] round the screen point ([px],[py]), kept between the limits. */
    fun pinch(v: View, k: Float, px: Float, py: Float, furthest: Float): View {
        val s = (v.scale * k).coerceIn(furthest, CLOSEST)
        val fx = v.toFarmX(px)
        val fy = v.toFarmY(py)
        return View(s, fx - px / s, fy - py / s)
    }

    fun inView(b: Box, v: View, win: Window): Boolean {
        val l = v.toScreenX(b.x)
        val r = v.toScreenX(b.right)
        val t = v.toScreenY(b.y)
        val btm = v.toScreenY(b.bottom)
        return r > 8 && l < win.w - 8 && btm > win.top + 8 && t < win.bottom - 8
    }
}
