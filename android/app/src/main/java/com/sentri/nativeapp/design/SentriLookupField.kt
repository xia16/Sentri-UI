package com.sentri.nativeapp.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Lookup search and its scanning face share one fixed-height silhouette. Hosts own devices and results. */
@Composable fun SentriLookupField(value: String, onValueChange: (String) -> Unit, placeholder: String,
    clearLabel: String, scanLabel: String, onScan: () -> Unit, modifier: Modifier = Modifier,
    scanEnabled: Boolean = true, keyboardOptions: KeyboardOptions = KeyboardOptions(imeAction = ImeAction.Search)) {
    val c = SentriTheme.colors
    BasicTextField(value, onValueChange, modifier.fillMaxWidth().height(56.dp), singleLine = true,
        textStyle = TextStyle(fontFamily = SentriType.sans, fontSize = 15.sp, color = c.ink),
        cursorBrush = SolidColor(c.ink), keyboardOptions = keyboardOptions,
        decorationBox = { input ->
            Row(Modifier.fillMaxSize().background(c.paper, RoundedCornerShape(SentriDimens.controlRadius))
                .border(1.dp, c.controlBorder, RoundedCornerShape(SentriDimens.controlRadius))
                .padding(start = 14.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SentriIcon("search", null, Modifier.size(18.dp), c.muted)
                Box(Modifier.weight(1f)) {
                    if (value.isEmpty()) Text(placeholder, fontFamily = SentriType.sans, fontSize = 14.sp,
                        color = c.muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    input()
                }
                Row {
                    if (value.isNotEmpty()) SentriIconButton("close", clearLabel, { onValueChange("") }, bordered = false)
                    SentriIconButton("scan", scanLabel, onScan, bordered = false, enabled = scanEnabled)
                }
            }
        })
}

@Composable fun SentriLookupScanBar(ready: Boolean, title: String, hint: String, stopLabel: String,
    onStop: () -> Unit, modifier: Modifier = Modifier) {
    val c = SentriTheme.colors
    val ink = if (ready) c.progressFillInk else c.amberFillInk
    Row(modifier.fillMaxWidth().height(56.dp)
        .background(if (ready) c.progressWash else c.pendingSurface, RoundedCornerShape(SentriDimens.controlRadius))
        .border(1.dp, if (ready) c.progressBorder else c.pendingBorder, RoundedCornerShape(SentriDimens.controlRadius))
        .semantics { liveRegion = LiveRegionMode.Polite }
        .padding(start = 14.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        SentriIcon("scan", null, Modifier.size(20.dp), ink)
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(0.dp)) {
            Text(title, fontFamily = SentriType.sans, fontSize = 15.sp, lineHeight = 18.sp,
                fontWeight = FontWeight.SemiBold, color = ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(hint, fontFamily = SentriType.sans, fontSize = 13.sp, lineHeight = 16.sp,
                color = if (ready) c.progress else c.amber, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        TextButton(onStop, Modifier.height(48.dp), contentPadding = PaddingValues(horizontal = 8.dp)) {
            Text(stopLabel, color = ink, fontSize = 13.sp, maxLines = 1)
        }
    }
}

/** Search and scan share one field. Its optional filter stays in place while listening. */
@Composable internal fun SentriLookupToolbar(modifier: Modifier = Modifier, filterCount: Int = 0,
    filterLabel: String = "", onFilter: (() -> Unit)? = null, badgeModifier: Modifier = Modifier,
    field: @Composable (Modifier) -> Unit) {
    val colors = SentriTheme.colors
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically) {
        field(Modifier.weight(1f))
        if (onFilter != null) Box {
            SentriIconButton("filter", filterLabel, onFilter, Modifier.size(56.dp))
            if (filterCount > 0) {
                val description = androidx.compose.ui.res.stringResource(com.sentri.nativeapp.R.string.inspection_filter_applied, filterCount)
                Box(badgeModifier.align(Alignment.TopEnd).offset(x = 2.dp, y = (-2).dp).size(18.dp)
                    .background(colors.ink, androidx.compose.foundation.shape.CircleShape)
                    .semantics { contentDescription = description }, contentAlignment = Alignment.Center) {
                    Text(filterCount.toString(), fontFamily = SentriType.mono, color = colors.paper, fontSize = 10.sp)
                }
            }
        }
    }
}
