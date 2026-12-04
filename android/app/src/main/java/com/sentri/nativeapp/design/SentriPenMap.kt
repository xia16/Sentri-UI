package com.sentri.nativeapp.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.platform.ViewConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R

fun penMapFill(level: PenMapLevel, colors: SentriPalette): Color = when (level) {
    PenMapLevel.NEEDS_YOU -> Color(0xFFFEDE82)
    PenMapLevel.IN_PROGRESS -> colors.progressFill
    PenMapLevel.PLAIN -> colors.paper
    PenMapLevel.EMPTY, PenMapLevel.HIDDEN -> colors.well
}

/** The same drawer, sizing, grouping and hold gesture in Inspection and every production task. */
@Composable fun SentriPenMapSheet(title: String, room: PenMapRoom?, current: String?,
    onBack: () -> Unit, onChoose: (PenMapPen) -> Unit, loading: Boolean = false, failed: Boolean = false,
    onRetry: () -> Unit = {}, needsLabel: String? = null, progressLabel: String? = null,
    tagPrefix: String = "pen-map-", embedded: Boolean = false, selectedId: String? = null, subtitle: String? = null,
    pageAction: (@Composable (Modifier) -> Unit)? = null, peek: @Composable (PenMapPen) -> Unit) {
    val c = SentriTheme.colors
    var whole by remember { mutableStateOf(false) }
    var canShowWhole by remember { mutableStateOf(false) }
    var focus by remember(current) { mutableStateOf(current ?: selectedId) }
    var focusAtTop by remember { mutableStateOf(false) }
    var savedScroll by remember { mutableIntStateOf(0) }
    var restoredScroll by remember { mutableStateOf<Int?>(null) }
    val vertical = rememberScrollState()
    val horizontal = rememberScrollState()
    val density = LocalDensity.current
    var held by remember { mutableStateOf<PenMapTile?>(null) }
    var heldAtTop by remember { mutableStateOf(false) }
    val pens = remember(room) { room?.pens?.associateBy(PenMapPen::id).orEmpty() }
    val needs = room?.pens?.count { it.level == PenMapLevel.NEEDS_YOU } ?: 0
    val progress = room?.pens?.count { it.level == PenMapLevel.IN_PROGRESS } ?: 0
    val map: @Composable () -> Unit = {
        if (room == null) {
            if (failed) SentriButton(stringResource(R.string.inspection_retry), onRetry, primary = false)
            else if (loading) SentriInlineLoading(stringResource(R.string.inspection_pen_map_loading))
        } else if (room.pens.isEmpty()) Text(stringResource(R.string.inspection_pen_map_empty), color = c.muted)
        else BoxWithConstraints(Modifier.fillMaxWidth()) {
            val normal = remember(room, maxWidth) { penMapDrawing(room, maxWidth.value, false) }
            val drawing = remember(room, maxWidth, whole) { if (whole) penMapDrawing(room, maxWidth.value, true) else normal }
            val headingHeight = 46f + if (drawing.columns.any { it.label.isNotEmpty() }) 28f else 0f
            val viewport = (maxHeight.value - headingHeight).coerceAtLeast(56f)
            val tall = normal.height > viewport * 2
            LaunchedEffect(tall) { canShowWhole = tall }
            val fieldHeight = minOf(drawing.height + if (room.layout?.backDoorAt != null) 46f else 0f, viewport).coerceAtLeast(56f)
            LaunchedEffect(whole, focus, drawing.tiles) {
                val restore = restoredScroll
                val tile = drawing.tiles.firstOrNull { focus in it.ids }
                withFrameNanos { }
                if (restore != null && !whole) {
                    vertical.scrollTo(restore); restoredScroll = null
                } else if (tile != null) {
                    vertical.scrollTo(with(density) { (tile.y - if (focusAtTop) 0f else (fieldHeight - tile.height) / 2).coerceAtLeast(0f).dp.roundToPx() })
                    val left = with(density) { tile.x.dp.roundToPx() }
                    val right = with(density) { (tile.x + tile.width).dp.roundToPx() }
                    if (left < horizontal.value || right > horizontal.value + horizontal.viewportSize)
                        horizontal.scrollTo(left)
                } else vertical.scrollTo(0)
            }
            Column {
                DoorBand(stringResource(R.string.pen_map_entrance), room.layout?.entranceAt ?: PenMapSide.MIDDLE)
                if (drawing.columns.any { it.label.isNotEmpty() }) Row(Modifier.padding(bottom = 8.dp)) {
                    Spacer(Modifier.width(drawing.numberWidth.dp))
                    Box(Modifier.weight(1f).horizontalScroll(horizontal)) {
                        Box(Modifier.width(drawing.width.dp).height(20.dp)) {
                            drawing.columns.forEach { axis -> Text(axis.label,
                                Modifier.offset(x = axis.x.dp).width(axis.width.dp), color = c.muted,
                                fontFamily = SentriType.mono, fontSize = 13.sp, textAlign = TextAlign.Center) }
                        }
                    }
                }
                Box(Modifier.fillMaxWidth().height(fieldHeight.dp).testTag("pen-map-field")) {
                    Column(Modifier.fillMaxSize().verticalScroll(vertical)) {
                        Row {
                            if (drawing.numberWidth > 0) Box(Modifier.width(drawing.numberWidth.dp).height(drawing.height.dp)) {
                                drawing.numbers.forEach { axis -> Box(Modifier.offset(y = axis.y.dp)
                                    .width(axis.width.dp).height(56.dp), contentAlignment = Alignment.Center) {
                                    Text(axis.label, fontFamily = SentriType.mono, fontSize = 13.sp, color = c.muted)
                                } }
                            }
                            Box(Modifier.weight(1f).horizontalScroll(horizontal)) {
                                Box(Modifier.requiredWidth(drawing.width.dp).height(drawing.height.dp)) {
                                    drawing.tiles.forEach { tile -> key(tile.ids) {
                                        val members = tile.ids.map(pens::getValue)
                                        MapTile(tile, members, tagPrefix, selectedId in tile.ids, onTap = {
                                            if (members.size == 1) onChoose(members.single()) else {
                                                focus = members.first().id
                                                focusAtTop = true
                                                restoredScroll = null
                                                whole = false
                                            }
                                        }, onHold = {
                                            val top = with(density) { tile.y.dp.toPx() } - vertical.value
                                            heldAtTop = top > with(density) { (fieldHeight / 2).dp.toPx() }
                                            held = tile
                                        }, onRelease = { held = null })
                                    } }
                                }
                            }
                        }
                        room.layout?.backDoorAt?.let {
                            Spacer(Modifier.height(10.dp)); DoorBand(stringResource(R.string.pen_map_back_door), it, back = true)
                        }
                    }
                    held?.ids?.singleOrNull()?.let(pens::get)?.let { pen ->
                        SentriPanel(Modifier.align(if (heldAtTop) Alignment.TopCenter else Alignment.BottomCenter).fillMaxWidth()) {
                            Column(Modifier.padding(horizontal = 14.dp, vertical = 12.dp)) { peek(pen) }
                        }
                    }
                }
            }
        }
    }
    val toggle: @Composable (Modifier) -> Unit = { modifier ->
        SentriButton(stringResource(if (whole) R.string.pen_map_by_pen else R.string.pen_map_whole), {
            held = null
            focusAtTop = false
            if (whole) restoredScroll = savedScroll else savedScroll = vertical.value
            whole = !whole
        }, modifier.testTag("pen-map-toggle"), primary = false)
    }
    val showToggle = room?.pens?.isNotEmpty() == true && canShowWhole
    if (embedded) {
        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.weight(1f, fill = false)) { map() }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                if (showToggle) toggle(Modifier.weight(1f))
                pageAction?.invoke(Modifier.weight(1f))
            }
        }
    } else SentriSheet(title, stringResource(R.string.home_back), stringResource(R.string.home_close), onBack,
        containerColor = c.background, centeredTitle = true, compactHeader = true, scrollBody = false,
        headerContent = if (subtitle != null) ({
            Text(subtitle, fontFamily = SentriType.sans, color = c.muted, fontSize = 13.sp)
        }) else if ((needs > 0 && needsLabel != null) || (progress > 0 && progressLabel != null)) ({
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally)) {
                if (needs > 0 && needsLabel != null) MapKey(penMapFill(PenMapLevel.NEEDS_YOU, c), needsLabel)
                if (progress > 0 && progressLabel != null) MapKey(c.progressFill, progressLabel)
            }
        }) else null,
        footerContent = { close -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SentriButton(stringResource(R.string.home_back), close, Modifier.weight(1f), primary = false, leadingIcon = "back")
            if (showToggle) toggle(Modifier.weight(1f))
        } }) { map() }
}

