package com.sentri.home.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateDpAsState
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
    val ABOVE = 66.dp
    /** The plan closed: the Follow button and the space under it. */
    val BAR = 80.dp
    val GRAB = 19.dp
    val GLIDE = 520
    val SHEET_EASE = CubicBezierEasing(.2f, .8f, .2f, 1f)
}

/**
 * Home: the farm map, and the daily plan in a drawer at a third of the screen (pull it to half to scroll it). A new
 * day opens on the plan, the next step open; ✕ closes the plan and the map becomes the page. The map locks on to
 * what the drawer is about and glides there; move it yourself and it lets go, with Back on the map to bring it back.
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
        val free = home.room == null && home.mode == Mode.Free
        val sheetTarget = when {
            free -> Size.BAR + bottomInset
            home.room != null && home.half -> roomFit?.coerceIn(third, half) ?: half
            home.half -> half
            else -> third
        }
        val sheetH by animateDpAsState(sheetTarget, tween(280, easing = Size.SHEET_EASE), label = "drawer")
        val top = (topInset + Size.ABOVE).value
        val win = Window(maxWidth.value, top, (screenH - sheetH).value)
        val goal = Window(maxWidth.value, top, (screenH - sheetTarget).value)
        fun frame(h: Home) = h.subject().let { s ->
            if (s.isEmpty()) Zoom.farmView(h.farm, goal) else Zoom.frame(s.map { h.farm.room(it).box }, goal, h.farm)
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
        LaunchedEffect(home.subject(), sheetTarget) { if (locked) glideTo(frame(home), true) }
        // following the plan, or closing it, puts the map back on what the drawer is about
        val change: (Home.() -> Home) -> Unit = { f ->
            val next = home.f()
            if (next.mode != home.mode) locked = true
            home = next
        }
        val act = PlanActions(change) { s, code ->
            doors.start?.invoke(s, code) ?: run { home = home.finish(s.n, code) }
        }
        val goIn: (String) -> Unit = { code ->
            doors.goIn?.invoke(code) ?: run { toast = "${home.farm.room(code).name} opens" }
        }
        BackHandler(home.room != null || !locked) { if (home.room != null) home = home.leaveRoom() else relock() }

        FarmMap(
            home, view, win, Modifier.fillMaxSize(),
            onMove = { pan, zoom, at ->
                glide?.cancel()
                locked = false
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
        )

        // the top: search, and where you are (the building in the middle of the view, or the farm). A tap goes back.
        val where = if (Zoom.isFarmView(view, home.farm)) {
            home.farm.name
        } else {
            home.farm.buildingAt(view.toFarmX(win.w / 2), view.toFarmY(win.mid)).name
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

        // Back sits on the map, just above the drawer: out of a room, or back from browsing
        if (home.room != null || !locked) Box(
            Modifier.offset(x = 14.dp, y = screenH - sheetH - 66.dp).size(52.dp).shadow(8.dp, CircleShape)
                .clip(CircleShape)
                .background(Color.White).clickable { if (home.room != null) home = home.leaveRoom() else relock() }
                .semantics { contentDescription = "Back to your day" },
            Alignment.Center,
        ) { Icon(Ico.Left, 24.dp, Hue.ink, 2.2f) }

        if (free) FollowButton(
            home,
            Modifier.align(Alignment.BottomCenter).padding(start = 16.dp, end = 16.dp, bottom = 16.dp + bottomInset)
        ) {
            change { follow() }
        } else Drawer(home, sheetH, bottomInset, act, goIn, onFit = { roomFit = it }, change)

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
 * The drawer: a third of the screen, where it doesn't scroll (a swipe up brings it to half), or half, where it
 * scrolls (a swipe down at the top lets it back). The day rests on the step you're on, under its building's name.
 */
@Composable
private fun androidx.compose.foundation.layout.BoxWithConstraintsScope.Drawer(
    home: Home, height: Dp, bottomInset: Dp, act: PlanActions, goIn: (String) -> Unit,
    onFit: (Dp) -> Unit, change: (Home.() -> Home) -> Unit,
) {
    val density = LocalDensity.current
    val swipe = with(density) { 24.dp.toPx() }
    val list = rememberLazyListState()
    // the day keeps your place: it rests on the step opened last, else the one you're on, under its building's name.
    // Closing a step leaves the list where it is.
    var openBefore by remember { mutableStateOf(home.open) }
    var placed by remember { mutableStateOf(false) }
    LaunchedEffect(home.focus, home.current?.n, home.half, home.mode, home.room) {
        val closed = home.open.size < openBefore.size
        openBefore = home.open
        if (home.room != null || home.mode == Mode.Free || closed) return@LaunchedEffect
        val n = home.focus ?: home.current?.n
        val at = n?.let { home.planIndex()[it] } ?: (list.layoutInfo.totalItemsCount - 1).coerceAtLeast(0)
        val under = -with(density) { PlanLook.BUILDING.roundToPx() }
        if (placed) list.animateScrollToItem(at, under) else list.scrollToItem(at, under)
        placed = true
    }
    // at half, a swipe down from the top of the list lets the drawer back to a third
    val down = remember(home.half) {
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
    Column(
        Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(height)
            .shadow(16.dp, RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp))
            .background(Hue.sheet, RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp)),
    ) {
        // the handle: drag it up for half, down for a third; a tap does the same
        Box(
            Modifier.fillMaxWidth().height(Size.GRAB).pointerInput(Unit) {
                var moved = 0f
                detectVerticalDragGestures(
                    onDragStart = { moved = 0f },
                    onDragEnd = { if (kotlin.math.abs(moved) > 6) change { pull(moved < 0) } }
                ) { _, dy -> moved += dy }
            }.clickable { change { pull(!this.half) } }.semantics { contentDescription = "Drawer: a third or half" },
            Alignment.Center,
        ) { Box(Modifier.size(40.dp, 5.dp).background(Hue.handle, RoundedCornerShape(3.dp))) }
        // at a third the drawer doesn't scroll: a swipe up brings it to half
        val peek = Modifier.pointerInput(home.half) {
            if (home.half) return@pointerInput
            var moved = 0f
            detectVerticalDragGestures(
                onDragStart = { moved = 0f },
                onDragEnd = { if (moved < -swipe) change { pull(true) } }
            ) { _, dy -> moved += dy }
        }
        val room = home.room
        if (room != null) Box(Modifier.weight(1f).then(peek).nestedScroll(down)) {
            Column(Modifier.verticalScroll(rememberScrollState(), enabled = home.half)
                .padding(bottom = 24.dp + bottomInset)
                .onSizeChanged { onFit(with(density) { Size.GRAB + it.height.toDp() }) }) {
                RoomPage(home, room, act, goIn)
            }
        } else Column(Modifier.weight(1f).then(peek)) {
            PlanHeader { change { close() } }
            PlanList(home, list, home.half, 24.dp + bottomInset, act, Modifier.weight(1f).nestedScroll(down))
        }
    }
}
