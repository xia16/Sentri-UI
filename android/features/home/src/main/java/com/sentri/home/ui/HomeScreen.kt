package com.sentri.home.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.text
import com.sentri.home.model.Day
import com.sentri.home.model.Focus
import com.sentri.home.model.View
import com.sentri.home.model.Window
import com.sentri.home.model.Zoom
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/** Room the search bar and the building chip take above the map's window. */
private val ABOVE = 124.dp

/**
 * Home: the map on top, the day underneath, half and half when you come in. The map locks on to what the sheet
 * is about (the next step, a chosen step, the room you're in); move it yourself and it lets go, with a way back.
 */
@Composable
fun HomeScreen(start: Day) {
    var day by remember { mutableStateOf(start) }
    BoxWithConstraints(Modifier.fillMaxSize().background(Hue.ground)) {
        val density = LocalDensity.current
        val topInset = WindowInsets.statusBars.asPaddingValues().calculateTopPadding()
        val bottomInset = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
        val screenH = maxHeight
        // the sheet: half the screen when you come in, pulled up for the whole day
        val half = screenH * .5f
        val high = topInset + 64.dp
        val sheetTop = remember { Animatable(half.value) }
        val scope = rememberCoroutineScope()
        val win = Window(maxWidth.value, (topInset + ABOVE).value, sheetTop.value)
        val furthest = Zoom.furthest(day.farm)
        fun frame(d: Day) = Zoom.frame(d.target().map { d.farm.room(it).box }, win, furthest)
        var view by remember { mutableStateOf(frame(start)) }
        var locked by remember { mutableStateOf(true) }
        var glide by remember { mutableStateOf<Job?>(null) }
        fun glideTo(to: View) {
            glide?.cancel()
            val from = view
            glide = scope.launch {
                val t = Animatable(0f)
                t.animateTo(1f, tween(520, easing = FastOutSlowInEasing)) { view = from.lerp(to, value) }
            }
            locked = true
        }
        // a new focus: the map follows it
        LaunchedEffect(day.focus, day.next?.id, (day.focus as? Focus.Doing)?.let { day.here(day.step(it.step)) }, sheetTop.targetValue) {
            if (sheetTop.targetValue > half.value - 1) glideTo(frame(day))
        }
        val on: (Day.() -> Day) -> Unit = { f -> day = day.f() }
        BackHandler(day.focus != Focus.Day || day.listOpen) { day = if (day.listOpen) day.toggleList() else day.back() }

        FarmMap(
            day, view, Modifier.fillMaxSize(), win.top - 8,
            onMove = { pan, zoom, at ->
                glide?.cancel()
                locked = false
                val z = if (zoom != 1f) Zoom.pinch(view, zoom, at.x, at.y, furthest) else view
                view = View(z.scale, z.x - pan.x / z.scale, z.y - pan.y / z.scale)
            },
            onRoom = { id -> day = day.openRoom(id) },
        )
        // what is in focus but off the map: it points from the edge
        // (only while the map has room for them: with the sheet pulled up it doesn't)
        val offscreen = if (win.h < 180) emptyList() else day.target().map { day.farm.room(it) }.filter { !Zoom.inView(it.box, view, win) }
        offscreen.take(3).forEachIndexed { i, r ->
            val cx = view.toScreenX(r.box.cx)
            val cy = view.toScreenY(r.box.cy)
            val left = cx < 0
            val y = cy.coerceIn(win.top + 60, win.bottom - 56) + i * 48
            EdgeMark(r.name, left, Modifier.offset { IntOffset(if (left) (12 * density.density).roundToInt() else 0, (y * density.density).roundToInt()) }
                .then(if (left) Modifier else Modifier.align(Alignment.TopEnd).padding(end = 12.dp))) {
                glideTo(Zoom.centre(r.box.cx, r.box.cy, view.scale, win))
            }
        }
        // the top: search, and the building in view
        val building = day.farm.buildingAt(view.toFarmX(win.w / 2), view.toFarmY(win.top + win.h / 2)).name
        var listFor by remember { mutableStateOf(building) }
        Column(Modifier.padding(top = topInset + 8.dp, start = 16.dp, end = 16.dp), Arrangement.spacedBy(12.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    Modifier.weight(1f).height(48.dp).shadow(6.dp, RoundedCornerShape(16.dp)).clip(RoundedCornerShape(16.dp))
                        .background(Color.White).padding(horizontal = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Ico.Search, 19.dp, Hue.quiet, 2f)
                    Spacer(Modifier.width(10.dp))
                    Text("Pig, pen or room", Modifier.weight(1f), style = text(16.0, 400, Hue.quiet))
                    Icon(Ico.Scan, 20.dp, Hue.ink, 2f)
                }
                Box(
                    Modifier.size(48.dp).shadow(6.dp, RoundedCornerShape(16.dp)).clip(RoundedCornerShape(16.dp)).background(Color.White),
                    Alignment.Center,
                ) { Icon(Ico.More, 22.dp, Hue.ink, 3f) }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                BuildingChip(day, building, day.listOpen) { listFor = building; day = day.toggleList() }
                Spacer(Modifier.weight(1f))
                if (!locked && day.target().isNotEmpty()) BackTo(
                    when (val f = day.focus) {
                        Focus.Day -> "Next step"
                        is Focus.Chosen -> day.step(f.step).title
                        is Focus.Doing -> day.step(f.step).title
                        is Focus.InRoom -> day.farm.room(f.room).code
                    }
                ) { glideTo(frame(day)) }
            }
        }
        // the sheet
        Column(
            Modifier.offset { IntOffset(0, (sheetTop.value * density.density).roundToInt()) }.fillMaxWidth().height(screenH - Dp(sheetTop.value) + 40.dp)
                .shadow(16.dp, RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp))
                .background(Hue.sheet, RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp)),
        ) {
            Box(
                Modifier.fillMaxWidth().height(28.dp).pointerInput(Unit) {
                    var moved = 0f
                    detectVerticalDragGestures(
                        onDragStart = { moved = 0f },
                        onDragEnd = {
                            val to = if (moved < 0) high.value else half.value
                            scope.launch { sheetTop.animateTo(to, spring(stiffness = 500f)) }
                        },
                    ) { _, dy -> moved += dy; scope.launch { sheetTop.snapTo((sheetTop.value + dy / density.density).coerceIn(high.value, half.value + 80)) } }
                }.clickable {
                    scope.launch { sheetTop.animateTo(if (sheetTop.value > half.value - 1) high.value else half.value, spring(stiffness = 500f)) }
                },
                Alignment.Center,
            ) { Box(Modifier.size(40.dp, 5.dp).background(Color(0xFFC4CAB9), RoundedCornerShape(3.dp))) }
            Column(
                Modifier.weight(1f).verticalScroll(rememberScrollState())
                    .padding(start = 14.dp, end = 14.dp, bottom = bottomInset + 56.dp),
                Arrangement.spacedBy(8.dp),
            ) { SheetBody(day, on) }
        }
        if (day.listOpen) BuildingList(
            day, listFor, topInset + ABOVE - 4.dp,
            onBuilding = { b ->
                listFor = b
                val box = day.farm.buildings.first { it.name == b }.box
                glideTo(Zoom.frame(listOf(box), win, furthest))
            },
            onRoom = { id -> day = day.openRoom(id) },
            onClose = { day = day.toggleList() },
        )
        if (day.listOpen) Box(Modifier.padding(top = topInset + 68.dp, start = 16.dp)) {
            BuildingChip(day, listFor, true) { day = day.toggleList() }
        }
    }
}

