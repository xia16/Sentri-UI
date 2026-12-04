package com.sentri.heatcheck.ui

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput

/**
 * Two fingers, anywhere on the screen. Each pinch does one thing: [out] when they close, [into] when they
 * open.
 */
internal class Pinch {
    var on: () -> Boolean = { false }
    var moved: (Float) -> Unit = {}
    var left: () -> Unit = {}
    var out: () -> Unit = {}
    var into: (Offset) -> Unit = {}
}

private const val CLOSED = .78f
private const val OPENED = 1.28f

internal fun Modifier.pinch(p: Pinch) = pointerInput(p) {
    awaitEachGesture {
        awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
        var start = 0f
        var done = false
        var two = false
        do {
            val e = awaitPointerEvent(PointerEventPass.Initial)
            val down = e.changes.filter { it.pressed }
            if (down.size >= 2 && (two || p.on())) {
                two = true
                val span = (down[0].position - down[1].position).getDistance()
                if (start == 0f) start = span.coerceAtLeast(1f)
                val k = span / start
                if (!done) {
                    p.moved(k)
                    if (k < CLOSED) {
                        done = true
                        p.left()
                        p.out()
                    } else if (k > OPENED) {
                        done = true
                        p.left()
                        p.into((down[0].position + down[1].position) / 2f)
                    }
                }
            }
            // the second finger down: nothing else on the screen hears this touch
            if (two) e.changes.forEach { it.consume() }
        } while (e.changes.any { it.pressed })
        if (two && !done) p.left()
    }
}
