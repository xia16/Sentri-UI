package com.sentri.nativeapp.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Labelled single-value picker trigger. The caller owns the options and picker navigation. */
@Composable
fun SentriPickerField(label: String, value: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val c = SentriTheme.colors
    Column(modifier, verticalArrangement = Arrangement.spacedBy(7.dp)) {
        Text(label, fontFamily = SentriType.sans, fontSize = 12.sp, color = c.muted)
        Surface(onClick = onClick, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
            .semantics { contentDescription = "$label: $value" }, color = c.paper,
            border = BorderStroke(1.dp, c.controlBorder), shape = RoundedCornerShape(12.dp)) {
            Row(Modifier.padding(horizontal = 12.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(value, Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 14.sp, color = c.ink)
                SentriIcon("chevron", null, Modifier.size(16.dp), c.muted)
            }
        }
    }
}
