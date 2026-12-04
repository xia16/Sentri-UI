package com.sentri.nativeapp.design

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Shared dark feedback surface. Dismissible notices stay until the host clears them. */
@Composable fun SentriToast(title: String, detail: String? = null, modifier: Modifier = Modifier,
    icon: String? = null, onClick: (() -> Unit)? = null, onDismiss: (() -> Unit)? = null,
    dismissLabel: String? = null) {
    val c = SentriTheme.colors
    val shape = RoundedCornerShape(14.dp)
    Row(modifier.fillMaxWidth().shadow(6.dp, shape).background(c.ink, shape)
        .semantics { liveRegion = LiveRegionMode.Polite }
        .padding(start = if (onDismiss != null) 4.dp else 16.dp, end = 12.dp, top = 8.dp, bottom = 8.dp)
        .heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(if (onDismiss != null) 4.dp else 12.dp)) {
        if (onDismiss != null) {
            require(!dismissLabel.isNullOrBlank())
            Box(Modifier.size(SentriDimens.tapMin).clickable(onClick = onDismiss), contentAlignment = Alignment.Center) {
                SentriIcon("close", dismissLabel, Modifier.size(18.dp), c.paper.copy(alpha = .8f))
            }
        } else if (icon != null) Box(Modifier.size(28.dp).background(c.paper.copy(alpha = .14f), CircleShape),
            contentAlignment = Alignment.Center) { SentriIcon(icon, null, Modifier.size(16.dp), c.paper) }
        Row(Modifier.weight(1f).then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .heightIn(min = 44.dp), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(title, fontFamily = SentriType.sans, fontWeight = FontWeight.SemiBold,
                    fontSize = 15.sp, lineHeight = 19.sp, color = c.paper,
                    maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (!detail.isNullOrBlank()) Text(detail, fontFamily = SentriType.sans, fontSize = 13.sp,
                    lineHeight = 17.sp, color = c.paper.copy(alpha = .78f), maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
            if (onClick != null) SentriIcon("chevron", null, Modifier.size(18.dp), c.paper.copy(alpha = .78f))
        }
    }
}
