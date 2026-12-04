package com.sentri.nativeapp.design

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.layout.positionInRoot
import kotlin.math.roundToInt

/** Ordinary scrolling column: every declared item is composed and measured immediately. */
@Stable internal class SentriScrollState(val scroll: ScrollState) {
    private val positions = mutableMapOf<Any, Int>()
    internal var viewportTop = 0f
    internal fun placed(key: Any, y: Float) { positions[key] = (y - viewportTop + scroll.value).roundToInt() }
    fun currentKey(prefix: String, leadingInset: Int = 0): String? = positions.entries.filter { it.key.toString().startsWith(prefix) }
        .sortedBy { it.value }.let { rows -> (rows.lastOrNull { it.value <= scroll.value + leadingInset } ?: rows.firstOrNull())?.key?.toString() }
    suspend fun animateScrollToKey(key: Any) {
        repeat(3) {
            positions[key]?.let { scroll.animateScrollTo(it.coerceAtLeast(0)); return }
            withFrameNanos { }
        }
    }
    suspend fun jumpToKey(key: Any, leadingInset: Int = 0) {
        positions[key]?.let { scroll.scrollTo((it - leadingInset).coerceAtLeast(0)) }
    }
}

@Composable internal fun rememberSentriScrollState(vararg scope: Any?): SentriScrollState {
    val scroll = rememberSaveable(*scope, saver = ScrollState.Saver) { ScrollState(0) }
    return remember(scroll) { SentriScrollState(scroll) }
}

internal class SentriScrollScope(private val state: SentriScrollState) {
    @Composable fun item(key: Any? = null, contentType: Any? = null, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
        val body: @Composable () -> Unit = {
            Column(modifier.fillMaxWidth().then(if (key != null) Modifier.onPlaced {
                state.placed(key, it.positionInRoot().y)
            } else Modifier)) { content() }
        }
        if (key == null) body() else androidx.compose.runtime.key(key) { body() }
    }
    @Composable fun <T> items(items: List<T>, key: ((T) -> Any)? = null,
        contentType: ((T) -> Any?)? = null, itemContent: @Composable (T) -> Unit) {
        items.forEach { entry -> item(key?.invoke(entry)) { itemContent(entry) } }
    }
    @Composable fun items(count: Int, key: ((Int) -> Any)? = null,
        contentType: ((Int) -> Any?)? = null, itemContent: @Composable (Int) -> Unit) {
        repeat(count) { index -> item(key?.invoke(index)) { itemContent(index) } }
    }
}

@Composable internal fun SentriScrollColumn(modifier: Modifier = Modifier,
    state: SentriScrollState = rememberSentriScrollState(), contentPadding: PaddingValues = PaddingValues(),
    verticalArrangement: Arrangement.Vertical = Arrangement.Top, content: @Composable SentriScrollScope.() -> Unit) {
    val scope = remember(state) { SentriScrollScope(state) }
    Column(modifier.onPlaced { state.viewportTop = it.positionInRoot().y }.verticalScroll(state.scroll).padding(contentPadding), verticalArrangement = verticalArrangement) {
        scope.content()
    }
}
