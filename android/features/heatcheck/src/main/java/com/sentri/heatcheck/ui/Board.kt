package com.sentri.heatcheck.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.Scrollable2DState
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.scrollable2D
import androidx.compose.foundation.overscroll
import androidx.compose.foundation.rememberOverscrollEffect
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.lerp as between
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.layer.CompositingStrategy
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.util.lerp
import com.sentri.design.Ico
import com.sentri.design.Look
import com.sentri.design.icon
import com.sentri.heatcheck.R
import com.sentri.heatcheck.model.Edge
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.model.Spot
import com.sentri.heatcheck.model.Tile
import com.sentri.heatcheck.model.name
import kotlin.math.hypot
import kotlin.math.pow
import kotlin.math.sqrt
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * A plan and how far it is slid: [x] from its left edge, [up] from its bottom. Its rows end at [base], from
 * the bottom of the screen.
 */
internal class Frame(val scene: Scene, plan: Plan) {
    var plan by mutableStateOf(plan)
    var x by mutableFloatStateOf(0f)
    var up by mutableFloatStateOf(0f)
    var base by mutableFloatStateOf(0f)
    /** Drawn big, with her ear tag. A pen's stalls seen from the aisle are not. */
    fun card(spot: Spot) = plan.cards && (spot.stall == null || scene.pen != null)
}

/** Room for the line of rooms above the small map. */
internal val WAY = 84.dp

/**
 * Opening an aisle or a pen. What you tapped lies at [from] on the [outer] picture and at [lands] on the
 * [inner] one.
 */
internal class Dive(val inner: Frame, val outer: Frame, val from: Offset, val lands: Offset)

/** A sow held by a finger. [from] is her stall, or the pen she was loose in. */
internal data class Held(val sow: Sow, val from: Spot)

/**
 * Everything about the board that moves. [head], [tabs] and [top] = where it starts under the header, under a
 * pen's tabs and under the status bar.
 */