@Composable private fun MapKey(fill: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Box(Modifier.size(12.dp).background(fill, RoundedCornerShape(3.dp)))
        val c = SentriTheme.colors
        val countLength = label.takeWhile(Char::isDigit).length
        Text(buildAnnotatedString {
            withStyle(SpanStyle(color = c.ink, fontWeight = FontWeight.Bold)) { append(label.take(countLength)) }
            append(label.drop(countLength))
        }, fontFamily = SentriType.sans, color = c.muted, fontSize = 13.sp, maxLines = 1)
    }
}

@Composable private fun DoorBand(label: String, at: PenMapSide, back: Boolean = false) {
    val c = SentriTheme.colors
    Row(Modifier.fillMaxWidth().height(36.dp).background(c.well, RoundedCornerShape(9.dp)).padding(horizontal = 16.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp, when (at) {
            PenMapSide.LEFT -> Alignment.Start; PenMapSide.RIGHT -> Alignment.End; else -> Alignment.CenterHorizontally
        }), verticalAlignment = Alignment.CenterVertically) {
        SentriIcon("arrow-down", null, Modifier.size(16.dp).graphicsLayer { rotationZ = if (back) 180f else 0f }, tint = c.ink)
        Text(label, fontFamily = SentriType.sans, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = c.ink)
    }
    if (!back) Spacer(Modifier.height(10.dp))
}

