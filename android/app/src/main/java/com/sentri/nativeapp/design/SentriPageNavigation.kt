package com.sentri.nativeapp.design

import androidx.activity.compose.BackHandler
import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import kotlinx.coroutines.flow.first

/** Lets a page defer its heavy body until the parent slide has finished. */
internal val LocalSentriPageSettled = compositionLocalOf { true }

/** Full pages move; Sheets own their separate motion and window. No blur or animated layout. */
internal fun sentriPageEnter(): EnterTransition = slideInHorizontally(
    tween(240, easing = CubicBezierEasing(.22f, 1f, .36f, 1f))) { it }
internal fun sentriPageExit(): ExitTransition = slideOutHorizontally(
    tween(200, easing = CubicBezierEasing(.42f, 0f, 1f, 1f))) { it }

/** The outgoing snapshot stays alive until exit. Saveable list/form state survives back navigation. */
@Composable internal fun <T> SentriPageNavigation(target: T, key: (T) -> String,
    level: (T) -> Int, modifier: Modifier = Modifier, content: @Composable (T) -> Unit) {
    val states = rememberSaveableStateHolder()
    val targetKey = key(target)
    // Data refreshes are not navigation. Keep only the current/root/outgoing snapshots.
    val snapshots = remember { mutableMapOf<String, T>() }
    snapshots[targetKey] = target
    var rootKey by remember { mutableStateOf<String?>(null) }
    if (level(target) == 0) rootKey = targetKey
    val transition = updateTransition(targetKey, label = "Page navigation")
    Box(modifier.fillMaxSize()) {
        rootKey?.let { root ->
            val destination = snapshots.getValue(root)
            states.SaveableStateProvider(root) {
                Box(Modifier.fillMaxSize().then(if (targetKey != root) Modifier.clearAndSetSemantics {} else Modifier)
                    .sentriPageSurface()) { content(destination) }
            }
        }
        transition.AnimatedContent(contentKey = { it }, transitionSpec = {
            (if (level(snapshots.getValue(targetState)) < level(snapshots.getValue(initialState))) {
                (EnterTransition.None togetherWith sentriPageExit()).apply { targetContentZIndex = -1f }
            } else sentriPageEnter() togetherWith ExitTransition.None).using(SizeTransform(clip = false))
        }) { route ->
            if (route != rootKey) states.SaveableStateProvider(route) {
                Box(Modifier.fillMaxSize().sentriPageSurface()) { content(snapshots.getValue(route)) }
            }
        }
        if (transition.isRunning) PageTouchShield()
    }
    LaunchedEffect(targetKey, transition.isRunning) {
        if (!transition.isRunning && transition.currentState == transition.targetState) snapshots.keys.retainAll(setOfNotNull(rootKey, targetKey))
    }
    BackHandler(enabled = transition.isRunning) { /* Ignore repeated Back during a page transition. */ }
}

/** Keep the parent mounted under a full-page overlay, including its scroll and selected scope. */
@Composable internal fun SentriPageRoute(visible: Boolean, onBack: () -> Unit,
    modifier: Modifier = Modifier, retainContent: Boolean = false, contentKey: Any? = null,
    onExited: () -> Unit = {}, windowed: Boolean = false, content: @Composable () -> Unit) {
    val latestOnExited by rememberUpdatedState(onExited)
    val motion = remember(contentKey) { MutableTransitionState(false) }
    var created by remember(contentKey) { mutableStateOf(false) }
    LaunchedEffect(visible, contentKey) {
        if (visible) created = true
        motion.targetState = visible
    }
    BackHandler(enabled = visible || motion.currentState) { if (motion.isIdle) onBack() }
    LaunchedEffect(visible) {
        if (!visible && motion.currentState) {
            snapshotFlow { motion.isIdle && !motion.currentState }.first { it }
            latestOnExited()
        }
    }
    val layer: @Composable () -> Unit = {
    if (retainContent) {
        Box(modifier.fillMaxSize()) {
            if (created) key(contentKey) { SentriRetainedPageLayer(motion) {
                Box(Modifier.fillMaxSize().sentriPageSurface()) { content() }
            } }
            if (!motion.isIdle) PageTouchShield()
        }
    } else SentriPageLayer(motion, modifier, content = content)
    }
    if (windowed) SentriPageWindow(motion, onBack = onBack, layer = layer) else layer()
}

