package com.sentri.nativeapp.farrowing

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.home.homeMillis
import com.sentri.nativeapp.network.FarmTimezone
import com.sentri.nativeapp.production.TaskMetadata

@Composable internal fun FarrowingTaskReview(projection: FarrowingTaskProjection?,
    unitNames: List<Pair<String, String>>, currentUnit: String?, onBack: () -> Unit,
    onUnit: (String) -> Unit, onEnd: () -> Unit, onLeft: () -> Unit,
    performance: FarrowingTaskPerformance? = null, onDeaths: (() -> Unit)? = null) {
    val c = SentriTheme.colors
    Column(Modifier.fillMaxSize().background(c.background).windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Bottom))) {
        Box(Modifier.weight(1f)) {
            SentriDetailPage(stringResource(R.string.fr_overview), stringResource(R.string.fr_back), onBack) {
                if (projection != null) {
                    val counts = listOf(R.string.fr_done to projection.done, R.string.fr_active to projection.active,
                        R.string.fr_awaiting to projection.awaiting)
                    SentriPanel {
                        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            SentriSectionHeading(stringResource(R.string.fr_whole_task_progress), meta = farrowingHeadCount(projection.currentTotal))
                            FarrowingProgress(projection)
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                val dots = listOf(c.doneMark, c.progressMark, c.handle)
                                counts.forEachIndexed { index, (label, count) ->
                                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text(count.toString(), fontFamily = SentriType.mono, fontSize = 22.sp, color = c.ink)
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Box(Modifier.size(7.dp).background(dots[index], CircleShape))
                                            Text(stringResource(label), fontSize = 12.sp, color = c.muted)
                                        }
                                    }
                                }
                            }
                            if (projection.unknown > 0) ReviewGroup(R.string.fr_unknown, projection.unknown, c.well)
                        }
                    }
                    if (unitNames.isNotEmpty()) {
                        SentriSectionHeading(stringResource(R.string.fr_choose_unit))
                        SentriPanel { Column {
                            Row(Modifier.fillMaxWidth().background(c.well).padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically) {
                                Text(stringResource(R.string.fr_unit_column), Modifier.weight(1.5f), color = c.muted, fontSize = 11.sp)
                                counts.forEach { (label, _) ->
                                    Text(stringResource(label), Modifier.weight(1f), textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                                        color = c.muted, fontSize = 11.sp)
                                }
                                Spacer(Modifier.width(22.dp))
                            }
                            unitNames.forEach { (id, name) ->
                                HorizontalDivider(Modifier.padding(horizontal = 12.dp), color = c.rule)
                                val unit = projection.unit(id)
                                Row(Modifier.fillMaxWidth().clickable { onUnit(id) }.heightIn(min = 64.dp).padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically) {
                                    Column(Modifier.weight(1.5f)) {
                                        Text(name, fontSize = 14.sp, color = c.ink)
                                        if (id == currentUnit) Text(stringResource(R.string.fr_current_unit), fontSize = 11.sp, color = c.muted)
                                    }
                                    listOf(unit.done, unit.active, unit.awaiting).forEach { count ->
                                        Text(count.toString(), Modifier.weight(1f), textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                                            fontFamily = SentriType.mono, fontSize = 15.sp, color = c.ink)
                                    }
                                    Box(Modifier.width(22.dp), contentAlignment = Alignment.CenterEnd) {
                                        SentriIcon("chevron", null, Modifier.size(15.dp), c.green)
                                    }
                                }
                            }
                        } }
                    }
                    FarrowingTaskPerformanceCard(performance ?: farrowingTaskPerformance(projection.rows))
                    if (projection.sowDeaths > 0 || projection.left > 0) {
                        SentriSectionHeading(stringResource(R.string.fr_other_outcomes))
                        SentriPanel { Column {
                            if (projection.sowDeaths > 0) EndReviewRow(projection.sowDeaths, R.string.fr_sow_deaths,
                                null, c.redWash, onOpen = onDeaths)
                            if (projection.sowDeaths > 0 && projection.left > 0) HorizontalDivider(color = c.rule)
                            if (projection.left > 0) FarrowingLeftOutcomeRow(projection, onOpen = onLeft)
                        } }
                    }
                }
            }
        }
        HorizontalDivider(color = c.rule)
        Box(Modifier.fillMaxWidth().background(c.paper).padding(horizontal = 18.dp, vertical = 12.dp)) {
            val early = projection != null && (projection.needsFinish > 0 || projection.awaiting > 0)
            SentriButton(stringResource(if (early) R.string.fr_end_early else R.string.fr_end),
                onEnd, Modifier.fillMaxWidth(), enabled = projection != null,
                primary = !early, destructive = early, leadingIcon = if (early) null else "check")
        }
    }
}

