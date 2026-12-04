package com.sentri.nativeapp.design

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.withTimeoutOrNull

/** Explicit hold guard (Sentri-UI HOLD.commit = 850ms). The host still owns idempotency and busy state. */
@Composable fun SentriHoldButton(label: String, caption: String, onCommit: () -> Unit, modifier: Modifier = Modifier,
    enabled: Boolean = true, destructive: Boolean = false, guardKey: Any? = null, singleLine: Boolean = false) {
    val c = SentriTheme.colors
    val currentCommit by rememberUpdatedState(onCommit)
    val currentEnabled by rememberUpdatedState(enabled)
    val haptic = LocalHapticFeedback.current
    var holding by remember { mutableStateOf(false) }
    val fraction by animateFloatAsState(if (holding && enabled) 1f else 0f,
        tween(if (holding) 850 else 100, easing = LinearEasing), label = "Hold progress")
    val fill = if (!enabled) c.disabledSurface else if (destructive) c.red else c.ink
    val foreground = if (enabled) c.paper else c.disabledInk
    Box(modifier.fillMaxWidth().heightIn(min = 56.dp).clip(RoundedCornerShape(12.dp)).background(fill)
        .drawBehind { if (enabled) drawRect(Color.White.copy(alpha = .16f), size = size.copy(width = size.width * fraction)) }
        .semantics(mergeDescendants = true) {
            role = Role.Button
            if (!enabled) disabled()
            stateDescription = caption
            onLongClick(label) { if (currentEnabled) { currentCommit(); true } else false }
        }.pointerInput(enabled, guardKey) {
            if (enabled) detectTapGestures(onPress = {
                holding = true
                try {
                    val released = withTimeoutOrNull(850) { tryAwaitRelease() }
                    if (released == null && currentEnabled) {
                        holding = false
                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        currentCommit()
                        tryAwaitRelease()
                    }
                } finally { holding = false }
            })
        }, contentAlignment = Alignment.Center) {
        Column(Modifier.padding(horizontal = 12.dp, vertical = if (singleLine) 6.dp else 10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(label, fontFamily = SentriType.sans, fontSize = 13.sp, color = foreground,
                lineHeight = if (singleLine) 18.sp else androidx.compose.ui.unit.TextUnit.Unspecified,
                maxLines = if (singleLine) 1 else Int.MAX_VALUE, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
            if (caption.isNotBlank()) Text(caption, fontFamily = SentriType.sans, fontSize = 10.sp, color = foreground.copy(alpha = .8f),
                lineHeight = if (singleLine) 12.sp else androidx.compose.ui.unit.TextUnit.Unspecified,
                maxLines = if (singleLine) 1 else Int.MAX_VALUE, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
        }
    }
}
