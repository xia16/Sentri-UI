package com.sentri.home.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.sentri.design.text
import com.sentri.home.model.Area
import com.sentri.home.model.Kind
import com.sentri.home.model.Mark
import com.sentri.home.model.Person

/** Home's colours, named for what they mean. */
internal object Hue {
    val ground = Color(0xFFE4EBDB)
    val field = Color(0xFFE8EEDC)
    val stripe = Color(0xFFE0E8D2)
    val leaf = Color(0xFFBCCFA6)
    val leafLight = Color(0xFFD3E0C2)
    val shade = Color(0x1A3C5028)
    val building = Color(0xFFFCFDF9)
    val buildingEdge = Color(0xFFC3CBB7)
    val buildingFoot = Color(0xFFCDD5C2)
    val sheet = Color(0xFFF4F5EF)
    val line = Color(0xFFE8EBE4)
    val ink = Color(0xFF20291F)
    val quiet = Color(0xFF657060)
    val muted = Color(0xFF7A8374)
    val grey = Color(0xFFEEF0EA)
    val greyEdge = Color(0xFFD9DDD2)
    val blue = Color(0xFF4F8FE6)
    val blueSoft = Color(0x404F8FE6)
    val blueInk = Color(0xFF1F4470)
    val done = Color(0xFFD6EAD0)
    val doneInk = Color(0xFF285A35)
    val go = Color(0xFF276640)
}

internal data class Tint(val fill: Color, val edge: Color, val ink: Color)

internal fun Kind.tint() = when (this) {
    Kind.Farrowing -> Tint(Color(0xFFF7EBDF), Color(0xFFE2C9B0), Color(0xFF7A4A1F))
    Kind.Service, Kind.Gestation -> Tint(Color(0xFFE3EFDB), Color(0xFFBFD3B2), Color(0xFF285A35))
    Kind.Nursery -> Tint(Color(0xFFDCEAF0), Color(0xFFB7CFD9), Color(0xFF1F5F68))
    Kind.Finisher -> Tint(Color(0xFFEFE9D6), Color(0xFFD9CFAE), Color(0xFF5F5326))
    Kind.Quarantine -> Tint(Color(0xFFF4D7D9), Color(0xFFC99CA1), Color(0xFF6E2630))
}

internal val Other = Tint(Hue.grey, Hue.greyEdge, Hue.muted)

internal fun Area.tint() = when (this) {
    Area.Production -> Tint(Color(0xFFDCEBD3), Color(0xFFBFD3B2), Color(0xFF285A35))
    Area.Health -> Tint(Color(0xFFF7DFE0), Color(0xFFE3BFC1), Color(0xFF8A2F3A))
    Area.Routine -> Tint(Color(0xFFEFE6D3), Color(0xFFDCCFB2), Color(0xFF6A5124))
}

internal fun Person.tint() = when (initials) {
    "MW" -> Tint(Color(0xFFF3E3D0), Color.White, Color(0xFF7A4A1F))
    "JM" -> Tint(Color(0xFFDFE9F3), Color.White, Color(0xFF1F4470))
    "PK" -> Tint(Color(0xFFF0E0E6), Color.White, Color(0xFF7A2F55))
    else -> Tint(Color(0xFF20291F), Color.White, Color.White)
}

private val paths = Mark.entries.associateWith {
    PathParser().parsePathString(
        when (it) {
            Mark.Check -> "M9 3.5h6v3H9zM7.5 5H5v16h14V5h-2.5M8.5 13.5l2.5 2.5 4.5-5"
            Mark.Wean -> "M4 12h15M13 6l6 6-6 6"
            Mark.Treat -> "M17 3l4 4M19 5l-3 3M15.5 6.5l2 2-9 9H6.5v-2zM6.5 17.5L3 21M12 10l2 2M9.5 12.5l2 2"
            Mark.Water -> "M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z"
            Mark.Heat -> "M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.5 1.6 2 2.5 2.3C11.2 8 11.3 5.5 12 3z"
            Mark.Wash -> "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2 2.2.8-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"
            Mark.Arrive -> "M4 20h16M12 3v12M7 10l5 5 5-5"
            Mark.Health -> "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 9v6M9 12h6"
            Mark.Feed -> "M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5"
        }
    ).toPath()
}

internal fun DrawScope.mark(m: Mark, size: Float, color: Color, x: Float = 0f, y: Float = 0f, width: Float = 2f) =
    drawContext.canvas.run {
        save()
        translate(x, y)
        scale(size / 24f, size / 24f)
        drawPath(paths.getValue(m), color, style = Stroke(width, cap = StrokeCap.Round, join = StrokeJoin.Round))
        restore()
    }

@Composable
internal fun MarkIcon(m: Mark, size: Dp, color: Color) = Canvas(Modifier.size(size)) { mark(m, this.size.width, color) }

/** A job's tile: its icon on its area's colour. */
@Composable
internal fun MarkTile(m: Mark, a: Area, size: Dp = 40.dp) {
    val t = a.tint()
    Box(Modifier.size(size).background(t.fill, RoundedCornerShape(size * .3f)), Alignment.Center) {
        MarkIcon(m, size * .52f, t.ink)
    }
}

/** A person's face: initials on their colour, big enough to read in the barn. */
@Composable
internal fun Face(p: Person, size: Dp = 24.dp) {
    val t = p.tint()
    Box(Modifier.size(size).background(t.fill, RoundedCornerShape(size * .32f)), Alignment.Center) {
        Text(p.initials, style = text(11.0, 700, t.ink))
    }
}
