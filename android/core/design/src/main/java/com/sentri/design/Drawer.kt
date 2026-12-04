package com.sentri.design

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

/** The room to keep free at the bottom of the screen. */
@Composable
fun footer(): Dp = maxOf(20.dp, WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding())

/** A sheet from the bottom. [content] gets a way to close it first. */
@Composable
fun Drawer(
    title: String,
    onClose: () -> Unit,
    content: @Composable ColumnScope.(close: (() -> Unit) -> Unit) -> Unit,
) {
    val foot = footer()
    val up = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val close: (() -> Unit) -> Unit = { then ->
        scope.launch {
            up.animateTo(0f, spring(stiffness = 700f, visibilityThreshold = .01f))
            onClose()
            then()
        }
    }
    LaunchedEffect(Unit) { up.animateTo(1f, spring(stiffness = 380f)) }
    BackHandler { close {} }
    Box(Modifier.fillMaxSize()) {
        Box(
            Modifier.fillMaxSize().graphicsLayer { alpha = up.value }.background(Color(0x6620291F)).plainTap {
                close {}
            }
        )
        Column(
            Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .graphicsLayer { translationY = (1 - up.value) * size.height }
                .background(Color.White, RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp))
                .solid()
                .padding(start = 12.dp, end = 12.dp, top = 12.dp, bottom = foot + 10.dp),
            Arrangement.spacedBy(8.dp),
        ) {
            Row(
                Modifier.height(48.dp).padding(start = 6.dp, bottom = 2.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(title, Modifier.weight(1f), style = text(20.0, 700))
                SquareButton(Ico.Close, stringResource(R.string.close), { close {} }, 48.dp)
            }
            content(close)
        }
    }
}