internal class BoardView(
    val width: Float,
    val height: Float,
    val dp: Float,
    val head: Float,
    val tabs: Float,
    val top: Float,
    private val scope: CoroutineScope,
    private val footOf: (HeatCheck) -> Float,
    first: HeatCheck,
) {
    private val plans = HashMap<Scene, Plan>()
    private val frames = HashMap<Scene, Frame>()
    private fun tiles(check: HeatCheck, scene: Scene) =
        if (scene.loose) check.tiles(check.room.place(scene.pen!!)).size else 0
    private fun plan(check: HeatCheck, scene: Scene) = planOf(
        check.rooms.getValue(scene.room),
        scene,
        width,
        dp,
        tiles(check, scene),
    ).let {
        if (scene.from == null) it
        // in another room, the door you come in by
        else it.fitted(
            width,
            height - footOf(check) - topOf(scene),
            check.way(scene.room).dropLast(1).lastOrNull()?.name,
            28 * dp,
        )
    }
    private fun frame(check: HeatCheck, scene: Scene) = frames.getOrPut(scene) {
        Frame(scene, plans.getOrPut(scene) { plan(check, scene) }).also { f ->
            if (f.plan.w > width && check.room.corridor) f.x = f.plan.middle - width / 2
        }
    }

    private var home = first.home
    var to by mutableStateOf(frame(first, first.scene))
        private set
    /** The way in or out that is under way, and how far it is: 1 = there. */
    var dive: Dive? = null
        private set
    val q = Animatable(1f)
    /** 0 = the task card is out, 1 = working. */
    val work = Animatable(if (first.home) 0f else 1f)
    /** Where the bars stand, from the bottom of the screen. */
    var foot by mutableFloatStateOf(footOf(first))
        private set
    private var footTo = foot
    init { to.base = foot }
    var spin by mutableFloatStateOf(0f)
        private set
    /**
     * 1 = the next room, or a pen's other tab, is on its way in from [entry]: from the left when [before].
     */
    var slide by mutableFloatStateOf(0f)
        private set
    var entry = Edge.Far
        private set
    var before = false
        private set
    /** The key under a finger: a Spot or a Tile. */
    var pressed by mutableStateOf<Any?>(null)
    val ring = Animatable(1f)
    private var ringFrom: Spot? = null
    private var ringTo by mutableStateOf<Spot?>(null)
    val land = Animatable(1f)
    var landed: Set<String> = emptySet()
        private set
    /** Two fingers on the board: under 1 = closing, over 1 = opening. */
    var pinch by mutableFloatStateOf(1f)
    var held by mutableStateOf<Held?>(null)
    var finger by mutableStateOf(Offset.Zero)

    private fun topOf(scene: Scene) =
        if (scene.pen != null) tabs
        else if (scene.from != null) top + (if (scene.from != scene.room) WAY.value * dp else 0f)
        else if (home) head else top
    private fun space(frame: Frame) = height - footTo - topOf(frame.scene)
    private fun maxX(frame: Frame) = maxOf(0f, frame.plan.w - width)
    /** How far the rows can slide. A pen shorter than the screen stands against its far wall. */
    private fun lowUp(frame: Frame) = minOf(
        0f,
        if (frame.plan.ground || frame.scene.pen != null && !frame.scene.turned) frame.plan.h - space(frame)
        else 0f,
    )

    private fun maxUp(frame: Frame) = maxOf(lowUp(frame), frame.plan.h - space(frame))
    val scroll = Scrollable2DState { d ->
        if (q.value < 1f) return@Scrollable2DState Offset.Zero
        val f = to
        job?.cancel()
        val x = (f.x - d.x).coerceIn(minOf(0f, f.x), maxOf(maxX(f), f.x))
        val u = (f.up + d.y).coerceIn(minOf(lowUp(f), f.up), maxOf(maxUp(f), f.up))
        Offset(f.x - x, u - f.up).also {
            f.x = x
            f.up = u
        }
    }

    private var job: Job? = null
    fun glide(x: Float, up: Float) {
        val f = to
        job?.cancel()
        job = scope.launch {
            val x0 = f.x
            val u0 = f.up
            val x1 = x.coerceIn(0f, maxX(f))
            val u1 = up.coerceIn(lowUp(f), maxUp(f))
            animate(0f, 1f, animationSpec = spring(stiffness = 260f)) { k, _ ->
                f.x = lerp(x0, x1, k)
                f.up = lerp(u0, u1, k)
            }
        }
    }

    fun slideTo(end: Boolean) = glide(if (end) to.plan.w else 0f, to.up)
    private fun middle(frame: Frame, spot: Spot): Offset? = frame.plan.cells[spot]?.let {
        Offset(it.center.x - width / 2, frame.plan.h - it.center.y - space(frame) / 2)
    }

    fun bringBack(check: HeatCheck) {
        val p = check.at?.let { middle(to, it) }
        if (p != null) glide(p.x, p.y) else stay()
    }

    fun bring(l: List<Spot>) { l.firstOrNull()?.let { middle(to, it) }?.let { glide(it.x, it.y) } }
    /** The panel is changing height: what is on the screen stays where it is. */
    private fun stay() = glide(to.x, to.up + footTo - to.base)

    fun refresh(check: HeatCheck) { frames[check.scene]?.let { refloor(check, it) } }
    /** The loose sows take more or less room; what is on the screen stays where it is. */
    private fun refloor(check: HeatCheck, frame: Frame) {
        if (frame.plan.slot != null) {
            val h = frame.plan.h
            frame.plan = plan(check, frame.scene)
            frame.up += frame.plan.h - h
        }
    }

    /** The loose sows' keys. */
    fun tiles(check: HeatCheck, frame: Frame): List<Pair<Tile, Rect>> = frame.plan.slot
        ?.let { slot ->
            check.tiles(check.room.place(frame.scene.pen!!)).mapIndexed { i, t -> t to place(frame, slot(i)) }
        }
        .orEmpty()
    fun tile(check: HeatCheck, o: Offset): Tile? =
        if (q.value < 1f) null
        else tiles(check, to).firstOrNull { it.second.inflate(4 * dp).contains(o) }?.first
    private fun place(frame: Frame, rect: Rect): Rect =
        rect.translate(-frame.x, height - frame.base - frame.plan.h + frame.up)
    /** Everything that is one pen, as it lies on the screen. */
    private fun around(frame: Frame, code: String) = frame.plan.cells
        .filterKeys { it.place == code }.values
        .reduceOrNull { a, b ->
            Rect(
                minOf(a.left, b.left),
                minOf(a.top, b.top),
                maxOf(a.right, b.right),
                maxOf(a.bottom, b.bottom),
            )
        }
        ?.let { place(frame, it) }
    /**
     * The sow you tapped stays under your finger and moves to her own card. A pen not drawn stall by stall
     * opens from its middle.
     */
    private fun dive(check: HeatCheck, inner: Frame, outer: Frame, near: Spot?): Dive? {
        val code = inner.scene.pen
        val all = (
            if (code != null) check.room.penStrip(check.room.place(code))
            else check.room.aisleStrip(inner.scene.aisle ?: return null)
        ).all
        fun both(spot: Spot) = spot in outer.plan.cells && spot in inner.plan.cells
        val spot = near?.takeIf { it in all && both(it) }
            ?: if (code == null) all.firstOrNull(::both)
            ?: return null else null
        return if (spot != null) Dive(inner, outer, rect(outer, spot)!!.center, rect(inner, spot)!!.center)
        else
            Dive(
                inner,
                outer,
                (around(outer, code!!) ?: return null).center,
                Offset(width / 2, (top + height - inner.base) / 2),
            )
    }

    fun rect(frame: Frame, spot: Spot): Rect? = frame.plan.cells[spot]?.let { place(frame, it) }
    fun ringRect(): Rect? {
        val b = ringTo?.let { rect(to, it) } ?: return null
        val a = ringFrom?.let { rect(to, it) } ?: return b
        return between(a, b, ring.value)
    }

    /** On the small map only her place and yours can be tapped. */
    fun hit(check: HeatCheck, o: Offset): Spot? {
        val far = to.scene.from != null
        val m = (if (far) 18 else if (to.plan.cards) 5 else 2) * dp
        return to.plan.cells.entries
            .firstOrNull { (s, r) ->
                (!far || s == check.ask?.spot || s == check.here) && place(to, r).inflate(m).contains(o)
            }
            ?.key
    }

    fun shows(spot: Spot) =
        rect(to, spot)?.let { it.center.y in top..height - to.base && it.center.x in 0f..width } ?: true
    /** Stalls of the open pen with a sow to check that are off the screen, each way, the nearest first. */
    fun beyond(check: HeatCheck): Map<Ico, List<Spot>> {
        val f = to
        if (home || f.scene.pen == null || f.plan.slot != null) return emptyMap()
        return f.plan.cells.keys
            .filter { check.due(it) > 0 }
            .map { it to rect(f, it)!!.center }
            .sortedBy { (_, c) -> hypot(c.x - width / 2, c.y - height / 2) }
            .groupBy(
                { (_, c) ->
                    if (c.x < 0) Ico.Left
                    else if (c.x > width) Ico.Right
                    else if (c.y < tabs) Ico.Up else if (c.y > height - f.base) Ico.Down else Ico.Tick
                },
                { it.first },
            ) -
            Ico.Tick
    }

    /** The pen's own floor, between its rows. Its loose sows' tab has none. */
    fun inside(): Rect? = to.plan.floors.lastOrNull()?.let { place(to, it) }
    private fun floorAt(o: Offset) = to.plan.loose?.takeIf { inside()?.contains(o) == true }
    /**
     * Where the sow under the finger would land: a free stall, or the pen's floor for one who was in a stall.
     */
    fun drop(check: HeatCheck): Spot? {
        val h = held ?: return null
        return hit(check, finger)?.takeIf {
            it != h.from &&
                to.card(it) &&
                it != to.plan.loose &&
                check.sow(it) == null &&
                (it.stall != null || check.room.place(it.place).isStall)
        } ?: if (h.from.stall != null) floorAt(finger) else null
    }

    private var footJob: Job? = null
    /**
     * The bars move, and the rows with them. Unless [board] has just opened with its rows already in place.
     */
    fun footGoes(px: Float, board: Boolean = true) {
        if (px == footTo && foot == px) return
        footTo = px
        footJob?.cancel()
        val f = to
        val a = foot
        val b = f.base
        footJob = scope.launch {
            animate(0f, 1f, animationSpec = MOVE) { k, _ ->
                foot = lerp(a, px, k)
                if (board) f.base = lerp(b, px, k)
            }
        }
    }

    /**
     * The bars go or come back while a sow is held: the rows stay where they are. [fill] = unless more of
     * them can show.
     */
    fun footGoesStill(px: Float, fill: Boolean) {
        val f = to
        val a = foot
        val u = f.up
        footTo = px
        val b = minOf(u + px - a, maxUp(f)).let { if (fill) maxOf(it, lowUp(f)) else it }
        job?.cancel()
        footJob?.cancel()
        footJob = scope.launch {
            animate(0f, 1f, animationSpec = MOVE) { k, _ ->
                f.up = lerp(u, b, k)
                foot = lerp(a, px, k)
                f.base = foot
            }
        }
    }

    /** A held sow near the top or bottom of the screen pulls the rows along. */
    fun pull(seconds: Float) {
        val zone = 120 * dp
        val f = to
        val far = ((top + zone - finger.y) / zone).coerceIn(0f, 1f)
        val near = ((finger.y - height + zone) / zone).coerceIn(0f, 1f)
        if (far > 0 || near > 0) f.up =
            (f.up + (far - near) * 900 * dp * seconds).coerceIn(minOf(lowUp(f), f.up), maxOf(maxUp(f), f.up))
    }

    private fun comeIn(from: Float = 1f) {
        slide = from
        scope.launch { animate(from, 0f, animationSpec = spring(stiffness = 240f)) { v, _ -> slide = v } }
    }

    /** Moves the board from one state to the next. Call it just before the new state is shown. */
    fun follow(a: HeatCheck, b: HeatCheck) {
        if (b.loose) frames[b.scene]?.let { refloor(b, it) }
        val old = to
        val c = b.scene
        home = b.home
        val moved = c != old.scene
        // the bars were still on their way, say after letting go of a sow
        val cut = foot != footTo
        footGoes(footOf(b), !moved || c.sameSpot(old.scene))
        scope.launch { work.animateTo(if (b.home) 0f else 1f, MOVE) }
        if (c.room != old.scene.room) {
            frames.keys.removeAll { it.room == c.room }
            to = frame(b, c)
            to.base = footOf(b)
            dive = null
            scope.launch { q.snapTo(1f) }
            ringTo = null
            ringFrom = null
            val left = old.scene.room
            entry = when {
                b.rooms.getValue(c.room).doors.firstOrNull { it.to == left }?.edge == Edge.Side -> Edge.Side
                a.rooms.getValue(left).doors
                    .firstOrNull { it.to == c.room }
                    ?.let { (it.edge == Edge.Far) != old.scene.turned } == true -> Edge.Far
                else -> Edge.Near
            }
            before = false
            comeIn()
        } else if (c != old.scene) {
            val f = frame(b, c)
            if (c.sameSpot(old.scene)) {
                // turned round: what is in the middle stays in the middle
                f.x = (f.plan.w - width - old.x).coerceIn(0f, maxX(f))
                f.up = (f.plan.h - space(f) - old.up).coerceIn(lowUp(f), maxUp(f))
                f.base = old.base
                to = f
                spin = 180f
                scope.launch {
                    animate(
                        180f,
                        0f,
                        animationSpec = tween(OPEN_TURNED, easing = FastOutSlowInEasing),
                    ) { v, _ -> spin = v }
                }
            } else {
                f.base = footOf(b)
                (
                    (b.at ?: a.pen?.let { a.room.spot(a.room.place(it)) } ?: a.at)?.let { middle(f, it) }
                        ?: Offset(f.x, f.up)
                ).let {
                    f.x = it.x.coerceIn(0f, maxX(f))
                    f.up = it.y.coerceIn(lowUp(f), maxUp(f))
                }
                if (c.loose) f.up = maxUp(f)
                val into = c.pen != null || old.scene.pen == null && c.aisle != null
                job?.cancel()
                ringFrom = null
                // the pen's other tab
                if (c.pen != null && c.pen == old.scene.pen) {
                    dive = null
                    to = f
                    entry = Edge.Side
                    before = !c.loose
                    comeIn(.4f)
                } else {
                    dive = if (into) dive(b, f, old, b.at) else dive(a, old, f, a.at)
                    to = f
                    scope.launch {
                        q.snapTo(0f)
                        q.animateTo(1f, tween(OPEN, easing = FastOutSlowInEasing))
                    }
                }
            }
        } else if (b.home && !a.home) glide(old.x, old.up)
        else if (cut || b.loose && footOf(a) != footOf(b)) stay()
        if (b.loose && b.picked != a.picked) tiles(b, to)
            .firstOrNull { (t, r) ->
                t is Tile.One && t.sow.id in b.picked - a.picked && r.bottom > height - footTo
            }
            ?.let { glide(0f, to.up - (it.second.bottom - height + footTo) - 12 * dp) }
        val at = b.at.takeIf { !b.loose && it in to.plan.cells }
        if (at != ringTo) {
            ringFrom = ringTo?.takeIf { it in to.plan.cells }
            ringTo = at
            scope.launch {
                ring.snapTo(0f)
                ring.animateTo(1f, spring(stiffness = 420f))
            }
        }
        if (c == old.scene && at != null && (at != a.at || footOf(a) != footOf(b) || a.loose))
            middle(to, at)?.let { glide(it.x, it.y) }
        // a sow looked up close by: both places in sight
        if (c == old.scene && at != null && a.ask != b.ask)
            listOfNotNull(middle(to, at), b.ask?.spot?.let { middle(to, it) })
                .reduce { x, y -> (x + y) / 2f }
                .let { glide(it.x, it.y) }
        if (a.answers != b.answers) {
            landed = b.answers.keys - a.answers.keys
            scope.launch {
                land.snapTo(0f)
                land.animateTo(1f, tween(170))
            }
        }
    }
}

