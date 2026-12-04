package com.sentri.nativeapp.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.background
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R

enum class SentriOptionalActionStyle { Compact, Row }

/** Optional input reveal, matching SentriUI.optionalRow. Host owns editing, clearing and state. */
@Composable
fun SentriOptionalAction(label: String, onClick: () -> Unit, modifier: Modifier = Modifier,
    value: String? = null, onClear: (() -> Unit)? = null, enabled: Boolean = true, icon: String = "plus",
    style: SentriOptionalActionStyle = SentriOptionalActionStyle.Compact, optionalLabel: String? = null,
    showValue: Boolean = true) {
    val colors = SentriTheme.colors
    val filled = !value.isNullOrBlank()
    val description = if (filled) "$label: $value" else label
    if (style == SentriOptionalActionStyle.Row) {
        Surface(modifier.fillMaxWidth(), color = if (filled) colors.paper else colors.well,
            shape = RoundedCornerShape(12.dp)) {
        Row(Modifier.fillMaxWidth().heightIn(min = 56.dp)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = description; role = Role.Button }
            .padding(start = 14.dp, end = 4.dp, top = 4.dp, bottom = 4.dp), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(7.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(label, fontFamily = SentriType.sans, fontSize = 14.sp, color = colors.ink)
                    Text(optionalLabel ?: stringResource(R.string.sentri_field_optional), fontSize = 13.sp, color = colors.muted)
                }
                if (filled && showValue) Text(value!!, fontSize = 12.sp, color = colors.ink)
            }
            Box(Modifier.size(48.dp), contentAlignment = Alignment.Center) {
                Box(Modifier.size(30.dp).background(colors.paper, CircleShape).drawBehind {
                    drawCircle(if (enabled) colors.muted else colors.disabledInk, radius = size.minDimension / 2 - .5.dp.toPx(),
                        style = Stroke(1.dp.toPx(), pathEffect = if (enabled) null else PathEffect.dashPathEffect(floatArrayOf(3.dp.toPx(), 2.dp.toPx()))))
                }, contentAlignment = Alignment.Center) {
                    SentriIcon(icon, null, Modifier.size(16.dp), if (enabled) colors.ink else colors.disabledInk)
                }
            }
        }
        }
        return
    }
    Surface(modifier.fillMaxWidth().heightIn(min = 48.dp),
        color = if (enabled) colors.paper else colors.disabledSurface,
        shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, if (enabled) colors.line else colors.disabledBorder)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Row(Modifier.weight(1f).heightIn(min = 48.dp)
                .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
                .semantics { contentDescription = description; role = Role.Button }
                .padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically) {
                if (!filled) SentriIcon(icon, null, Modifier.size(16.dp), if (enabled) colors.muted else colors.disabledInk)
                Text(if (filled) value!! else label, fontFamily = SentriType.sans, fontSize = 13.sp,
                    color = if (enabled) colors.ink else colors.disabledInk, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            if (filled && onClear != null) SentriIconButton("close", stringResource(R.string.sentri_optional_clear, label),
                onClear, bordered = false, enabled = enabled)
        }
    }
}
