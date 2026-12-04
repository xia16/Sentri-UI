package com.sentri.nativeapp.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Sentri-UI Row tile grid: 1–5 in one row, 6–10 in two balanced rows. */
data class SentriActionTile(val id: String, val label: String, val icon: String,
    val description: String = label, val onClick: () -> Unit, val enabled: Boolean = true)

@Composable
fun SentriActionGrid(items: List<SentriActionTile>, modifier: Modifier = Modifier) {
    if (items.isEmpty()) return
    val c = SentriTheme.colors
    val rows = (items.size + 4) / 5
    val columns = (items.size + rows - 1) / rows
    Surface(modifier.fillMaxWidth(), color = c.paper, shape = RoundedCornerShape(16.dp), border = BorderStroke(1.dp, c.line)) {
        Column(Modifier.padding(horizontal = 8.dp, vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            items.chunked(columns).forEach { row ->
                Row(Modifier.fillMaxWidth()) {
                    row.forEach { item ->
                        Surface(onClick = item.onClick, enabled = item.enabled, modifier = Modifier.weight(1f).heightIn(min = 72.dp)
                            .testTag(item.id).semantics { contentDescription = item.description },
                            color = c.paper, shape = RoundedCornerShape(10.dp)) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Surface(Modifier.size(48.dp), color = c.rowIconBackground, shape = RoundedCornerShape(14.dp)) {
                                    Box(contentAlignment = Alignment.Center) { SentriIcon(item.icon, null, Modifier.size(22.dp), if (item.enabled) c.rowIconInk else c.muted.copy(alpha = .45f)) }
                                }
                                Text(item.label, Modifier.padding(horizontal = 2.dp), fontFamily = SentriType.sans,
                                    fontSize = 11.sp, lineHeight = 15.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                                    color = if (item.enabled) c.ink else c.muted.copy(alpha = .6f))
                            }
                        }
                    }
                    repeat(columns - row.size) { Spacer(Modifier.weight(1f)) }
                }
            }
        }
    }
}