/** How long opening takes; a little longer when the room turns. Everything else moves with MOVE. */
private const val OPEN = 320
private const val OPEN_TURNED = 420
internal val MOVE = spring<Float>(stiffness = 380f, visibilityThreshold = .001f)

@Composable
internal fun Board(
    state: () -> HeatCheck,
    view: BoardView,
    words: Words,
    onTap: (Spot) -> Unit,
    onTile: (Tile) -> Unit,
    onHold: (Held) -> Unit,
    onDrop: () -> Unit,
    onCancel: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val scope = rememberCoroutineScope()
    val describe = stringResource(R.string.map_description)
    val inner = rememberGraphicsLayer()
    val outer = rememberGraphicsLayer()
    val kept = remember { arrayOfNulls<Dive>(1) }
    val stretch = rememberOverscrollEffect()
    var busy by remember { mutableStateOf(false) }
    Canvas(
        modifier
            .overscroll(stretch)
            .scrollable2D(view.scroll, overscrollEffect = stretch)
            .semantics { contentDescription = describe }
            .pointerInput(view) {
                detectDragGesturesAfterLongPress(
                    onDragStart = { o ->
                        val one = view.tile(state(), o) as? Tile.One
                        if (one != null && state().penOpen!!.stalls > 0) {
                            view.finger = o
                            view.pressed = null
                            onHold(Held(one.sow, view.to.plan.loose!!))
                            return@detectDragGesturesAfterLongPress
                        }
                        val spot = view.hit(state(), o)
                        val g = spot?.takeIf(view.to::card)?.let { state().sow(it) }
                        if (g != null) {
                            view.finger = o
                            view.pressed = null
                            onHold(Held(g, spot))
                        }
                    },
                    onDrag = { change, _ ->
                        if (view.held != null) {
                            change.consume()
                            view.finger = change.position
                        }
                    },
                    onDragEnd = onDrop,
                    onDragCancel = onCancel,
                )
            }
            .pointerInput(view) {
                detectTapGestures(
                    onPress = { o ->
                        busy = view.scroll.isScrollInProgress
                        val p: Any? = if (busy) null else view.hit(state(), o) ?: view.tile(state(), o)
                        val wait = scope.launch {
                            delay(50)
                            view.pressed = p
                        }
                        tryAwaitRelease()
                        if (wait.isActive && p != null && !view.scroll.isScrollInProgress) {
                            view.pressed = p
                            delay(60)
                        }
                        wait.cancel()
                        view.pressed = null
                    },
                    onTap = { o ->
                        if (!busy && view.spin == 0f) {
                            val spot = view.hit(state(), o)
                            if (spot != null) onTap(spot) else view.tile(state(), o)?.let(onTile)
                        }
                    },
                )
            }
    ) {
        val s = state()
        val k = view.q.value
        val d = view.dive
        if (k < 1f && d != null) {
            // each picture is drawn once, then only moved
            if (kept[0] !== d) {
                kept[0] = d
                listOf(outer to d.outer, inner to d.inner).forEach { (l, f) ->
                    l.compositingStrategy = CompositingStrategy.Offscreen
                    l.record { picture(words, s, view, f) }
                }
            }
            dive(d, k, d.inner === view.to, inner, outer)
            return@Canvas
        }
        kept[0] = null
        if (view.spin != 0f || view.to.plan.ground) drawRect(Look.floor)
        rotate(view.spin, Offset(size.width / 2, (view.top + size.height - view.to.base) / 2)) {
            board(words, s, view)
        }
        if (view.spin < 60f) signs(words, view, view.to, 1 - view.spin / 60f)
    }
}

