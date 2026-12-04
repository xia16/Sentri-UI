package com.sentri.design

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** Taps stop here instead of reaching what is behind. */
fun Modifier.solid() = pointerInput(Unit) { detectTapGestures {} }
/** A white bar that floats over the page. */
fun Modifier.bar(round: Dp) = shadow(
    8.dp,
    RoundedCornerShape(round),
    ambientColor = Color(0x4420291F),
    spotColor = Color(0x4420291F),
)
    .background(Color.White, RoundedCornerShape(round))
    .solid()
/** A tap without a ripple. */
@Composable fun Modifier.plainTap(onClick: () -> Unit) =
    clickable(remember { MutableInteractionSource() }, null, onClick = onClick)

@Composable
fun SquareButton(
    i: Ico,
    label: String,
    onClick: () -> Unit,
    size: Dp = 44.dp,
    fill: Color = Look.still,
    ink: Color = Look.ink,
) = Box(
    Modifier
        .size(size)
        .clip(RoundedCornerShape(13.dp))
        .background(fill)
        .clickable(onClick = onClick)
        .semantics { contentDescription = label },
    Alignment.Center,
) { Icon(i, 18.dp, ink, 2.2f) }
