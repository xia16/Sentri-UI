package com.sentri.home.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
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
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.text
import com.sentri.home.model.Home
import com.sentri.home.model.Mode
import com.sentri.home.model.Step
import com.sentri.home.model.View
import com.sentri.home.model.Window
import com.sentri.home.model.Zoom
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Where Home hands over to the rest of the app. [start]: a Start was tapped (a room for a step). [goIn]: a room's card
 * was tapped, to go in to the room. Left null, Home stands in: Start ticks the room done, going in says it would open.
 */
class HomeDoors(val start: ((Step, String) -> Unit)? = null, val goIn: ((String) -> Unit)? = null)

/** Home's sizes, in dp, as the board has them on a 390 × 844 phone. */
private object Size {
    /** Above the map's window: the search bar and the place pill. */
    val ABOVE = 112.dp
    /** The plan minimised: its bar and the space under it. */
    val BAR = 80.dp
    /** The round map button, and its gap above the drawer. */
    val MAP_BTN = 52.dp
    val MAP_BTN_ABOVE = 66.dp
    val GRAB = 19.dp
    val GLIDE = 520
    val SHEET_EASE = CubicBezierEasing(.2f, .8f, .2f, 1f)
}

/**
 * Home: the farm map, and the daily plan in a drawer at half the screen. A new day opens on the plan, the next step
 * open. The drawer has two stops: half, or the plan minimised to a bar (still the plan) to look around the map. The
 * map locks on to what the drawer is about and glides there; move it yourself and it lets go, and the drawer fades
 * while your finger is on the map. One round button zooms out to the whole farm and back onto the plan.
 *
 * [farmView] starts pinched all the way out (for screenshots).
 */