/**
 * Opening: closer to what you tapped. Leaving is the same backwards. The old picture goes at the last moment
 * and the new one comes at once: never words over words, and empty for a frame at most.
 */
private fun DrawScope.dive(dive: Dive, k: Float, into: Boolean, inner: GraphicsLayer, outer: GraphicsLayer) {
    val open = if (into) k else 1 - k
    val old = (1 - (k / SWAP).pow(3)).coerceAtLeast(0f)
    val new = sqrt(((k - SWAP) / .2f).coerceIn(0f, 1f))
    val way = (dive.lands - dive.from) * DRIFT
    drawRect(if ((if (open > SWAP) dive.inner else dive.outer).plan.ground) Look.floor else Look.page)
    fun show(l: GraphicsLayer, alpha: Float, at: Offset, left: Float) {
        // [left] = how far this picture is from lying still: + closer, - further off
        if (alpha > 0f) {
            l.alpha = alpha
            withTransform(
                {
                    translate(way.x * left, way.y * left)
                    scale(1 + CLOSER * left, 1 + CLOSER * left, at)
                }
            ) { drawLayer(l) }
        }
    }
    show(outer, if (into) old else new, dive.from, open)
    show(inner, if (into) new else old, dive.lands, open - 1)
}

private const val SWAP = .32f
private const val CLOSER = .14f
private const val DRIFT = .25f