@Composable private fun MapTile(tile: PenMapTile, members: List<PenMapPen>, tagPrefix: String, selected: Boolean,
    onTap: () -> Unit, onHold: () -> Unit, onRelease: () -> Unit) {
    val c = SentriTheme.colors
    val shared = members.size > 1
    val pen = members.first()
    val level = if (shared) if (members.any { it.level !in setOf(PenMapLevel.EMPTY, PenMapLevel.HIDDEN) })
        PenMapLevel.PLAIN else PenMapLevel.EMPTY else pen.level
    val enabled = shared || (pen.enabled && pen.destination != null)
    val fill = penMapFill(level, c)
    var pressed by remember { mutableStateOf(false) }
    val label = if (shared) stringResource(R.string.pen_map_range_accessibility, tile.label)
        else stringResource(R.string.pen_map_pen_accessibility, pen.code, stringResource(when (level) {
            PenMapLevel.NEEDS_YOU -> R.string.pen_map_level_needs
            PenMapLevel.IN_PROGRESS -> R.string.pen_map_level_progress
            PenMapLevel.PLAIN -> R.string.pen_map_level_plain
            PenMapLevel.EMPTY -> R.string.pen_map_level_empty
            PenMapLevel.HIDDEN -> R.string.pen_map_level_hidden
        }))
    val inherited = LocalViewConfiguration.current
    val holdConfiguration = remember(inherited) { object : ViewConfiguration by inherited {
        override val longPressTimeoutMillis = 350L
    } }
    val tap by rememberUpdatedState(onTap)
    val hold by rememberUpdatedState(onHold)
    val release by rememberUpdatedState(onRelease)
    CompositionLocalProvider(LocalViewConfiguration provides holdConfiguration) {
        Surface(Modifier.offset(x = tile.x.dp, y = tile.y.dp).width(tile.width.dp).height(tile.height.dp)
            .testTag(if (shared) "${tagPrefix}group:${pen.id}" else "$tagPrefix${pen.destination ?: pen.id}")
            .semantics {
                role = Role.Button; contentDescription = label
                if (enabled) onClick { onTap(); true } else disabled()
            }.pointerInput(tile.ids, enabled) {
                // Observe without consuming: moving away also dismisses a held peek, including after long press.
                if (enabled && !shared) awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                    do {
                        val event = awaitPointerEvent(PointerEventPass.Initial)
                        val finger = event.changes.firstOrNull { it.id == down.id }
                        if (finger == null || (finger.position - down.position).getDistance() > 12.dp.toPx()) release()
                    } while (event.changes.any { it.pressed })
                }
            }.pointerInput(tile.ids, enabled) {
                if (enabled) detectTapGestures(onTap = { tap() }, onLongPress = if (shared) null else ({ hold() }),
                    onPress = { pressed = true; try { tryAwaitRelease() } finally { pressed = false; release() } })
            }, color = if (pressed) fill.copy(red = fill.red * .94f, green = fill.green * .94f, blue = fill.blue * .94f) else fill,
            shape = RoundedCornerShape(12.dp), border = if (selected) BorderStroke(2.dp, c.ink) else if (level == PenMapLevel.PLAIN) BorderStroke(1.dp, c.line) else null) {
            Column(Modifier.fillMaxSize().padding(horizontal = if (shared) 6.dp else 2.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterVertically), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(tile.label, fontFamily = SentriType.mono, fontSize = if (shared) 13.sp else 15.sp, maxLines = 1,
                    fontWeight = if (level == PenMapLevel.EMPTY || level == PenMapLevel.HIDDEN) FontWeight.Medium else FontWeight.SemiBold,
                    color = when (level) {
                        PenMapLevel.NEEDS_YOU -> Color(0xFF5C3F00); PenMapLevel.IN_PROGRESS -> c.progressFillInk
                        PenMapLevel.EMPTY, PenMapLevel.HIDDEN -> c.muted; else -> c.ink
                    })
                if (shared) Row(Modifier.fillMaxWidth().height(8.dp), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                    members.forEach { member -> Box(Modifier.weight(1f).fillMaxHeight().background(when {
                        level == PenMapLevel.EMPTY -> c.paper
                        member.level == PenMapLevel.PLAIN -> c.handle
                        else -> penMapFill(member.level, c)
                    }, RoundedCornerShape(2.dp))) }
                }
            }
        }
    }
}