/** Back to what the sheet is about, after the map was moved away from it. */
@Composable
private fun BackTo(what: String, onClick: () -> Unit) = Row(
    Modifier.shadow(6.dp, RoundedCornerShape(14.dp)).clip(RoundedCornerShape(14.dp)).background(Color.White)
        .clickable(onClick = onClick).height(44.dp).padding(start = 10.dp, end = 14.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    Icon(Ico.Place, 18.dp, Hue.blue, 2.2f)
    Spacer(Modifier.width(6.dp))
    Text(what, style = text(14.5, 600, Hue.blueInk))
}

/** A room in focus that is off the map, pointed to from the edge it lies beyond. */
@Composable
private fun EdgeMark(name: String, left: Boolean, modifier: Modifier, onClick: () -> Unit) = Row(
    modifier.shadow(6.dp, RoundedCornerShape(13.dp)).clip(RoundedCornerShape(13.dp)).background(Color.White)
        .clickable(onClick = onClick).height(40.dp).padding(horizontal = 10.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    if (left) Icon(Ico.Left, 15.dp, Hue.blue, 2.2f)
    Text(name, Modifier.padding(horizontal = 6.dp), style = text(14.0, 500, Hue.blueInk))
    if (!left) Icon(Ico.Right, 15.dp, Hue.blue, 2.2f)
}
