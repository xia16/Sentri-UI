package com.sentri.nativeapp.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

internal const val HOME_TASK_PREVIEW_LIMIT = 4
internal val HOME_TASK_SECTIONS = listOf("production", "vaccination", "health", "other")

/** Count is task instances in the selected scope, never animal count or the visible slice. */
@Composable internal fun HomeTaskSectionHeading(category: String, count: Int?, onSchedule: (String) -> Unit) {
    val c = SentriTheme.colors
    Row(Modifier.fillMaxWidth().testTag("home-heading-$category").padding(top = 8.dp, bottom = 2.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        SentriIcon(when (category) { "production" -> "production"; "vaccination" -> "health"; "health" -> "health"; else -> "transfer" },
            null, Modifier.size(17.dp), c.muted)
        Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
            Text(homeCategoryName(category), Modifier.weight(1f, fill = false), fontFamily = SentriType.sans,
                fontSize = 16.sp, fontWeight = FontWeight.SemiBold, color = c.ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (category in listOf("production", "vaccination") && count != null) {
                val label = stringResource(R.string.home_revision_task_count, count)
                Surface(shape = RoundedCornerShape(7.dp), color = c.well) {
                    Text(count.toString(), Modifier.semantics { contentDescription = label }.padding(horizontal = 7.dp, vertical = 4.dp),
                        fontFamily = SentriType.mono, fontSize = 12.sp, color = c.muted)
                }
            }
        }
        if (category != "other") Text(stringResource(R.string.wb_schedule_link),
            Modifier.clickable { onSchedule(category) }.padding(vertical = 14.dp),
            fontFamily = SentriType.sans, fontSize = 12.sp, color = c.ink)
    }
}

/** A full-width quiet control keeps hidden tasks explicit; it is never a navigation link. */
@Composable internal fun HomeTaskFoldButton(category: String, total: Int, expanded: Boolean, onToggle: () -> Unit) {
    val c = SentriTheme.colors
    val label = stringResource(if (expanded) R.string.home_revision_show_less else R.string.home_revision_show_more,
        if (expanded) HOME_TASK_PREVIEW_LIMIT else total - HOME_TASK_PREVIEW_LIMIT)
    val state = stringResource(if (expanded) R.string.home_revision_expanded else R.string.home_revision_collapsed)
    Surface(onClick = onToggle, modifier = Modifier.fillMaxWidth().testTag("home-more-$category").semantics {
        stateDescription = state
    }, shape = RoundedCornerShape(11.dp), color = c.paper, border = BorderStroke(1.dp, c.line)) {
        Row(Modifier.heightIn(min = 48.dp).padding(horizontal = 14.dp), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally)) {
            Text(label, fontFamily = SentriType.sans, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = c.ink)
            SentriIcon("down", null, Modifier.size(15.dp).rotate(if (expanded) 180f else 0f), c.muted)
        }
    }
}
