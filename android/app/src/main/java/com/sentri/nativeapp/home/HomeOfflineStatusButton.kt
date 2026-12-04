package com.sentri.nativeapp.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

/** Home carries the status icon alone; task-level counts belong on their own cards. */
@Composable internal fun HomeOfflineStatusButton(saved: HomeSavedWork?, onOpen: () -> Unit) {
    val c = SentriTheme.colors
    val label = stringResource(R.string.home_saved_work)
    val attention = (saved?.attention ?: 0) > 0
    Surface(onClick = onOpen, modifier = Modifier.size(44.dp).semantics { contentDescription = label },
        shape = RoundedCornerShape(12.dp), color = c.paper, border = BorderStroke(1.dp, if (attention) c.red else c.line)) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            when {
                attention -> Text("!", fontFamily = SentriType.sans, fontSize = 22.sp, color = c.red)
                (saved?.uploading ?: 0) > 0 -> CircularProgressIndicator(Modifier.size(19.dp), color = c.ink, strokeWidth = 1.7.dp)
                else -> SentriIcon("upload", null, Modifier.size(20.dp), c.ink)
            }
        }
    }
}
