package com.sentri.nativeapp.design

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.roundToInt

/** Two-line lens with one persistent sliding selection face. Counts belong to the host. */
data class SentriSegmentOption(val id: String, val label: String, val count: Int? = null,
    val enabled: Boolean = true, val accessibilityLabel: String = label)

@Composable
fun SentriSegment(options: List<SentriSegmentOption>, selectedId: String, label: String,
    onSelect: (String) -> Unit, modifier: Modifier = Modifier, equalWidth: Boolean = true) {
    if (options.isEmpty()) return
    val c = SentriTheme.colors
    val density = LocalDensity.current
    var widthPx by remember { mutableIntStateOf(0) }
    val selectedIndex = options.indexOfFirst { it.id == selectedId }
    val gapPx = with(density) { 2.dp.toPx() }
    val weights = options.map { if (equalWidth) 1f else it.label.length.coerceAtLeast(3) + 4f }
    val spacePx = (widthPx - gapPx * (options.size - 1)).coerceAtLeast(0f)
    val widths = weights.map { spacePx * it / weights.sum() }
    val active = selectedIndex.coerceAtLeast(0)
    Surface(modifier, color = c.line, shape = RoundedCornerShape(10.dp)) {
        Box(Modifier.padding(3.dp).height(IntrinsicSize.Min).onSizeChanged { widthPx = it.width }
            .semantics { contentDescription = label; isTraversalGroup = true }) {
            if (selectedIndex >= 0 && widthPx > 0) {
                val left by animateFloatAsState(widths.take(active).sum() + gapPx * active,
                    animationSpec = tween(220, easing = FastOutSlowInEasing), label = "Segment selection offset")
                val selectedWidth by animateFloatAsState(widths[active],
                    animationSpec = tween(220, easing = FastOutSlowInEasing), label = "Segment selection width")
                Surface(Modifier.fillMaxHeight()
                    .offset { IntOffset(left.roundToInt(), 0) }
                    .width(with(density) { selectedWidth.toDp() }).testTag("segment-indicator"),
                    color = c.paper, shape = RoundedCornerShape(7.dp), shadowElevation = 1.dp) {}
            }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(2.dp),
                verticalAlignment = Alignment.CenterVertically) {
                options.forEachIndexed { index, option ->
                    val selected = selectedId == option.id
                    Surface(onClick = { onSelect(option.id) }, enabled = option.enabled,
                        modifier = Modifier.weight(weights[index]).heightIn(min = 48.dp).semantics {
                            contentDescription = option.accessibilityLabel
                            this.selected = selected
                            role = Role.Tab
                        }, color = Color.Transparent, shape = RoundedCornerShape(7.dp)) {
                        Column(Modifier.padding(horizontal = 4.dp, vertical = 5.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(2.dp, Alignment.CenterVertically)) {
                            Text(option.label, fontFamily = SentriType.sans, fontSize = 13.sp,
                                lineHeight = 17.sp, color = c.ink,
                                fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal)
                            option.count?.let { Text(it.toString(), fontFamily = SentriType.mono,
                                fontSize = 12.sp, color = c.inkSecondary) }
                        }
                    }
                }
            }
        }
    }
}
