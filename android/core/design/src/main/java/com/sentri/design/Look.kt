package com.sentri.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.sp

/** Colours: named for what they mean. Blue = to check today, green = done, grey = nothing to do. */
object Look {
    val ink = Color(0xFF20291F)
    val quiet = Color(0xFF657060)
    val quietInk = Color(0xFF4B5647)
    val line = Color(0xFFE3E8DD)
    val wall = Color(0xFFAEB8A1)
    val page = Color.White
    val floor = Color(0xFFEDF0E9)
    val still = Color(0xFFF1F3EE)
    val todo = Color(0xFFC1DDFD)
    val todoEdge = Color(0xFF8FBDF3)
    val todoInk = Color(0xFF1F4470)
    val todoInk2 = Color(0xFF3B6699)
    val blue = Color(0xFF4F8FE6)
    val done = Color(0xFFD5E8CC)
    val doneInk = Color(0xFF1D4D2E)
    val doneInk2 = Color(0xFF3D6E4A)
    val doneMark = Color(0xFF5FAE6E)
    val signs = Color(0xFFFDEBC2)
    val signsInk = Color(0xFF6B4108)
}

@OptIn(ExperimentalTextApi::class)
private fun jakarta(w: Int) = Font(
    R.font.plus_jakarta_sans,
    FontWeight(w),
    variationSettings = FontVariation.Settings(FontVariation.weight(w)),
)

val Sans = FontFamily(jakarta(400), jakarta(500), jakarta(600), jakarta(700))
val Mono = FontFamily(Font(R.font.ibm_plex_mono_medium, FontWeight.Medium))
fun text(size: Double, weight: Int = 400, color: Color = Look.ink, family: FontFamily = Sans) =
    TextStyle(color = color, fontSize = size.sp, fontWeight = FontWeight(weight), fontFamily = family)

@Composable
fun SentriTheme(content: @Composable () -> Unit) = MaterialTheme(
    typography = Typography().let { it.copy(bodyLarge = it.bodyLarge.copy(fontFamily = Sans)) },
    content = content,
)

/** The app's line icons, on a 24 grid. */
enum class Ico(d: String) {
    Tick("M5 12l4 4L19 6"),
    Up("M6 15l6-6 6 6"),
    Down("M6 9l6 6 6-6"),
    Left("M15 6l-6 6 6 6"),
    Right("M9 6l6 6-6 6"),
    Ahead("M12 20V5M5.5 11.5L12 5l6.5 6.5"),
    Close("M6 6l12 12M18 6L6 18"),
    Plus("M12 5v14M5 12h14"),
    Minus("M5 12h14"),
    Round("M20 11a8 8 0 0 0-14.3-4M4 13a8 8 0 0 0 14.3 4M5 3v4.5h4.5M19 21v-4.5h-4.5"),
    Heat("M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.5 1.6 2 2.5 2.3C11.2 8 11.3 5.5 12 3z"),
    Transfer("M7 7h11l-3-3M18 7l-3 3M17 17H6l3-3M6 17l3 3"),
    Place("M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0"),
    Missing(
        "M12 3A9 9 0 0 1 15.05 3.53M17.29 4.72A9 9 0 0 1 19.44 6.94M20.56 9.22A9 9 0 0 1 21 12.28M20.56 14.78A9 9 0 0 1 19.11 17.52M17.29 19.28A9 9 0 0 1 14.51 20.64M12 21A9 9 0 0 1 8.95 20.47M6.71 19.28A9 9 0 0 1 4.56 17.06M3.44 14.78A9 9 0 0 1 3 11.72M3.44 9.22A9 9 0 0 1 4.89 6.48M6.71 4.72A9 9 0 0 1 9.49 3.36M9.6 9.8a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.6v.4M12 16.6h.01"
    ),
    More("M5 12h.01M12 12h.01M19 12h.01"),
    Search("M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15 15l6 6"),
    Scan("M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 12h10");
    val path: Path = PathParser().parsePathString(d).toPath()
}

fun DrawScope.icon(
    i: Ico,
    size: Float,
    color: Color,
    width: Float = 2f,
    x: Float = 0f,
    y: Float = 0f,
    fill: Boolean = false,
) = drawContext.canvas.run {
    save()
    translate(x, y)
    scale(size / 24f, size / 24f)
    if (fill) drawPath(i.path, color)
    drawPath(i.path, color, style = Stroke(width, cap = StrokeCap.Round, join = StrokeJoin.Round))
    restore()
}

@Composable fun Icon(
    i: Ico,
    size: Dp,
    color: Color,
    width: Float = 2f,
    modifier: Modifier = Modifier,
    fill: Boolean = false,
) = Canvas(modifier.size(size)) { icon(i, this.size.width, color, width, fill = fill) }
