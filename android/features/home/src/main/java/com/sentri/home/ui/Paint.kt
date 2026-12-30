package com.sentri.home.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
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
    val stripe = Color(0xFFDFE7D1)
    val leaf = Color(0xFFBCCFA6)
    val shade = Color(0x1F3C5028)
    val building = Color(0xFFFCFDF9)
    val buildingEdge = Color(0xFFC3CBB7)
    val buildingFoot = Color(0xFFCDD5C2)
    val sheet = Color(0xFFF4F5EF)
    val line = Color(0xFFE8EBE4)
    val ink = Color(0xFF20291F)
    val label = Color(0xFF3E4A3A)
    val quiet = Color(0xFF657060)
    val soft = Color(0xFF566052)
    val muted = Color(0xFF7A8374)
    val hollow = Color(0xFF8F9889)
    val route = Color(0xFFB3BBAB)
    val grey = Color(0xFFEEF0EA)
    val greyEdge = Color(0xFFD9DDD2)
    val cardEdge = Color(0xFFDFE3D9)
    val finished = Color(0xFFF1F3EC)
    val handle = Color(0xFFCFD4C8)
    val blue = Color(0xFF4F8FE6)
    val halo = Color(0x384F8FE6)
    val you = Color(0xFF2F6FD0)
    val youSoft = Color(0xFFE6EEFB)
    val blueInk = Color(0xFF1F4470)
    val go = Color(0xFF276640)
    val done = Color(0xFFD6EAD0)
    val doneInk = Color(0xFF285A35)
    val ringTrack = Color(0xFFDDE2D6)
    /** A task card's status dots: late, keep an eye, through. Urgent words take the darker ink. */
    val urgent = Color(0xFFC2414F)
    val urgentInk = Color(0xFF8A2F3A)
    val watch = Color(0xFFD49A1E)
    val doneDot = Color(0xFF3D8B52)
    /** A task card: its edge, and its fill and strip once the room is done for the round. */
    val taskEdge = Color(0xFFE1E5DB)
    val finCard = Color(0xFFF7F8F4)
    val finStrip = Color(0xFFCFD5C7)
    /** A progress bar's track. */
    val track = Color(0x1A20291F)
}

/** A colour family: the fill, its edge, and the ink drawn on it. */
internal data class Tint(val fill: Color, val edge: Color, val ink: Color)

internal fun Kind.tint() = when (this) {
    Kind.Farrowing -> Tint(Color(0xFFF7EBDF), Color(0xFFE2C9B0), Color(0xFF7A4A1F))
    Kind.Service, Kind.Gestation -> Tint(Color(0xFFE3EFDB), Color(0xFFBFD3B2), Color(0xFF285A35))
    Kind.Nursery -> Tint(Color(0xFFDCEAF0), Color(0xFFB7CFD9), Color(0xFF1F5F68))
    Kind.Finisher -> Tint(Color(0xFFEFE9D6), Color(0xFFD9CFAE), Color(0xFF5F5326))
    Kind.Quarantine -> Tint(Color(0xFFF4D7D9), Color(0xFFC99CA1), Color(0xFF6E2630))
}

/** Someone else's room on the map: grey, so your own rooms stand out by colour. */
internal val Other = Tint(Hue.grey, Hue.greyEdge, Hue.muted)

internal fun Area.tint() = when (this) {
    Area.Production -> Tint(Color(0xFFDCEBD3), Color(0xFFBFD3B2), Color(0xFF285A35))
    Area.Health -> Tint(Color(0xFFF7DFE0), Color(0xFFE3BFC1), Color(0xFF8A2F3A))
    Area.Routine -> Tint(Color(0xFFEFE6D3), Color(0xFFDCCFB2), Color(0xFF6A5124))
}

internal fun Person.tint() = when (initials) {
    "MW" -> Tint(Color(0xFFF3E3D0), Color.White, Color(0xFF7A4A1F))
    "TK" -> Tint(Color(0xFFE6E0F3), Color.White, Color(0xFF4A2F7A))
    "JM" -> Tint(Color(0xFFDFE9F3), Color.White, Color(0xFF1F4470))
    "PK" -> Tint(Color(0xFFF0E0E6), Color.White, Color(0xFF7A2F55))
    "LN" -> Tint(Color(0xFFF1EAD2), Color.White, Color(0xFF6A5124))
    "RS" -> Tint(Color(0xFFDCEBE4), Color.White, Color(0xFF1F5A44))
    else -> Tint(Color(0xFF20291F), Color.White, Color.White)
}

