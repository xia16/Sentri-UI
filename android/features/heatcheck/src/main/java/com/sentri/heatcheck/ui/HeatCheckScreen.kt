package com.sentri.heatcheck.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Look
import com.sentri.design.footer
import com.sentri.heatcheck.HeatCheckDoors
import com.sentri.heatcheck.R
import com.sentri.heatcheck.model.Ahead
import com.sentri.heatcheck.model.Edge
import com.sentri.heatcheck.model.Event
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.model.Tile
import com.sentri.heatcheck.model.on
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
internal fun HeatCheckScreen(
    state: () -> HeatCheck,
    onEvent: (Event) -> Unit,
    doors: HeatCheckDoors,
    onFinish: () -> Unit,
) {
    // keys keep one height, so very large system text is held at 1.15
    val d = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides Density(d.density, d.fontScale.coerceAtMost(1.15f))) {
        Screen(state, onEvent, doors, onFinish)
    }
}

@Composable
private fun rememberWords(): Words {
    val measurer = rememberTextMeasurer(0)
    val density = LocalDensity.current
    val res = LocalContext.current.resources
    return remember(density) {
        Words(
            measurer,
            density,
            res.getString(R.string.in_heat),
            res.getString(R.string.signs),
            res.getString(R.string.no_tag),
            res.getString(R.string.back),
            res.getString(R.string.loose_in),
            res.getString(R.string.you),
        )
    }
}

