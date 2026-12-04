package com.sentri.nativeapp.offline.cache

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

@Composable
fun OfflinePreparationScreen(progress: OfflinePreparationProgress) {
    Column(Modifier.fillMaxSize().background(SentriTheme.colors.background)
        .pointerInput(Unit) { awaitPointerEventScope {
            while (true) awaitPointerEvent().changes.forEach { it.consume() }
        } }.safeDrawingPadding().padding(28.dp),
        verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        CircularProgressIndicator(color = SentriTheme.colors.ink, modifier = Modifier.size(28.dp), strokeWidth = 2.dp)
        Spacer(Modifier.height(24.dp))
        Text(stringResource(R.string.offline_prepare_title), fontFamily = SentriType.sans,
            fontSize = 20.sp, color = SentriTheme.colors.ink)
        Spacer(Modifier.height(12.dp))
        Text(stringResource(R.string.offline_prepare_detail), fontFamily = SentriType.sans,
            fontSize = 14.sp, color = SentriTheme.colors.muted)
        Spacer(Modifier.height(24.dp))
        if (progress.total > 0) {
            LinearProgressIndicator(progress = { progress.completed.toFloat() / progress.total },
                modifier = Modifier.fillMaxWidth(), color = SentriTheme.colors.ink,
                trackColor = SentriTheme.colors.well)
            Spacer(Modifier.height(8.dp))
            Text(stringResource(R.string.offline_prepare_progress, progress.completed, progress.total),
                color = SentriTheme.colors.muted, fontFamily = SentriType.sans, fontSize = 12.sp)
        }

    }
}