/** A frame standing still. */
private fun DrawScope.picture(words: Words, check: HeatCheck, view: BoardView, frame: Frame) {
    drawRect(if (frame.plan.ground) Look.floor else Look.page)
    floor(view, frame)
    signs(words, view, frame, 1f)
    frame.plan.cells.keys.forEach { spot ->
        view.rect(frame, spot)?.let { if (seen(it)) cell(words, check, frame, spot, it, Touch()) }
    }
    floorKeys(words, check, view, frame)
    if (frame.scene.from != null) pins(words, check, view, frame)
    else if (frame === view.to)
        rings(
            check,
            view,
            check.at.takeIf { !check.loose && it in frame.plan.cells }?.let { view.rect(frame, it) },
            1f,
        )
}

private fun DrawScope.seen(rect: Rect) =
    rect.bottom > 0 && rect.top < size.height && rect.right > 0 && rect.left < size.width

/** A key. While a sow is looked up, only her place and yours say anything about who is in them. */
private fun DrawScope.cell(
    words: Words,
    check: HeatCheck,
    frame: Frame,
    spot: Spot,
    rect: Rect,
    touch: Touch,
) {
    val a = check.ask
    if (frame.scene.from != null)
        drawRoundRect(Look.line, rect.topLeft, rect.size, CornerRadius(4 * words.dp))
    else if (a != null && spot != a.spot && spot != check.here)
        quietKey(words, check, spot, rect, frame.card(spot), touch)
    else key(words, check, spot, rect, frame.card(spot), touch)
}