@Composable
fun HomeScreen(start: Home, doors: HomeDoors = HomeDoors(), farmView: Boolean = false) {
    var home by remember { mutableStateOf(start) }
    var toast by remember { mutableStateOf<String?>(null) }
    BoxWithConstraints(Modifier.fillMaxSize().background(Hue.ground)) {
        val density = LocalDensity.current
        val topInset = WindowInsets.statusBars.asPaddingValues().calculateTopPadding()
        val bottomInset = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
        val screenH = maxHeight
        val third = screenH / 3
        val half = screenH / 2
        val scope = rememberCoroutineScope()
        // a room's page fits what it holds, up to half
        var roomFit by remember { mutableStateOf<Dp?>(null) }
        val bar = home.room == null && home.mode == Mode.Min
        val sheetTarget = when {
            bar -> Size.BAR + bottomInset
            home.room != null -> roomFit?.coerceIn(third, half) ?: half
            else -> half
        }
        val sheetH by animateDpAsState(sheetTarget, tween(280, easing = Size.SHEET_EASE), label = "drawer")
        val top = (topInset + Size.ABOVE).value
        val win = Window(maxWidth.value, top, (screenH - sheetH).value)
        val goal = Window(maxWidth.value, top, (screenH - sheetTarget).value)
        // the map rests on what the drawer is about: the step's rooms framed, or (swiped) the room in view centred at
        // that zoom; in free flow your rooms with work; nothing at all, the whole farm
        fun frame(h: Home) = h.aim().let { a ->
            if (a.rooms.isEmpty()) return@let Zoom.farmView(h.farm, goal)
            val fit = Zoom.frame(a.rooms.map { h.farm.room(it).box }, goal, h.farm)
            val c = a.centre?.let { h.farm.room(it).box } ?: return@let fit
            Zoom.clamp(Zoom.centre(c.cx, c.cy, fit.scale, goal), h.farm, goal)
        }
        var view by remember { mutableStateOf(if (farmView) Zoom.farmView(start.farm, goal) else frame(start)) }
        var locked by remember { mutableStateOf(!farmView) }
        var glide by remember { mutableStateOf<Job?>(null) }
        fun glideTo(to: View, lock: Boolean) {
            glide?.cancel()
            val from = view
            locked = lock
            glide = scope.launch {
                Animatable(0f).animateTo(1f, tween(Size.GLIDE, easing = CubicBezierEasing(.65f, 0f, .35f, 1f))) {
                    view = Zoom.between(from, to, value, goal)
                }
            }
        }
        val relock = { glideTo(frame(home), true) }
        // what the drawer is about changed: the map follows it, if it's locked on
        LaunchedEffect(home.aim(), sheetTarget) { if (locked) glideTo(frame(home), true) }
        // picking a step, swiping to a room or opening one puts the map back on it; minimising only gives it the screen
        val change: (Home.() -> Home) -> Unit = { f ->
            val next = home.f()
            if (next.focus != home.focus || next.at != home.at || next.open != home.open || next.room != home.room) {
                locked = true
            }
            home = next
        }
        val act = PlanActions(change) { s, code ->
            doors.start?.invoke(s, code) ?: run { locked = true; home = home.finish(s.n, code) }
        }
        val goIn: (String) -> Unit = { code ->
            doors.goIn?.invoke(code) ?: run { toast = "${home.farm.room(code).name} opens" }
        }
        BackHandler(home.room != null) { home = home.leaveRoom() }
        // a finger moving the map: the drawer fades so the farm shows through, and comes back when it lifts
        var moving by remember { mutableStateOf(false) }

        FarmMap(
            home, view, win, Modifier.fillMaxSize(),
            onMove = { pan, zoom, at ->
                glide?.cancel()
                locked = false
                moving = true
                val z = if (zoom != 1f) Zoom.pinch(view, zoom, at.x, at.y, home.farm, win) else view
                view = Zoom.clamp(View(z.scale, z.x - pan.x / z.scale, z.y - pan.y / z.scale), home.farm, win)
            },
            onTap = { fx, fy ->
                if (Zoom.isFarmView(view, home.farm)) {
                    // the farm view: a tap goes in to that building, at a size you can tap
                    val b = home.farm.buildingAt(fx, fy)
                    glideTo(Zoom.frame(home.farm.roomsIn(b.name).map { it.box }, goal, home.farm), false)
                } else home.farm.roomAt(fx, fy)?.let { r -> home = home.openRoom(r.code) }
            },
            onRelease = { moving = false },
        )

        // the top: search, and where you are (the building the map is on while it follows the drawer, else the one in
        // the middle of the view, or the farm). A tap goes back.
        val where = when {
            Zoom.isFarmView(view, home.farm) -> home.farm.name
            locked && home.aimBuilding != null -> home.aimBuilding!!
            else -> home.farm.buildingAt(view.toFarmX(win.w / 2), view.toFarmY(win.mid)).name
        }
        Column(Modifier.padding(top = topInset + 4.dp, start = 12.dp, end = 12.dp), Arrangement.spacedBy(10.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    Modifier.weight(1f).height(48.dp).shadow(6.dp, RoundedCornerShape(16.dp))
                        .clip(RoundedCornerShape(16.dp))
                        .background(Color.White).padding(horizontal = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Ico.Search, 20.dp, Hue.ink)
                    Spacer(Modifier.width(10.dp))
                    Text("Pig, pen or room", Modifier.weight(1f), style = text(16.0, 400, Hue.quiet))
                    Icon(Ico.Scan, 20.dp, Hue.ink)
                }
                Box(
                    Modifier.size(58.dp, 48.dp).shadow(6.dp, RoundedCornerShape(16.dp)).clip(RoundedCornerShape(16.dp))
                        .background(Color.White),
                    Alignment.Center,
                ) { Icon(Ico.More, 22.dp, Hue.ink, 3f) }
            }
            Row(
                Modifier.height(44.dp).shadow(6.dp, RoundedCornerShape(14.dp)).clip(RoundedCornerShape(14.dp))
                    .background(Color.White)
                    .clickable { relock() }.padding(start = 12.dp, end = 16.dp)
                    .semantics { contentDescription = "$where, back to what's next" },
                verticalAlignment = Alignment.CenterVertically,
            ) {
                GlyphIcon(Glyph.Place, 18.dp, Hue.blue)
                Spacer(Modifier.width(8.dp))
                Text(where, style = text(15.0, 400, Hue.ink), maxLines = 1)
            }
        }

        // the zoom button, right, in thumb reach just above the drawer. Two stops, one hand: out to the whole farm from
        // wherever you are; in again onto the plan, which also recentres it. The day done: in to where it ended
        val far = Zoom.isFarmView(view, home.farm)
        Box(
            Modifier.offset(x = maxWidth - 14.dp - Size.MAP_BTN, y = screenH - sheetH - Size.MAP_BTN_ABOVE)
                .size(Size.MAP_BTN).shadow(8.dp, CircleShape).clip(CircleShape).background(Color.White)
                .clickable {
                    val last = home.steps.last()
                    when {
                        !far -> glideTo(Zoom.farmView(home.farm, goal), false)
                        home.room == null && home.current == null ->
                            glideTo(Zoom.frame(last.rooms.map { home.farm.room(it).box }, goal, home.farm), false)
                        else -> relock()
                    }
                }
                .semantics { contentDescription = if (far) "Back to the plan" else "Whole farm" },
            Alignment.Center,
        ) { GlyphIcon(if (far) Glyph.Collapse else Glyph.Expand, 22.dp, Hue.ink, 2.2f) }

        if (bar) MinBar(
            home,
            Modifier.align(Alignment.BottomCenter).padding(start = 16.dp, end = 16.dp, bottom = 16.dp + bottomInset)
                .pointerInput(Unit) {
                    var moved = 0f
                    detectVerticalDragGestures(
                        onDragStart = { moved = 0f },
                        onDragEnd = { if (moved < -24.dp.toPx()) change { restore() } }
                    ) { _, dy -> moved += dy }
                }
        ) {
            change { restore() }
        } else Drawer(home, sheetH, bottomInset, moving, act, goIn, onFit = { roomFit = it }, change)

        toast?.let { t ->
            LaunchedEffect(t) { delay(1400); toast = null }
            Box(
                Modifier.align(Alignment.TopCenter).padding(top = topInset + 116.dp).height(40.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Hue.ink).padding(horizontal = 16.dp),
                Alignment.Center,
            ) { Text(t, style = text(14.0, 400, Color.White)) }
        }
    }
}