/** Child pages can cover a retained Sheet without dismissing or rebuilding their parent. */
@Composable internal fun SentriPageWindow(motion: MutableTransitionState<Boolean>, onBack: (() -> Unit)? = null,
    layer: @Composable () -> Unit) {
    if (motion.currentState || motion.targetState || !motion.isIdle) {
        androidx.compose.ui.window.Dialog(onDismissRequest = { if (motion.isIdle) onBack?.invoke() }, properties = androidx.compose.ui.window.DialogProperties(
            usePlatformDefaultWidth = false, decorFitsSystemWindows = false, dismissOnBackPress = onBack != null,
            dismissOnClickOutside = false)) {
            val view = androidx.compose.ui.platform.LocalView.current
            DisposableEffect(view) {
                val window = (view.parent as? androidx.compose.ui.window.DialogWindowProvider)?.window
                window?.setWindowAnimations(0)
                window?.clearFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND)
                onDispose { }
            }
            Box(Modifier.fillMaxSize().background(SentriTheme.colors.background).safeDrawingPadding()) {
                layer()
            }
        }
    }
}

/** Existing pages can keep their close/save lifecycle and share this transition layer. */
@Composable internal fun SentriPageLayer(motion: MutableTransitionState<Boolean>, modifier: Modifier = Modifier,
    reducedMotion: Boolean = false, content: @Composable () -> Unit) {
    val parentSettled = LocalSentriPageSettled.current
    Box(modifier.fillMaxSize()) {
        AnimatedVisibility(motion, Modifier.fillMaxSize(),
            enter = EnterTransition.None, exit = ExitTransition.None) {
            // Only the render layer moves; no per-frame placement of every eager row.
            val fraction by transition.animateFloat(transitionSpec = {
                if (targetState == EnterExitState.Visible) tween(if (reducedMotion) 0 else 240,
                    easing = CubicBezierEasing(.22f, 1f, .36f, 1f))
                else tween(if (reducedMotion) 0 else 200, easing = CubicBezierEasing(.42f, 0f, 1f, 1f))
            }, label = "Page translation") { if (it == EnterExitState.Visible) 0f else 1f }
            Box(Modifier.fillMaxSize().graphicsLayer { translationX = fraction * size.width }
                .sentriPageSurface()) {
                CompositionLocalProvider(LocalSentriPageSettled provides
                    (parentSettled && motion.isIdle && motion.currentState)) { content() }
            }
        }
        if (!motion.isIdle) PageTouchShield()
    }
    BackHandler(enabled = !motion.isIdle) {}
}

// A page's blank areas must hit this page, rather than a button on the page underneath.
@Composable private fun Modifier.sentriPageSurface(): Modifier =
    background(SentriTheme.colors.background).pointerInput(Unit) {
        awaitPointerEventScope { while (true) awaitPointerEvent() }
    }

@Composable private fun BoxScope.PageTouchShield() {
    Box(Modifier.matchParentSize().pointerInput(Unit) {
        awaitEachGesture {
            awaitFirstDown(requireUnconsumed = false).consume()
            do {
                val event = awaitPointerEvent()
                event.changes.forEach { it.consume() }
            } while (event.changes.any { it.pressed })
        }
    })
}

/** Standard shell for details previously presented as a full-screen business destination. */
@Composable internal fun SentriDetailPage(title: String, backLabel: String, onBack: () -> Unit,
    content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().background(SentriTheme.colors.background).safeDrawingPadding()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 12.dp),
            verticalAlignment = androidx.compose.ui.Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriIconButton("back", backLabel, onBack)
            androidx.compose.material3.Text(title, fontFamily = SentriType.sans,
                fontSize = 20.sp,
                color = SentriTheme.colors.ink)
        }
        Column(Modifier.weight(1f).fillMaxWidth()
            .verticalScroll(rememberScrollState()).padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp), content = content)
    }
}