/** On the small map: where you are, and where a looked-up sow should be. */
private fun DrawScope.pins(words: Words, check: HeatCheck, view: BoardView, frame: Frame) {
    val her = check.ask?.spot ?: return
    val h = view.rect(frame, her) ?: return
    val you = check.here?.let { view.rect(frame, it) }
    val up = you == null || h.center.y < you.center.y
    val edge = Rect(Offset.Zero, size).copy(top = view.top, bottom = size.height - frame.base)
    val sow = check.sows.getValue(check.ask.sow)
    if (you != null)
        pin(words, words.you, check.here!!.name(check), check.fill(check.sow), you, false, !up, edge)
    pin(words, sow.tag, her.name(check), check.fill(sow), h, true, up, edge)
}

/** The frame you are working in. */
private fun DrawScope.board(words: Words, check: HeatCheck, view: BoardView) {
    val to = view.to
    floor(view, to)
    val held = view.held
    val over = if (held != null) view.drop(check) else null
    // out of a stall, onto the pen's floor
    if (held?.from?.stall != null) view.inside()?.let { way ->
        val seen = way.intersect(Rect(Offset.Zero, size)).deflate(5 * view.dp)
        floorTarget(words, seen, words.looseIn, over == to.plan.loose)
    }

    // no words while the room turns
    val text = if (view.spin == 0f) 1f else maxOf((view.spin - 150) / 30, (40 - view.spin) / 40, 0f)
    fun draw(spot: Spot) {
        val r = view.rect(to, spot) ?: return
        if (view.spin == 0f && !seen(r)) return
        val free = held != null &&
            check.sow(spot) == null &&
            to.card(spot) &&
            (spot.stall != null || check.room.place(spot.place).isStall)
        if (held != null && (free || spot == held.from))
            target(
                words,
                r,
                if (spot.stall != null) "${spot.stall}" else check.room.place(spot.place).label,
                spot == over,
                spot == held.from,
            )
        else
            cell(
                words,
                check,
                to,
                spot,
                r,
                Touch(
                    if (view.pressed == spot) 1f else 0f,
                    if (view.landed.isNotEmpty() && check.at(spot).any { it.id in view.landed })
                        view.land.value
                    else 1f,
                    view.spin,
                    if (held != null) .35f else 1f,
                    text,
                ),
            )
    }
    to.plan.cells.keys.forEach(::draw)
    floorKeys(words, check, view, to)
    if (to.scene.from != null) pins(words, check, view, to)
    else if (held == null) rings(check, view, view.ringRect(), view.work.value)
}

