package com.sentri.nativeapp.design

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** A fact in a sheet header, or a tag chip when the animal's record is reachable. */
@Composable internal fun SentriSheetSubject(tag: String, place: String? = null, openRecord: (() -> Unit)? = null) {
    val colors = SentriTheme.colors
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically) {
        if (openRecord == null) {
            Text(tag, fontFamily = SentriType.mono, fontSize = 13.sp, color = colors.ink, maxLines = 1)
        } else {
            Box(Modifier.heightIn(min = 48.dp).clickable(role = Role.Button, onClick = openRecord),
                contentAlignment = Alignment.Center) {
                Row(Modifier.background(colors.well, CircleShape).heightIn(min = 30.dp).padding(horizontal = 10.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                    SentriIcon("tag", null, Modifier.size(15.dp), colors.ink)
                    Text("#${tag.removePrefix("#")}", fontFamily = SentriType.mono, fontSize = 14.sp,
                        fontWeight = FontWeight.Medium, color = colors.ink, maxLines = 1)
                    SentriIcon("chevron", null, Modifier.size(13.dp), colors.muted)
                }
            }
        }
        if (!place.isNullOrBlank()) Text(if (openRecord == null) "· $place" else place,
            fontFamily = SentriType.sans, fontSize = 13.sp, color = colors.muted,
            maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}