@Composable
private fun Screen(
    state: () -> HeatCheck,
    onEvent: (Event) -> Unit,
    doors: HeatCheckDoors,
    onFinish: () -> Unit,
) {
    val fingers = remember { Pinch() }
    val ground by animateColorAsState(if (state().onFloor) Look.floor else Look.page)
    BoxWithConstraints(Modifier.fillMaxSize().drawBehind { drawRect(ground) }.pinch(fingers)) {
        val density = LocalDensity.current
        val scope = rememberCoroutineScope()
        val words = rememberWords()
        val touch = LocalHapticFeedback.current
        val focus = LocalFocusManager.current
        fun px(v: Dp) = with(density) { v.toPx() }
        val s = state()
        val tall = maxHeight
        val top = with(density) { WindowInsets.statusBars.getTop(this).toDp() }
        val foot = footer()
        // read only while laying out: the keyboard moves every frame
        val ime = WindowInsets.ime
        val bar = EDGE + FIND + 8.dp
        /** How tall the panel under the thumb is. */
        fun panel(check: HeatCheck): Dp = foot + when {
            check.loose && check.fill != null && check.ask == null -> TYPING
            else -> REMOTE
        }
        fun footOf(check: HeatCheck) = px(if (check.home) foot + CARD + bar + 6.dp else panel(check) + bar)
        val view = remember(constraints, top, foot) {
            BoardView(
                constraints.maxWidth.toFloat(),
                constraints.maxHeight.toFloat(),
                density.density,
                px(top + HEADS + 10.dp),
                px(top + TABS),
                px(top + 8.dp),
                scope,
                ::footOf,
                state(),
            )
        }

        var over by remember { mutableStateOf<Over?>(null) }
        var actions by remember { mutableStateOf<Sow?>(null) }
        var typing by remember { mutableStateOf(false) }
        val keys = LocalSoftwareKeyboardController.current
        // the panel's
        var height by remember { mutableFloatStateOf(0f) }
        fun typed() = px(TYPING + 12.dp) + maxOf(ime.getBottom(density).toFloat(), px(foot))
        fun doneTyping() {
            if (typing) height = typed()
            typing = false
            keys?.hide()
            scope.launch {
                delay(350)
                if (!typing) focus.clearFocus()
            }
        }
        // 1 = every bar is out of the way of a held sow
        val hidden = remember { Animatable(0f) }

        fun send(event: Event) {
            val a = state()
            val b = a.on(event)
            if (a == b) return
            if (typing) doneTyping()
            view.follow(a, b)
            onEvent(event)
        }
        val hear by rememberUpdatedState { tag: String -> send(Event.Scan(tag)) }
        LaunchedEffect(doors) { doors.scans.collect { hear(it) } }

        // ---- holding a sow
        fun hold(held: Held) {
            if (state().loose) send(Event.OpenStalls)
            touch.performHapticFeedback(HapticFeedbackType.LongPress)
            view.held = held
            scope.launch { hidden.animateTo(1f, MOVE) }
            view.footGoesStill(px(foot + 12.dp), false)
        }
        fun letGo() {
            view.held = null
            scope.launch { hidden.animateTo(0f, MOVE) }
            view.footGoesStill(footOf(state()), true)
        }
        fun drop(land: Boolean) {
            val h = view.held ?: return
            val to = if (land) view.drop(state()) else null
            letGo()
            if (to != null) {
                touch.performHapticFeedback(HapticFeedbackType.Confirm)
                send(Event.Move(h.sow.id, to))
            } else if (h.from == state().penOpen?.let(state().room::spot)) send(Event.OpenLoose)
        }

        // fingers together = out one level, fingers apart = into what is under them
        fingers.on = { over == null && actions == null && !typing && view.held == null }
        fingers.moved = { k -> view.pinch = k }
        fingers.left = {
            scope.launch {
                animate(view.pinch, 1f, animationSpec = spring(stiffness = 400f)) { v, _ -> view.pinch = v }
            }
        }
        fingers.out = {
            if (!state().home) {
                touch.performHapticFeedback(HapticFeedbackType.SegmentTick)
                send(Event.Out)
            }
        }
        fingers.into = { o ->
            view.hit(state(), o)
                ?.takeIf {
                    !view.to.card(it) ||
                        it.stall == null && !state().room.place(it.place).isStall && it != view.to.plan.loose
                }
                ?.let {
                    touch.performHapticFeedback(HapticFeedbackType.SegmentTick)
                    send(Event.Open(it))
                }
        }

        Board(
            state,
            view,
            words,
            { spot -> send(Event.Open(spot)) },
            { t ->
                when (t) {
                    is Tile.One -> if (t.sow.inCheck) send(Event.Pick(t.sow.id)) else actions = t.sow
                    is Tile.Group -> send(Event.Counting(true))
                    Tile.Add -> send(Event.Fill(view.to.plan.loose))
                }
            },
            ::hold,
            { drop(true) },
            { drop(false) },
            Modifier.fillMaxSize().graphicsLayer {
                val k = view.slide
                alpha = 1 - k
                val z = 1 + (view.pinch.coerceIn(.6f, 1.6f) - 1) * .3f
                scaleX = z
                scaleY = z
                when (view.entry) {
                    Edge.Far -> translationY = -k * size.height * .25f
                    Edge.Near -> translationY = k * size.height * .25f
                    Edge.Side -> translationX = (if (view.before) -k else k) * size.width * .4f
                }
            },
        )
        // sows may come or go by another phone
        LaunchedEffect(view, s.where) { view.refresh(s) }
        val heads = remember(view) { arrayOf(view.to) }
        // the headings leave with the map they belong to
        if (s.home) heads[0] = view.to
        Header(
            s,
            heads[0],
            view,
            top,
            Modifier.graphicsLayer {
                translationY = -view.work.value * size.height
                alpha = 1 - view.slide
            },
        )
        if (!s.home) BackHandler { if (typing && s.fill == null) doneTyping() else send(Event.Close) }

        // the status bar, and the fade under the search bar
        Box(
            Modifier
                .fillMaxWidth()
                .height(top + 8.dp)
                .background(Brush.verticalGradient(.7f to ground, 1f to ground.copy(alpha = 0f)))
        )
        val inPen = remember { arrayOf(s) }
        val finding = s.finding
        val open = s.penOpen != null && !finding
        if (open) inPen[0] = s
        val tabs = animateFloatAsState(if (open) 1f else 0f, MOVE)
        val tabsShow by remember { derivedStateOf { tabs.value > .01f } }
        if (tabsShow) inPen[0].penOpen?.let { p ->
            PenHead(inPen[0], p, top, { tabs.value }, ground) {
                send(if (it) Event.OpenLoose else Event.OpenStalls)
            }
        }
        if (open && !s.loose) Beyond(s, view)
        val far = s.ask?.spot?.room?.takeIf { it != s.roomId }
        AnimatedVisibility(far != null, Modifier.padding(top = top), fadeIn(), fadeOut(tween(60))) {
            val way = remember { far?.let { s.way(it) to s.sows.getValue(s.ask.sow).tag } }
            if (way != null) Way(way.first, way.second)
        }
        Box(
            Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .fillMaxHeight()
                .graphicsLayer {
                    translationY = size.height - view.foot - px(16.dp)
                    alpha = 1 - hidden.value
                }
                .background(
                    Brush.verticalGradient(0f to ground.copy(alpha = 0f), 1f to ground, endY = px(30.dp))
                )
        )

        // ---- the bars at the bottom
        Row(
            Modifier
                .align(Alignment.BottomCenter)
                .graphicsLayer {
                    translationY = -(view.foot - px(FIND + 8.dp)) + hidden.value * size.height * 14
                    alpha = if (typing || over == Over.Search) 0f else 1f
                }
                .padding(horizontal = EDGE)
                .fillMaxWidth()
        ) {
            if (!typing) {
                // always here, always one level out; so is pinching
                Box(Modifier.drawnIn(false) { view.work.value }) {
                    BarButton(Ico.Left, stringResource(R.string.map)) { if (!state().home) send(Event.Out) }
                }
                Find(Modifier.weight(1f), { over = Over.Search }) { over = Over.Scan }
                // a pen lies as it does on the map
                val turns by animateFloatAsState(if (s.loose || s.sideways || finding) 0f else 1f, MOVE)
                Box(Modifier.drawnIn(true) { turns }) {
                    Compass(if (view.to.scene.turned) -180f else 0f) {
                        if (view.spin == 0f) {
                            touch.performHapticFeedback(HapticFeedbackType.SegmentTick)
                            send(Event.Turn)
                        }
                    }
                }
            }
        }
        HomeCard(
            s,
            doors.leave,
            { over = Over.Rooms },
            { over = Over.Missing },
            { over = Over.Finish },
            { send(Event.Enter(it)) },
            Modifier
                .align(Alignment.BottomCenter)
                .graphicsLayer { translationY = maxOf(view.work.value, hidden.value) * px(CARD + foot + 30.dp) }
                .padding(start = EDGE, end = EDGE, bottom = foot),
        )

        val tallNow = px(panel(s))
        LaunchedEffect(tallNow, typing, s.home) {
            if (!s.home && !typing) if (view.work.value < .05f) height =
                tallNow else animate(height, tallNow, animationSpec = MOVE) { v, _ -> height = v }
        }
        LaunchedEffect(typing) {
            if (typing) {
                delay(350)
                view.footGoes(typed())
                view.bringBack(state())
            } else if (!state().home) {
                view.footGoes(footOf(state()))
                view.bringBack(state())
            }
        }
        val grabbed = view.held != null
        // leaving: the panel keeps what it showed until it is out of sight
        val seen = remember { arrayOf(s) }
        if (!s.home) seen[0] = s
        val out by remember(view) { derivedStateOf { view.work.value > .01f } }
        if (!s.home || out) {
            Panel(
                seen[0],
                words,
                typing,
                ::send,
                Wants(
                    { if (it) typing = true else doneTyping() },
                    { over = Over.Scan },
                    { actions = it },
                    { sow, answer ->
                        // scrolled away from her: bring her back, never answer out of sight
                        if (s.at?.let(view::shows) == false) view.bringBack(s)
                        else {
                            val fresh = s.answers[sow.id] != answer
                            touch.performHapticFeedback(HapticFeedbackType.Confirm)
                            send(Event.Record(sow.id, answer))
                            // long enough to see it land; it never turns the room or leaves by itself
                            if (fresh) scope.launch {
                                delay(260)
                                val now = state()
                                val a = now.ahead
                                if (now.sow == sow && a is Ahead.To && (!a.turns || now.sideways))
                                    send(Event.Next)
                            }
                        }
                    },
                ),
                foot,
                Modifier
                    .align(Alignment.BottomCenter)
                    .layout { m, c ->
                        // a growing panel slides up whole, its parts never squeezed
                        val h = (if (typing) typed() else height).toInt().coerceAtLeast(1)
                        val full = if (typing) h else maxOf(h, tallNow.toInt())
                        m.measure(c.copy(minHeight = full, maxHeight = full)).let {
                            layout(it.width, h) { it.place(0, 0) }
                        }
                    }
                    .graphicsLayer {
                        translationY = (1 - view.work.value + hidden.value) * (size.height + px(30.dp))
                    },
            )
        }

        // ---- what fades
        var last by remember { mutableStateOf(s.note) }
        if (s.note != null) last = s.note
        s.note?.let { n ->
            LaunchedEffect(n) {
                delay(if (s.undo != null) 6000 else 3200)
                onEvent(Event.Faded(n))
            }
        }
        AnimatedVisibility(
            s.note != null && !grabbed,
            Modifier.align(Alignment.BottomCenter).graphicsLayer { translationY = -(view.foot + px(8.dp)) },
            fadeIn() + scaleIn(initialScale = .9f),
            fadeOut() + scaleOut(targetScale = .95f),
        ) { last?.let { n -> Toast(s, n, { send(Event.TakeBack) }, Modifier) } }

        LaunchedEffect(grabbed) {
            var t = 0L
            if (grabbed) while (true) withFrameNanos {
                if (t > 0) view.pull((it - t) / 1e9f)
                t = it
            }
        }

        // ---- the sow under the finger
        view.held?.let { h ->
            Box(
                Modifier
                    .graphicsLayer {
                        translationX = view.finger.x - size.width / 2
                        translationY = view.finger.y - size.height - px(22.dp)
                        rotationZ = -4f
                    }
                    .size(150.dp, 64.dp)
                    .shadow(14.dp, RoundedCornerShape(14.dp))
                    .drawBehind { sowKey(words, s, h.sow, null, false) }
            )
        }

        // ---- over everything
        when (over) {
            Over.Search -> Search(
                s,
                words,
                top,
                { view.foot - px(FIND + 8.dp) },
                { if (over == Over.Search) over = null },
                { over = Over.Scan },
                { send(Event.Visit(it)) },
            ) { send(Event.Find(it.id)) }
            Over.Scan -> doors.scanner(s, { over = null }) {
                touch.performHapticFeedback(HapticFeedbackType.Confirm)
                send(Event.Scan(it))
            }
            Over.Rooms -> Rooms(s, { over = null }) { send(Event.Enter(it)) }
            Over.Missing -> Missing(s, words, { over = null }) { send(Event.Visit(it)) }
            Over.Finish -> Finish(s, { over = null }, onFinish)
            null -> {}
        }
        actions?.let { doors.actions(it) { actions = null } }
    }
}

/** A bar button that takes up room as it comes in: [k] 0 = not there, 1 = there, with the gap beside it. */
private fun Modifier.drawnIn(gapFirst: Boolean, k: () -> Float) = graphicsLayer {
    alpha = k().coerceIn(0f, 1f)
}.layout { m, c ->
    val p = m.measure(c)
    val gap = 8.dp.roundToPx()
    val w = ((p.width + gap) * k().coerceIn(0f, 1f)).toInt()
    layout(w, p.height) { if (w > 0) p.place(if (gapFirst) gap else w - gap - p.width, 0) }
}