@Composable internal fun FarrowingEndPage(projection: FarrowingTaskProjection?, queueReview: FarrowingQueueReview?, onBack: () -> Unit,
    onReviewDrafts: () -> Unit, onReview: (FarrowingRoomStatus) -> Unit,
    performance: FarrowingTaskPerformance? = null, outcomes: FarrowingTaskOutcomes? = null,
    submitting: Boolean = false, submitFailed: Boolean = false, onConfirm: (() -> Unit)? = null) {
    val c = SentriTheme.colors
    val active = projection?.needsFinish ?: 0
    val awaiting = projection?.awaiting ?: 0
    val drafts = queueReview?.draftSows
    val canEnd = projection != null && onConfirm != null && !submitting && active == 0 && projection.unknown == 0 &&
        projection.abortionBlocking == 0 && drafts?.isEmpty() == true && queueReview.pending.isEmpty()
    val reason = when {
        active == 1 -> R.string.fr_finish_one_sow_first
        active > 1 -> R.string.fr_finish_sows_first
        (projection?.abortionBlocking ?: 0) > 0 -> R.string.fr_end_abortion_review
        !drafts.isNullOrEmpty() -> R.string.fr_end_resolve_drafts
        queueReview?.pending?.isNotEmpty() == true -> R.string.fr_end_pending_work
        drafts == null -> R.string.fr_end_queue_unavailable
        (projection?.unknown ?: 0) > 0 -> R.string.fr_end_unknown_sows
        else -> R.string.fr_end_backend_pending
    }
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding()) {
        Box(Modifier.weight(1f)) {
            SentriDetailPage(stringResource(R.string.fr_end), stringResource(R.string.fr_back), onBack) {
                if (projection != null) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text(stringResource(when {
                            active > 0 || projection.unknown > 0 || projection.abortionBlocking > 0 ||
                                drafts == null || drafts.isNotEmpty() || queueReview?.pending?.isNotEmpty() == true -> R.string.fr_end_before
                            awaiting > 0 -> R.string.fr_end_early_review
                            else -> R.string.fr_end_review
                        }), Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 15.sp, color = c.ink)
                        Text(farrowingHeadCount(projection.currentTotal), fontSize = 12.sp, color = c.muted)
                    }
                    SentriPanel { Column {
                        Box(Modifier.padding(horizontal = 14.dp, vertical = 12.dp)) { FarrowingProgress(projection) }
                        HorizontalDivider(color = c.rule)
                        EndReviewRow(projection.done, R.string.fr_done, null, c.doneMark.copy(alpha = .24f),
                            subtitleText = FarrowingOutcomeLine(outcomes ?: farrowingTaskOutcomes(projection)))
                        if (active > 0) {
                            HorizontalDivider(color = c.rule)
                            EndReviewRow(active, R.string.fr_still_farrowing, R.string.fr_end_finish_litters,
                                c.progressMark.copy(alpha = .28f)) { onReview(FarrowingRoomStatus.ACTIVE) }
                        }
                        if (awaiting > 0) {
                            HorizontalDivider(color = c.rule)
                            EndReviewRow(awaiting, R.string.fr_end_leave_batch, R.string.fr_end_leave_batch_detail, c.paper) {
                                onReview(FarrowingRoomStatus.AWAITING)
                            }
                        }
                        if (projection.unknown > 0) {
                            HorizontalDivider(color = c.rule)
                            EndReviewRow(projection.unknown, R.string.fr_unknown, null, c.well)
                        }
                    } }
                    if (projection.abortionBlocking > 0) Text(stringResource(R.string.fr_abortion_blocking, projection.abortionBlocking),
                        fontSize = 13.sp, color = c.amber)
                    if (!drafts.isNullOrEmpty()) SentriPanel {
                        EndReviewRow(drafts.size, R.string.fr_end_drafts, R.string.fr_end_resolve_drafts, c.pendingSurface, onOpen = onReviewDrafts)
                    }
                    FarrowingTaskPerformanceCard(performance ?: farrowingTaskPerformance(projection.rows))
                    if (projection.sowDeaths > 0 || projection.left > 0) {
                        SentriSectionHeading(stringResource(R.string.fr_other_outcomes))
                        SentriPanel { Column {
                            if (projection.sowDeaths > 0) EndReviewRow(projection.sowDeaths, R.string.fr_sow_deaths,
                                null, c.redWash) { onReview(FarrowingRoomStatus.DONE) }
                            if (projection.sowDeaths > 0 && projection.left > 0) HorizontalDivider(color = c.rule)
                            if (projection.left > 0) FarrowingLeftOutcomeRow(projection,
                                outcomes ?: farrowingTaskOutcomes(projection)) { onReview(FarrowingRoomStatus.LEFT) }
                        } }
                    }
                }
            }
        }
        HorizontalDivider(color = c.rule)
        Box(Modifier.fillMaxWidth().background(c.paper).padding(horizontal = 18.dp, vertical = 12.dp)) {
            Column {
            if (submitFailed) Text(stringResource(R.string.fr_ledger_end_failed), color = c.red, fontSize = 13.sp)
            SentriHoldButton(stringResource(if (active > 0 || awaiting > 0) R.string.fr_end_early else R.string.fr_end),
                if (canEnd || reason in setOf(R.string.fr_end_pending_work, R.string.fr_end_queue_unavailable, R.string.fr_end_backend_pending)) ""
                else if (active > 1) stringResource(reason, active) else stringResource(reason), { if (canEnd) onConfirm?.invoke() },
                Modifier.fillMaxWidth(), enabled = canEnd)
            }
        }
    }
}