/** Where you are, and where a scanned sow is listed. */
private fun DrawScope.rings(check: HeatCheck, view: BoardView, at: Rect?, alpha: Float) {
    val f = view.to
    at?.let { ring(it, view.dp, false, alpha) }
    check.ask?.spot?.let { l ->
        if (l in f.plan.cells) view.rect(f, l)?.let { ring(it, view.dp, true, 1f) }
    }
}

/** A pen's loose sows, each with her own key. */
private fun DrawScope.floorKeys(words: Words, check: HeatCheck, view: BoardView, frame: Frame) = view.tiles(
    check,
    frame,
)
    .forEach { (t, r) ->
        if (r.bottom < 0 || r.top > size.height) return@forEach
        val press = if (view.pressed == t) 1f else 0f
        when (t) {
            is Tile.One -> sowKey(
                words,
                check,
                t.sow,
                null,
                t.sow.id in check.picked && view.held == null,
                r,
                Touch(
                    press,
                    if (t.sow.id in view.landed) view.land.value else 1f,
                    alpha = if (view.held != null) .35f else 1f,
                ),
            )
            is Tile.Group -> groupKey(
                words,
                t.pigs,
                t.pigs.toCheck && frame.plan.loose !in check.counted,
                r,
                Touch(press, alpha = if (view.held != null) .35f else 1f),
            )
            Tile.Add -> addKey(r, view.dp, press, check.fill != null)
        }
    }

