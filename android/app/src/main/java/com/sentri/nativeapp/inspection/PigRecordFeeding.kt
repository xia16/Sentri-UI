package com.sentri.nativeapp.inspection

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.PigFeedOverride
import com.sentri.nativeapp.pigs.PigProfile
import kotlinx.coroutines.CancellationException

/** The override is in kg per pig. It does not establish a daily ration or an inherited base curve. */
@Composable internal fun PigRecordFeeding(pig: PigProfile, read: suspend (String, Boolean) -> PigFeedOverride?) {
    val readCurrent by rememberUpdatedState(read)
    var setting by remember { mutableStateOf<PigFeedOverride?>(null) }
    var failed by remember { mutableStateOf(false) }
    var attempt by remember { mutableIntStateOf(0) }
    var planOpen by remember { mutableStateOf(false) }
    LaunchedEffect(pig.id, attempt) {
        failed = false
        for (cacheOnly in listOf(true, false)) {
            try { setting = readCurrent(pig.id, cacheOnly) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { if (!cacheOnly) failed = true }
        }
    }

    val feed = setting
    val title = stringResource(R.string.ir_feeding)
    val colors = SentriTheme.colors
    if (feed != null || failed) Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            SentriSectionHeading(title, Modifier.weight(1f), icon = "feed")
            if (feed != null) TextButton(onClick = { planOpen = true }) {
                Text(stringResource(R.string.pig_view_feed), color = colors.ink, fontFamily = SentriType.sans, maxLines = 1)
                SentriIcon("chevron", null, Modifier.size(16.dp), colors.muted)
            }
        }
        if (feed != null) SentriPanel {
            Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(stringResource(R.string.ir_feed_individual), Modifier.weight(1f), fontFamily = SentriType.sans, color = colors.ink)
                feed.kg?.let { Text(stringResource(R.string.ir_feed_kg, it), fontFamily = SentriType.mono,
                    fontWeight = FontWeight.SemiBold, fontSize = 16.sp, color = colors.ink) }
            }
        }
        if (failed) SentriPanel {
            SentriRow(stringResource(R.string.ir_feed_unknown), stringResource(R.string.inspection_retry), "feed", { attempt++ })
        }
    }

    if (planOpen) SentriPageRoute(true, { planOpen = false }, windowed = true) {
        SentriDetailPage(title, stringResource(R.string.home_back), { planOpen = false }) {
            SentriSectionHeading(healthPigLabel(pig))
            if (feed != null) SentriPanel { Column {
                SentriRow(stringResource(R.string.ir_feed_product_id), feed.productId, "feed", null)
                feed.kg?.let { SentriRow(stringResource(R.string.ir_feed_individual), stringResource(R.string.ir_feed_kg, it), null, null) }
                feed.location?.let { SentriRow(stringResource(R.string.ir_feed_location), it, null, null) }
                feed.modified?.let { SentriRow(stringResource(R.string.ir_feed_updated), it, null, null) }
            } } else Text(stringResource(R.string.ir_feed_unknown), color = colors.muted)
            if (failed) SentriButton(stringResource(R.string.inspection_retry), { attempt++ }, primary = false)
        }
    }
}