@Composable internal fun FarrowingTaskReceipt(task: TaskMetadata, projection: FarrowingTaskProjection?, timezone: String?,
    failed: Boolean, onRetry: () -> Unit, onBack: () -> Unit, receipt: FarrowingTaskReceiptFacts? = null,
    receiptAt: String? = null) {
    val c = SentriTheme.colors
    val locale = androidx.compose.ui.platform.LocalConfiguration.current.locales[0]
    val endedAt = receiptAt ?: task.endedAt
    val ended = remember(endedAt, timezone, locale) {
        homeMillis(endedAt)?.let {
            java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.MEDIUM, java.text.DateFormat.SHORT, locale).apply {
                timeZone = FarmTimezone.zone(timezone) ?: java.util.TimeZone.getDefault()
            }.format(java.util.Date(it))
        }
    }
    SentriDetailPage(stringResource(if (receipt?.early == true) R.string.fr_task_ended_early else R.string.fr_task_ended),
        stringResource(R.string.fr_back), onBack) {
        Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Text(stringResource(R.string.connected_batch, task.batch.serial),
                fontFamily = SentriType.sans, fontSize = 13.sp, color = c.muted)
            Text(stringResource(R.string.fr_task_end_stamp, ended ?: "—", receipt?.endedBy ?: "—"),
                fontFamily = SentriType.sans, fontSize = 12.sp, color = c.muted)
        }
        when {
            receipt != null || projection != null -> {
                FarrowingTaskPerformanceCard(receipt?.performance ?: farrowingTaskPerformance(projection!!.rows))
                FarrowingTaskOutcomeCard(receipt?.outcomes ?: farrowingTaskOutcomes(projection!!))
            }
            failed -> SentriButton(stringResource(R.string.fr_retry), onRetry, primary = false)
            else -> SentriInlineLoading(stringResource(R.string.fr_loading))
        }
    }
}

@Composable private fun FarrowingLeftOutcomeRow(projection: FarrowingTaskProjection, outcomes: FarrowingTaskOutcomes? = null, onOpen: (() -> Unit)? = null) {
    val details = FarrowingLeftOutcomeLine(outcomes ?: farrowingTaskOutcomes(projection))
    SentriRow(stringResource(R.string.fr_left, projection.left), details, null, onOpen)
}

