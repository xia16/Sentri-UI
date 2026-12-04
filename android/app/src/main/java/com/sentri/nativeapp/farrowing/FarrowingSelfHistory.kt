package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.pigs.CachedResult
import com.sentri.nativeapp.pigs.cacheFirstRead
import com.sentri.nativeapp.production.FarrowingHistory
import kotlinx.coroutines.CancellationException

private data class LitterColumn(val parity: Int, val bornAlive: Int, val current: Boolean = false)

@Composable internal fun FarrowingSelfHistory(row: FarrowingRoomRow, facts: FarrowingLitterReadout,
    readHistory: (suspend (Boolean) -> CachedResult<FarrowingHistory>)?, target: java.math.BigDecimal? = null) {
    val c = SentriTheme.colors
    val locale = LocalConfiguration.current.locales[0]
    var result by remember(row.pig.id, row.pig.result?.firstAt) { mutableStateOf<FarrowingHistory?>(null) }
    val latestRead by rememberUpdatedState(readHistory)
    LaunchedEffect(row.pig.id, row.pig.result?.firstAt, readHistory != null) {
        val read = latestRead ?: return@LaunchedEffect
        try { cacheFirstRead(read) { result = it.value } }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { /* Keep any genuine cached history. */ }
    }
    val parity = row.pig.parity ?: result?.let { it.earlierCount + 1 }
    val earlier = result?.earlier.orEmpty().asReversed()
    val past = if (parity == null) emptyList() else earlier.mapIndexedNotNull { index, litter ->
        val litterParity = parity - earlier.size + index
        litter.bornAlive?.takeIf { litterParity >= 1 }?.let { LitterColumn(litterParity, it) }
    }
    val current = if (parity != null && facts.bornAlive != null) LitterColumn(parity, facts.bornAlive, true) else null
    Column(Modifier.testTag("farrowing-against-self"), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        SentriSectionHeading(stringResource(R.string.fr_against_self), icon = "history")
        SentriPanel {
            Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (past.isEmpty() || current == null) {
                    Text(stringResource(R.string.fr_no_history), fontSize = 13.sp, color = c.muted)
                } else {
                    val columns = past + current
                    val goal = target?.toFloat()?.takeIf { it.isFinite() && it > 0f }
                    val ceiling = maxOf(columns.maxOf { it.bornAlive }.toFloat(), goal ?: 0f, 1f)
                    val barHeight = 106.dp
                    Box(Modifier.fillMaxWidth().height(140.dp)) {
                        Row(Modifier.fillMaxSize(), verticalAlignment = Alignment.Bottom) {
                            columns.forEach { litter ->
                                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(litter.bornAlive.toString(), fontFamily = SentriType.mono, fontSize = 14.sp,
                                        fontWeight = FontWeight.SemiBold)
                                    Spacer(Modifier.height(5.dp))
                                    Box(Modifier.width(42.dp).height(barHeight * (litter.bornAlive / ceiling))
                                        .clip(RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp))
                                        .background(if (litter.current) c.green else c.doneFill))
                                }
                            }
                        }
                        if (goal != null) Box(Modifier.align(Alignment.BottomCenter)
                            .offset(y = -(barHeight * (goal / ceiling))).fillMaxWidth().height(1.dp)
                            .background(c.amber.copy(alpha = .65f)))
                    }
                    Row(Modifier.fillMaxWidth()) {
                        columns.forEach { litter ->
                            val n = litter.parity
                            val ordinal = if (locale.language == "en") "$n" + when {
                                n % 100 in 11..13 -> "th"
                                n % 10 == 1 -> "st"
                                n % 10 == 2 -> "nd"
                                n % 10 == 3 -> "rd"
                                else -> "th"
                            } else n.toString()
                            Text(if (litter.current) stringResource(R.string.fr_this_litter) else stringResource(R.string.fr_history_litter, ordinal),
                                Modifier.weight(1f), fontSize = 11.sp, textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                                color = if (litter.current) c.ink else c.inkSecondary)
                        }
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(14.dp, Alignment.CenterHorizontally)) {
                        ComparisonKey(stringResource(R.string.fr_recorded_alive_short), c.green)
                        if (goal != null) {
                            val targetText = java.text.NumberFormat.getNumberInstance(locale).format(target)
                            ComparisonKey(stringResource(R.string.fr_perf_target, targetText), c.amber)
                        }
                    }
                }
            }
        }
    }
}
