package com.sentri.nativeapp.inspection

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.design.SentriTheme

/** One connected pen card, split into independently lazy rows. Only the outer ends have corners. */
@Composable internal fun InspectionPenSegment(first: Boolean = false, last: Boolean = false,
    landed: Boolean, active: Boolean, content: @Composable () -> Unit) {
    val c = SentriTheme.colors
    val border by animateColorAsState(if (landed && active) c.ink else c.line, tween(700), label = "pen border")
    val width = if (landed) 2.dp else 1.dp
    Surface(Modifier.fillMaxWidth().padding(bottom = if (last) 13.dp else 0.dp).drawWithCache {
        val stroke = width.toPx()
        val half = stroke / 2
        val r = 12.dp.toPx()
        val w = size.width; val h = size.height
        val path = Path().apply {
            if (first) {
                moveTo(half, r)
                quadraticBezierTo(half, half, r, half)
                lineTo(w - r, half)
                quadraticBezierTo(w - half, half, w - half, r)
            } else moveTo(w - half, 0f)
            lineTo(w - half, if (last) h - r else h)
            if (last) {
                quadraticBezierTo(w - half, h - half, w - r, h - half)
                lineTo(r, h - half)
                quadraticBezierTo(half, h - half, half, h - r)
            } else moveTo(half, h)
            lineTo(half, if (first) r else 0f)
        }
        onDrawWithContent { drawContent(); drawPath(path, border, style = Stroke(stroke)) }
    }, color = c.paper, shape = RoundedCornerShape(
        topStart = if (first) 12.dp else 0.dp, topEnd = if (first) 12.dp else 0.dp,
        bottomStart = if (last) 12.dp else 0.dp, bottomEnd = if (last) 12.dp else 0.dp), content = content)
}