@Composable private fun EndReviewRow(count: Int, title: Int, subtitle: Int?, fill: Color, subtitleText: String? = null, onOpen: (() -> Unit)? = null) {
    val c = SentriTheme.colors
    Row(Modifier.fillMaxWidth().then(if (onOpen != null) Modifier.clickable(onClick = onOpen) else Modifier)
        .padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        val shape = RoundedCornerShape(10.dp)
        Box(Modifier.size(34.dp).background(fill, shape).border(1.dp, c.rule, shape), contentAlignment = Alignment.Center) {
            Text(count.toString(), fontFamily = SentriType.mono, fontSize = 15.sp, color = c.ink)
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(stringResource(title), fontFamily = SentriType.sans, fontSize = 14.sp, color = c.ink)
            (subtitleText ?: subtitle?.let { stringResource(it) })?.takeIf(String::isNotBlank)?.let {
                Text(it, fontFamily = SentriType.sans, fontSize = 12.sp, lineHeight = 17.sp, color = c.muted)
            }
        }
        if (onOpen != null) SentriIcon("chevron", null, Modifier.size(14.dp), tint = c.muted)
    }
}

@Composable private fun ReviewGroup(label: Int, value: Int, color: Color) {
    Box(Modifier.fillMaxWidth()) {
        SentriRow(stringResource(label), null, null, null, modifier = Modifier.padding(start = 22.dp), trailing = value.toString())
        Box(Modifier.align(Alignment.CenterStart).padding(start = 14.dp).size(9.dp).background(color, CircleShape))
    }
}

@Composable internal fun FarrowingReviewSows(status: FarrowingRoomStatus?, rows: List<FarrowingRoomRow>,
    units: Map<String, String>, stamps: Map<String, String>, onBack: () -> Unit,
    draftCount: Int? = null, deathFacts: Map<String, FarrowingTaskDeathFacts> = emptyMap(), onOpen: (String) -> Unit) {
    val heading = when (status) {
        null -> R.string.fr_end_drafts
        FarrowingRoomStatus.ACTIVE -> R.string.fr_still_farrowing
        FarrowingRoomStatus.AWAITING -> R.string.fr_awaiting
        FarrowingRoomStatus.DONE -> R.string.fr_sow_deaths
        else -> R.string.fr_sows_left_title
    }
    SentriSheet(stringResource(heading), stringResource(R.string.fr_back), stringResource(R.string.home_close), onBack,
        centeredTitle = true) {
        if (status == FarrowingRoomStatus.AWAITING) SentriPanel {
            Text(stringResource(R.string.fr_awaiting_review_note), Modifier.padding(14.dp), fontSize = 13.sp, color = SentriTheme.colors.muted)
        }
        if (status == null && draftCount != null && (draftCount == 0 || rows.size < draftCount)) {
            val message = when (draftCount) {
                0 -> stringResource(R.string.fr_end_no_drafts)
                else -> stringResource(R.string.fr_end_drafts_missing_sows, draftCount - rows.size)
            }
            Text(message, fontSize = 13.sp, color = SentriTheme.colors.muted)
        }
        rows.groupBy { it.pig.location.unitId }.forEach { (unit, members) ->
            Text(units[unit] ?: stringResource(R.string.fr_no_unit), fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
            if (status == FarrowingRoomStatus.DONE) {
                members.forEach { row -> FarrowingTaskDeathReview(row,
                    deathFacts[row.pig.id] ?: farrowingTaskDeathFacts(row)) { onOpen(row.pig.id) } }
            } else {
                SentriPanel { Column {
                    members.forEachIndexed { index, row ->
                        if (index > 0) HorizontalDivider(Modifier.padding(horizontal = 14.dp), color = SentriTheme.colors.rule)
                        val context = listOfNotNull(row.pig.location.penLocation?.let(::farrowingPenLabel), stamps[row.pig.id]).joinToString(" · ")
                        FarrowingAnimalRow(row, context.takeIf { it.isNotBlank() }) { onOpen(row.pig.id) }
                    }
                } }
            }
        }
    }
}
