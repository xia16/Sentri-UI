package com.sentri.nativeapp.design

import androidx.compose.animation.core.*
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.lifecycle.*
import androidx.lifecycle.compose.LocalLifecycleOwner

/** Only the current unit's expensive page is retained. Hidden pages stop lifecycle observers
 * (including BackHandler and collectAsStateWithLifecycle), and have no visible semantics. */
@Composable internal fun SentriRetainedPageLayer(motion: MutableTransitionState<Boolean>,
    content: @Composable () -> Unit) {
    val transition = updateTransition(motion, label = "Retained page")
    val position by transition.animateFloat(transitionSpec = {
        if (targetState) tween(240, easing = CubicBezierEasing(.22f, 1f, .36f, 1f))
        else tween(200, easing = CubicBezierEasing(.42f, 0f, 1f, 1f))
    }, label = "Page translation") { if (it) 0f else 1f }
    val active = motion.currentState || motion.targetState || !motion.isIdle
    var entered by remember { mutableStateOf(false) }
    if (motion.isIdle && motion.currentState) SideEffect { entered = true }
    val parentSettled = LocalSentriPageSettled.current
    Box(Modifier.fillMaxSize().graphicsLayer {
        translationX = position * size.width
        alpha = if (active) 1f else 0f
    }.then(if (!active) Modifier.clearAndSetSemantics {} else Modifier)) {
        RetainedPageLifecycle(active) {
            CompositionLocalProvider(LocalSentriPageSettled provides
                (parentSettled && (entered || motion.isIdle && motion.currentState))) { content() }
        }
    }
}

private class PageLifecycleOwner : LifecycleOwner {
    val registry = LifecycleRegistry(this)
    override val lifecycle: Lifecycle get() = registry
}

@Composable private fun RetainedPageLifecycle(active: Boolean, content: @Composable () -> Unit) {
    val parent = LocalLifecycleOwner.current
    val child = remember(parent) { PageLifecycleOwner() }
    val latestActive by rememberUpdatedState(active)
    fun update() {
        val state = parent.lifecycle.currentState
        child.registry.currentState = if (latestActive) state else minOf(state, Lifecycle.State.CREATED)
    }
    DisposableEffect(parent, child) {
        val observer = LifecycleEventObserver { _, _ -> update() }
        parent.lifecycle.addObserver(observer)
        onDispose { parent.lifecycle.removeObserver(observer); child.registry.currentState = Lifecycle.State.DESTROYED }
    }
    SideEffect { update() }
    CompositionLocalProvider(LocalLifecycleOwner provides child, content = content)
}
