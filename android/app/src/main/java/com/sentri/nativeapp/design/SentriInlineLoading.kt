package com.sentri.nativeapp.design

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Local, static waiting status: no animation competing with eager list composition. */
@Composable internal fun SentriInlineLoading(label: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 22.dp).semantics { liveRegion = LiveRegionMode.Polite },
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        SentriIcon("clock", null, Modifier.size(16.dp), SentriTheme.colors.muted)
        Text(label, fontFamily = SentriType.sans, fontSize = 12.sp, color = SentriTheme.colors.muted)
    }
}