/** Door names, written on the floor in the middle of the screen. */
private fun DrawScope.signs(words: Words, view: BoardView, frame: Frame, alpha: Float) = frame.plan.signs
    .groupBy { it.y }
    .forEach { (y0, l) ->
        val k = view.dp
        val y = y0 + size.height - frame.base - frame.plan.h + frame.up
        val arrow = 20 * k
        val gap = 22 * k
        val t = l.map { words.of(it.text, 14.0, 500) to it.side }
        var x = (
            size.width -
                t.sumOf { (w, side) -> w.size.width + (if (side) arrow else 0f).toDouble() }.toFloat() -
                gap * (t.size - 1)
        ) / 2
        t.forEach { (w, side) ->
            val left = side && frame.scene.turned
            val c = Look.quietInk.copy(alpha = alpha)
            fun arrow(x: Float, deg: Float) =
                rotate(deg, Offset(x + 7.5f * k, y)) { icon(Ico.Ahead, 15 * k, c, 2.2f, x, y - 7.5f * k) }
            if (left) arrow(x - 2 * k, -90f)
            words.draw(this, w, Look.quietInk, x + if (left) arrow else 0f, y - w.size.height / 2, alpha)
            if (side && !left) arrow(x + w.size.width + 5 * k, 90f)
            x += w.size.width + gap + if (side) arrow else 0f
        }
    }

/** The floor you walk on, and the walls of pens with their gates. */
private fun DrawScope.floor(view: BoardView, frame: Frame) {
    val dy = size.height - frame.base - frame.plan.h + frame.up
    val k = view.dp
    val ground = frame.plan.ground
    frame.plan.walls.forEach { w ->
        val r = w.rect.translate(-frame.x, dy)
        val c = CornerRadius((if (ground) 18f else 12 * frame.plan.scale) * k)
        val t = (if (ground) 3 else 2) * k
        drawRoundRect(Look.page, r.topLeft, r.size, c)
        drawRoundRect(
            Look.wall,
            r.topLeft + Offset(t / 2, t / 2),
            Size(r.width - t, r.height - t),
            c,
            Stroke(t),
        )
        // a pen you are in has its alley for a gate
        if (!ground) {
            val x = if (w.gateRight) r.right else r.left
            val gate = 48 * k * frame.plan.scale
            drawRect(Look.page, Offset(x - 3 * k, r.center.y - gate / 2), Size(6 * k, gate))
        }
    }
    frame.plan.floors.forEach {
        drawRoundRect(
            Look.floor,
            Offset(it.left - frame.x, it.top + dy),
            it.size,
            CornerRadius(if (frame.plan.cards) 0f else 8 * k),
        )
    }
}
