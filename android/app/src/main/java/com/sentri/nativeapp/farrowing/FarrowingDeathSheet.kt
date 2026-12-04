package com.sentri.nativeapp.farrowing

import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/** Counts on this sheet are provisional until Done returns them to the visit. */
@Composable internal fun FarrowingDeathSheet(visit: FarrowingVisitDraft, base: FarrowingLitterTotals?,
    editable: Boolean, ready: Boolean, initialPhotos: List<Uri>, attachPhotos: Boolean,
    onBack: () -> Unit, onSowDeath: (suspend (FarrowingSowDeathCause, String?, List<Uri>) -> Unit)? = null,
    knownAlive: Long? = base?.alive?.toLong(),
    onKeep: (suspend (FarrowingDeaths, List<Uri>) -> Unit)? = null,
    onApply: suspend (FarrowingDeaths, List<Uri>) -> Unit) {
    val c = SentriTheme.colors
    val scope = rememberCoroutineScope()
    var deaths by remember { mutableStateOf(visit.deaths) }
    var photos by remember { mutableStateOf(initialPhotos) }
    var applying by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    var selected by remember { mutableIntStateOf(if (visit.deaths.bornDead > 0 && visit.deaths.diedAfterBirth == 0) 0 else 1) }
    var sowCause by remember { mutableStateOf<FarrowingSowDeathCause?>(null) }
    var sowDetails by remember { mutableStateOf("") }
    var sowPhotos by remember { mutableStateOf(emptyList<Uri>()) }
    var sheetRevision by remember { mutableIntStateOf(0) }
    val afterFinish = onKeep != null
    val reportingSow = selected == 2
    val deathLimit = knownAlive?.plus(visit.bornAlive)?.coerceAtLeast(0L)
    val countsFit = deathLimit?.let { (if (afterFinish) deaths.total else deaths.diedAfterBirth) <= it } ?: (deaths.diedAfterBirth == 0 && !afterFinish)
    fun apply(action: suspend () -> Unit) {
        if (applying) return
        applying = true
        failed = false
        scope.launch {
            try { action() }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { failed = true }
            finally { applying = false }
        }
    }
    val dismiss: () -> Unit = {
        if (onKeep == null) onBack()
        else apply {
            try {
                onKeep(deaths, photos.takeIf { deaths.total > 0 }.orEmpty())
                onBack()
            } catch (failure: Exception) {
                sheetRevision++
                throw failure
            }
        }
    }
    key(sheetRevision) { SentriSheet(stringResource(if (afterFinish) R.string.fr_record_dead else R.string.fr_death),
        stringResource(R.string.fr_back), stringResource(R.string.home_close), dismiss,
        centeredTitle = true, dismissEnabled = !applying, headerAction = {
            if (if (reportingSow) sowCause != null else deaths.total > 0) TextButton({
                if (reportingSow) {
                    sowCause = null
                    sowDetails = ""
                    sowPhotos = emptyList()
                } else {
                    deaths = FarrowingDeaths()
                    photos = emptyList()
                    if (onKeep != null && ready) apply { onKeep(deaths, photos) }
                }
                failed = false
            }, enabled = editable && !applying && (!afterFinish || ready)) {
                Text(stringResource(R.string.fr_clear), color = c.ink)
            } else Spacer(Modifier.width(8.dp))
        },
        footerContent = { back ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.fr_back), back, Modifier.weight(1f), primary = false,
                    enabled = !applying, leadingIcon = "back")
                if (reportingSow) {
                    val cause = sowCause
                    SentriHoldButton(stringResource(R.string.fr_sow_death_record), stringResource(R.string.fr_sow_death_hold),
                        { if (cause != null) apply {
                            requireNotNull(onSowDeath)(cause, sowDetails.trim().takeIf { cause == FarrowingSowDeathCause.OTHER && it.isNotBlank() }, sowPhotos)
                        } }, Modifier.weight(2f).height(56.dp).testTag("farrowing-sow-death-save"), destructive = true,
                        enabled = editable && ready && visit.empty && deaths.total == 0 && cause != null && onSowDeath != null && !applying,
                        guardKey = cause, singleLine = true)
                } else SentriButton(stringResource(if (afterFinish) R.string.fr_save else R.string.fr_done), {
                    apply { onApply(deaths, photos.takeIf { deaths.total > 0 }.orEmpty()) }
                }, Modifier.weight(2f), enabled = editable && ready && !applying && countsFit && (!afterFinish || deaths.total > 0))
            }
        }) {
        Column(Modifier.testTag("farrowing-death-form"), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            if (afterFinish && onSowDeath != null) SentriSegment(listOf(
                SentriSegmentOption("piglets", stringResource(R.string.fr_piglets)),
                SentriSegmentOption("sow", stringResource(R.string.fr_sow_death))),
                if (reportingSow) "sow" else "piglets", stringResource(R.string.fr_death),
                { if (!applying) selected = if (it == "sow") 2 else 1 })
            if (!afterFinish) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                val options = listOf(R.string.fr_born_dead to "minus", R.string.fr_died_after to "death", R.string.fr_sow_death to "pig")
                options.forEachIndexed { index, (label, icon) ->
                    val active = index == selected
                    Surface(onClick = { selected = index }, enabled = !applying, modifier = Modifier.weight(1f).heightIn(min = 94.dp),
                        shape = RoundedCornerShape(14.dp), color = c.paper,
                        border = BorderStroke(if (active) 2.dp else 1.dp, if (active) c.ink else c.controlBorder)) {
                        Column(Modifier.fillMaxWidth().heightIn(min = 94.dp).padding(8.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterVertically),
                            horizontalAlignment = Alignment.CenterHorizontally) {
                            SentriIcon(icon, null, Modifier.size(23.dp), if (active) c.ink else c.inkSecondary)
                            Text(stringResource(label), fontSize = 14.sp, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center, color = c.ink)
                        }
                    }
                }
            }
            if (reportingSow) {
                SentriSectionHeading(stringResource(R.string.fr_mortality_cause))
                SentriPanel { Column {
                    FarrowingSowDeathCause.entries.forEachIndexed { index, cause ->
                        if (index > 0) HorizontalDivider(color = c.rule)
                        SentriRow(stringResource(cause.label()), null, null, if (editable && !applying) ({
                            sowCause = cause
                            failed = false
                        }) else null, selected = sowCause == cause)
                    }
                } }
                if (sowCause == FarrowingSowDeathCause.OTHER) {
                    SentriField(sowDetails, { sowDetails = it.take(500) }, stringResource(R.string.fr_details),
                        optional = true, enabled = editable && !applying)
                }
                if (!visit.empty || deaths.total > 0) Text(stringResource(R.string.fr_sow_death_clear_visit), color = c.amber, fontSize = 13.sp)
            } else {
                SentriPanel {
                    Column(Modifier.padding(horizontal = 14.dp)) {
                        FarrowingDeathCause.entries.filter { afterFinish || it.bornDead == (selected == 0) }.forEachIndexed { index, cause ->
                            if (index > 0) HorizontalDivider(color = c.rule)
                            val value = deaths.value(cause)
                            val remaining = Int.MAX_VALUE - visit.bornAlive - deaths.total
                            val liveRoom = (deathLimit?.minus(if (afterFinish) deaths.total else deaths.diedAfterBirth) ?: 0L).coerceAtLeast(0L)
                            val increment = if (!afterFinish && cause.bornDead) remaining else minOf(remaining.toLong(), liveRoom).toInt()
                            Box(Modifier.padding(vertical = 9.dp)) {
                                SentriStepper(stringResource(farrowingDeathLabel(cause)), value, 0, value + increment,
                                    { count ->
                                        deaths = deaths.with(cause, count)
                                        if (deaths.total == 0) photos = emptyList()
                                        failed = false
                                    }, enabled = editable && !applying)
                            }
                        }
                    }
                }
            }
            if (attachPhotos) FarrowingPhotoField(photos, enabled = editable && deaths.total > 0 && !applying,
                visible = !reportingSow) {
                photos = it
                failed = false
            }
            if (attachPhotos) FarrowingPhotoField(sowPhotos, enabled = editable && sowCause != null && !applying,
                visible = reportingSow) { sowPhotos = it; failed = false }
            if (reportingSow) SentriBanner(stringResource(R.string.fr_sow_death_ends_farrowing),
                base?.let { stringResource(R.string.fr_sow_death_piglet_care, it.alive) }
                    ?: stringResource(R.string.fr_sow_death_piglet_care_unknown), "alert", null,
                Modifier.testTag("farrowing-sow-death-consequence"), tone = BannerTone.Danger)
            if (failed) Text(stringResource(if (reportingSow) R.string.fr_sow_death_save_failed
                else if (photos.isNotEmpty()) R.string.fr_mortality_photo_copy_failed else R.string.fr_draft_error),
                color = c.red, fontSize = 13.sp)
        }
    } }
}

internal fun FarrowingSowDeathCause.label() = when (this) {
    FarrowingSowDeathCause.FARROWING -> R.string.fr_title
    FarrowingSowDeathCause.PROLAPSE -> R.string.fr_sow_death_prolapse
    FarrowingSowDeathCause.FOUND_DEAD -> R.string.fr_sow_death_found
    FarrowingSowDeathCause.OTHER -> R.string.fr_dead_other
}

internal fun farrowingDeathLabel(value: FarrowingDeathCause) = when (value) {
    FarrowingDeathCause.STILLBORN -> R.string.fr_dead_stillborn
    FarrowingDeathCause.MUMMIFIED -> R.string.fr_dead_mummified
    FarrowingDeathCause.CRUSHED -> R.string.fr_dead_crushed
    FarrowingDeathCause.SCOURS -> R.string.fr_dead_scours
    FarrowingDeathCause.STARVED -> R.string.fr_dead_starved
    FarrowingDeathCause.PUT_DOWN -> R.string.fr_dead_put_down
    FarrowingDeathCause.OTHER -> R.string.fr_dead_other
}