/** Home's own line icons, on a 24 grid: jobs, the check-in's categories, and a few for the plan. */
internal enum class Glyph(d: String) {
    Check("M9 3.5h6v3H9zM7.5 5H5v16h14V5h-2.5M8.5 13.5l2.5 2.5 4.5-5"),
    Wean("M4 12h15M13 6l6 6-6 6"),
    Treat("M17 3l4 4M19 5l-3 3M15.5 6.5l2 2-9 9H6.5v-2zM6.5 17.5L3 21M12 10l2 2M9.5 12.5l2 2"),
    Water("M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z"),
    Heat("M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.5 1.6 2 2.5 2.3C11.2 8 11.3 5.5 12 3z"),
    Wash(
        "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2 2.2.8-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"
    ),
    Arrive("M4 20h16M12 3v12M7 10l5 5 5-5"),
    Health("M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 9v6M9 12h6"),
    Feed("M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5"),
    Foster("M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"),
    Farrow("M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4l3 2"),
    Piglets(
        "M6 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM6 15a3 3 0 1 1 0 6 3 3 0 0 1 0-6z" +
            "M20 4L8.1 15.9M14.8 14.8L20 20M8.1 8.1L12 12"
    ),
    Tool(
        "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8" +
            "a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"
    ),
    Eye("M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"),
    Note("M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"),
    Rooms("M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"),
    Plan("M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"),
    Tick("M5 12.5l4.5 4.5L19 7"),
    Expand("M14 4h6v6M20 4l-6 6M10 20H4v-6M4 20l6-6"),
    Collapse("M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6"),
    Place("M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"),
    ;
    val path: Path = PathParser().parsePathString(d).toPath()
}

internal val Mark.glyph get() = Glyph.valueOf(name)

internal fun DrawScope.glyph(g: Glyph, size: Float, color: Color, x: Float = 0f, y: Float = 0f, width: Float = 2f) =
    drawContext.canvas.run {
        save()
        translate(x, y)
        scale(size / 24f, size / 24f)
        drawPath(g.path, color, style = Stroke(width, cap = StrokeCap.Round, join = StrokeJoin.Round))
        restore()
    }

@Composable
internal fun GlyphIcon(g: Glyph, size: Dp, color: Color, width: Float = 2f) =
    Canvas(Modifier.size(size)) { glyph(g, this.size.width, color, width = width) }

/** A tile: an icon on a tinted rounded square. Jobs use their area's colour; the check-in's categories too. */
@Composable
internal fun Tile(g: Glyph, fill: Color, ink: Color, size: Dp = 36.dp, iconWidth: Float = 2f) =
    Box(Modifier.size(size).background(fill, RoundedCornerShape(size * .3f)), Alignment.Center) {
        GlyphIcon(g, size * .55f, ink, iconWidth)
    }

@Composable
internal fun MarkTile(m: Mark, a: Area, size: Dp = 36.dp) = a.tint().let { Tile(m.glyph, it.fill, it.ink, size) }

/** A person's face: initials on their colour. */
@Composable
internal fun Face(p: Person, size: Dp = 24.dp) {
    val t = p.tint()
    Box(Modifier.size(size).background(t.fill, RoundedCornerShape(8.dp)), Alignment.Center) {
        Text(p.initials, style = text(11.0, 500, t.ink))
    }
}

/**
 * Who's in a room, side by side; past [max], the rest as +n. In one of your own rooms that someone shares, You
 * comes first, so the room reads as shared and not as theirs. A room you work alone shows nobody.
 */
@Composable
internal fun Faces(people: List<Person>, size: Dp = 24.dp, max: Int = 2, withYou: Boolean = false) {
    if (people.isEmpty()) return
    val all: List<Person?> = (if (withYou) listOf(null) else emptyList<Person?>()) + people
    val shown = if (all.size > max) all.take(max - 1) else all
    val more = all.size - shown.size
    Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
        shown.forEach { p ->
            if (p == null) Box(
                Modifier.height(size).background(Hue.you, RoundedCornerShape(8.dp)).padding(horizontal = 6.dp),
                Alignment.Center
            ) {
                Text("You", style = text(11.0, 500, Color.White))
            } else Face(p, size)
        }
        if (more > 0) Box(
            Modifier.size(size).background(Color.White, RoundedCornerShape(8.dp))
                .border(1.5.dp, if (withYou) Hue.you else Hue.buildingEdge, RoundedCornerShape(8.dp)),
            Alignment.Center,
        ) {
            Text(
                if (shown.isEmpty()) "${all.size}" else "+$more",
                style = text(11.0, 500, if (withYou) Hue.blueInk else Hue.ink)
            )
        }
    }
}
