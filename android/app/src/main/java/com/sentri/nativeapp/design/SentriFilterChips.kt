package com.sentri.nativeapp.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

data class SentriFilterChip(val id: String, val label: String, val count: Int? = null)

/** Single-choice tags in a horizontally scrolling white well (SentriUI.filterChips). */
@Composable fun SentriFilterChips(options: List<SentriFilterChip>, selectedId: String,
    onSelect: (String) -> Unit, modifier: Modifier = Modifier) {
    val c = SentriTheme.colors
    SentriPanel(modifier.fillMaxWidth()) {
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            options.forEach { option ->
                val chosen = selectedId == option.id
                Surface(onClick = { onSelect(option.id) }, modifier = Modifier.heightIn(min = 48.dp)
                    .semantics { selected = chosen; role = Role.RadioButton },
                    color = if (chosen) c.paper else c.well, shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, c.line)) {
                    Row(Modifier.padding(horizontal = if (chosen) 14.dp else 22.dp),
                        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        if (chosen) SentriIcon("check", null, Modifier.size(16.dp))
                        Text(option.label, fontFamily = SentriType.sans, fontSize = 14.sp, color = c.ink, maxLines = 1)
                        option.count?.let { Text(it.toString(), fontFamily = SentriType.mono, fontSize = 10.sp, color = c.muted) }
                    }
                }
            }
        }
    }
}