/**
 * The drawer at half: the plan, scrolling, or a room's page. A swipe down from the top of it (or on its handle)
 * minimises the plan, or closes the room. The plan rests on the step you're on, under its building's name, the done
 * ones above it; a step just finished stays in view, with the next one open under it. [faded]: a finger is moving
 * the map, so only a ghost of the drawer is left.
 */
@Composable
private fun androidx.compose.foundation.layout.BoxWithConstraintsScope.Drawer(
    home: Home, height: Dp, bottomInset: Dp, faded: Boolean, act: PlanActions, goIn: (String) -> Unit,
    onFit: (Dp) -> Unit, change: (Home.() -> Home) -> Unit,
) {
    val density = LocalDensity.current
    val swipe = with(density) { 24.dp.toPx() }
    val list = rememberLazyListState()
    val ghost by animateFloatAsState(if (faded) 1f else 0f, tween(200), label = "ghost")
    // closing a step leaves the list where it is
    var openBefore by remember { mutableStateOf(home.open) }
    var placed by remember { mutableStateOf(false) }
    LaunchedEffect(home.focus, home.working?.n, home.mode, home.room, home.justDone) {
        val closed = home.open.size < openBefore.size
        openBefore = home.open
        if (home.room != null || home.mode == Mode.Min) return@LaunchedEffect
        val n = home.justDone ?: home.focus ?: home.working?.n
        if (n == null) {   // the day done: every step, ticked, from the top
            if (placed) list.animateScrollToItem(0) else list.scrollToItem(0)
            placed = true
            return@LaunchedEffect
        }
        if (closed && home.justDone == null) return@LaunchedEffect
        val at = home.planIndex()[n] ?: 0
        val under = -with(density) { PlanLook.BUILDING.roundToPx() }
        if (placed) list.animateScrollToItem(at, under) else list.scrollToItem(at, under)
        placed = true
    }
    // a swipe down from the top of the list: the plan minimises, a room closes
    val down = remember(home.room, home.mode) {
        object : NestedScrollConnection {
            var pulled = 0f
            override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
                if (source == NestedScrollSource.UserInput && available.y > 0) {
                    pulled += available.y
                    if (pulled > swipe) { pulled = 0f; change { pull(false) } }
                }
                return Offset.Zero
            }
            override suspend fun onPreFling(available: Velocity): Velocity { pulled = 0f; return Velocity.Zero }
        }
    }
    val shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp)
    Column(
        Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(height)
            .shadow(16.dp * (1 - ghost), shape)
            .background(Hue.sheet.copy(alpha = 1f - .6f * ghost), shape),
    ) {
        // the handle: drag it down, or tap it, to minimise the plan (or close the room)
        Box(
            Modifier.fillMaxWidth().height(Size.GRAB).pointerInput(Unit) {
                var moved = 0f
                detectVerticalDragGestures(
                    onDragStart = { moved = 0f },
                    onDragEnd = { if (kotlin.math.abs(moved) > 6) change { pull(moved < 0) } }
                ) { _, dy -> moved += dy }
            }.clickable { change { pull(false) } }.semantics { contentDescription = "Drag down to minimise" },
            Alignment.Center,
        ) { Box(Modifier.size(40.dp, 5.dp).background(Hue.handle, RoundedCornerShape(3.dp))) }
        val room = home.room
        val content = Modifier.weight(1f).alpha(1f - ghost)
        if (room != null) Box(content.nestedScroll(down)) {
            Column(Modifier.verticalScroll(rememberScrollState())
                .padding(bottom = 24.dp + bottomInset)
                .onSizeChanged { onFit(with(density) { Size.GRAB + it.height.toDp() }) }) {
                RoomPage(home, room, act, goIn) { change { leaveRoom() } }
            }
        } else Column(content) {
            PlanHeader(home) { change { minimise() } }
            PlanList(home, list, true, 24.dp + bottomInset, act, Modifier.weight(1f).nestedScroll(down))
        }
    }
}
