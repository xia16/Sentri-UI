package com.sentri.nativeapp.inspection

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.network.TimestampInstant
import java.text.DateFormat
import java.util.Date

internal data class PenObservationPreview(val choices: Set<String>, val recordedAt: Long)
internal val penObservationOptions = listOf("cough" to R.string.pen_page_cough, "scours" to R.string.pen_page_scours,
    "huddling" to R.string.pen_page_huddling, "eating" to R.string.pen_page_eating, "biting" to R.string.pen_page_biting)
internal data class PenActivity(val id: String, val kind: String, val title: String, val detail: String?, val time: Long?, val author: String? = null)
internal fun penEventTime(value: String?): Long? = value?.let { runCatching { TimestampInstant.seconds(it).movePointRight(3).setScale(0,java.math.RoundingMode.FLOOR).longValueExact() }.getOrNull() }

@Composable internal fun PenPageContent(title: String, context: String, count: Int?, untagged: Int?,
    note: PenNoteDraft?, faults: List<DeviceInspection>, observation: PenObservationPreview?,
    rosterComplete: Boolean, feedAvailable: Boolean, tickAvailable: Boolean, noteAvailable: Boolean, status: List<String>,
    onBack: () -> Unit, onNote: () -> Unit, onFeed: () -> Unit, onObserve: () -> Unit,
    onFault: () -> Unit, onTick: () -> Unit, onFaultOpen: (String) -> Unit, onLog: () -> Unit,
    contentBlocked: Boolean = false, farrowing: Boolean = false, onMove: (() -> Unit)? = null, faultTitle: @Composable (DeviceInspection) -> String) {
    val c = SentriTheme.colors
    Column(Modifier.fillMaxSize().background(c.background).testTag("inspection-pen-page")
        .then(if(contentBlocked) Modifier.clearAndSetSemantics {} else Modifier)) {
        Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            SentriIconButton("back",stringResource(R.string.home_back),onBack)
            Column { Text(title,fontFamily=SentriType.sans,fontSize=20.sp,fontWeight=FontWeight.SemiBold,color=c.ink)
                Text(context,fontFamily=SentriType.sans,fontSize=12.sp,color=c.muted) }
        }
        LazyColumn(Modifier.weight(1f).fillMaxWidth(),contentPadding=PaddingValues(start=18.dp,end=18.dp,bottom=20.dp),
            verticalArrangement=Arrangement.spacedBy(20.dp)) {
            item { SentriActionGrid(listOfNotNull(
                SentriActionTile("pen-action-note",stringResource(R.string.pen_page_note),"note",stringResource(R.string.inspection_pen_note_title),onNote,noteAvailable),
                SentriActionTile("pen-action-feed",stringResource(R.string.pen_page_feed),"feed",onClick=onFeed,enabled=feedAvailable),
                if (farrowing) null else SentriActionTile("pen-action-observe",stringResource(R.string.pen_page_observe),"monitor",onClick=onObserve),
                SentriActionTile("pen-action-fault",stringResource(R.string.pen_page_fault),"wrench",stringResource(R.string.inspection_fault_report_title),onFault),
                if (farrowing || onMove == null) null else SentriActionTile("pen-action-move",stringResource(verifyActionLabel(InspectionVerifyAction.TRANSFER)),"pen",onClick=onMove,enabled=tickAvailable && rosterComplete),
                if (farrowing) null else SentriActionTile("pen-action-tick",stringResource(R.string.pen_page_tick),"check",onClick=onTick,enabled=tickAvailable)),Modifier.testTag("pen-actions")) }
            status.forEachIndexed { i,text -> item(key="status-$i") { PenQuietText(text) } }
            if (!rosterComplete) item { PenQuietText(stringResource(R.string.pen_page_targets_pending)) }
            if ((untagged ?: 0)>0) item { PenQuietText(stringResource(R.string.pen_page_group_pending)) }
            if (faults.isNotEmpty() || note != null) {
                item { SentriSectionHeading(stringResource(R.string.pen_page_attention),Modifier.testTag("pen-needs-attention")) }
                if (faults.isNotEmpty()) item { SentriPanel(Modifier.fillMaxWidth()) { Column { faults.forEachIndexed { i,fault ->
                    if (i>0) PenRule()
                    SentriRow(faultTitle(fault),fault.remark,"wrench",{onFaultOpen(fault.id)})
                } } } }
                note?.let { draft -> item { SentriPanel(Modifier.fillMaxWidth().testTag("pen-note-preview")) {
                    Column(Modifier.clickable(onClick=onNote).padding(14.dp),verticalArrangement=Arrangement.spacedBy(7.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            PenQuietText(stringResource(R.string.pen_page_note_draft))
                            SentriIcon("edit",null,Modifier.size(16.dp),c.muted)
                        }
                        PenQuietText(DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(draft.savedAt)))
                        PenQuietText(stringResource(R.string.inspection_note_days_value,draft.showDays))
                        Text(draft.text,fontFamily=SentriType.sans,fontSize=17.sp,color=c.ink)
                    }
                } } }
            }
            item { SentriSectionHeading(stringResource(R.string.pen_page_now)) }
            item { SentriPanel(Modifier.fillMaxWidth()) { Row(Modifier.padding(14.dp),horizontalArrangement=Arrangement.spacedBy(12.dp)) {
                Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(7.dp)) {
                    PenQuietText(stringResource(R.string.pen_page_feed_today))
                    Text("—",fontFamily=SentriType.sans,fontSize=26.sp,color=c.ink)
                    PenQuietText(stringResource(R.string.pen_page_feed_pending))
                }
                Column(Modifier.weight(1f).testTag("pen-now-pigs"),verticalArrangement=Arrangement.spacedBy(7.dp)) {
                    PenQuietText(stringResource(R.string.pen_page_pigs))
                    Text(count?.toString()?:"—",fontFamily=SentriType.sans,fontSize=26.sp,color=c.ink)
                    PenQuietText(if(count==null) stringResource(R.string.pen_page_count_unknown) else if(untagged==0)
                        stringResource(R.string.pen_page_all_tagged) else stringResource(R.string.pen_page_untagged,untagged?:0))
                }
                observation?.let { entry -> Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(7.dp)) {
                    PenQuietText(stringResource(R.string.pen_page_looked))
                    Text(observationText(entry),fontFamily=SentriType.sans,fontSize=14.sp,color=c.ink)
                    PenQuietText(stringResource(R.string.pen_page_preview))
                } }
            } } }
            item { SentriPanel(Modifier.fillMaxWidth()) { SentriRow(stringResource(R.string.inspection_pen_log_title),
                stringResource(R.string.pen_page_log_hint),"clock",onLog,modifier=Modifier.testTag("pen-log-entry")) } }
        }
        Column(Modifier.fillMaxWidth().background(c.paper).padding(18.dp)) {
            SentriButton(stringResource(R.string.home_back),onBack,Modifier.fillMaxWidth(),primary=false,leadingIcon="back")
        }
    }
}
@Composable internal fun observationText(entry: PenObservationPreview): String {
    val labels=penObservationOptions.filter { it.first in entry.choices }.map { stringResource(it.second) }
    return if(labels.isEmpty()) stringResource(R.string.pen_page_observe_clear) else if(labels.size==1) labels.first()
        else stringResource(R.string.pen_page_more_looks,labels.first(),labels.size-1)
}
@Composable private fun PenQuietText(text:String) { Text(text,fontFamily=SentriType.sans,fontSize=12.sp,color=SentriTheme.colors.muted) }
@Composable private fun PenRule() { Box(Modifier.fillMaxWidth().height(1.dp).background(SentriTheme.colors.rule)) }

@Composable internal fun PenObservationSheet(current:PenObservationPreview?,onDismiss:()->Unit,onSave:(Set<String>)->Unit) {
    var choices by remember(current) { mutableStateOf(current?.choices.orEmpty()) }
    var normal by remember(current) { mutableStateOf(current!=null&&current.choices.isEmpty()) }
    SentriSheet(stringResource(R.string.pen_page_observe_title),stringResource(R.string.home_back),stringResource(R.string.home_close),onDismiss,
        footerContent={close-> Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            SentriButton(stringResource(R.string.home_back),close,Modifier.weight(1f),primary=false,leadingIcon="back")
            SentriButton(stringResource(R.string.pen_page_observe_save),{onSave(choices)},Modifier.weight(1f),enabled=normal||choices.isNotEmpty())
        } }) {
        PenQuietText(stringResource(R.string.pen_page_preview))
        SentriPanel { Column {
            SentriRow(stringResource(R.string.pen_page_observe_clear),null,null,{normal=!normal;choices=emptySet()},selected=normal)
            penObservationOptions.forEach { (id,label)->
                PenRule()
                SentriRow(stringResource(label),null,null,{normal=false;choices=if(id in choices)choices-id else choices+id},selected=id in choices)
            }
        } }
    }
}

@Composable internal fun PenActivityPage(title:String,entries:List<PenActivity>,onBack:()->Unit) {
    InspectionActivityLog(title,entries,onBack)
}

/** A pen entry must never present a partial page as the entire pen for feed edits. */
internal fun penFeedTargets(unit: com.sentri.nativeapp.pigs.FarmUnit, state: InspectionWalkState, code: String): List<com.sentri.nativeapp.pigs.PigProfile>? {
    val complete = state.completeRoster?.value?.takeIf { it.unitId == unit.id && it.pigs.size == it.total }?.pigs
    val page = state.penPage?.value
    val all = complete ?: page?.takeIf { it.request.offset == 0 && it.total != null && it.total == it.pigs.size }?.pigs ?: return null
    val targets = all.filter { it.farmId == unit.farmId && it.lifecycle == "ACTIVE" && it.location?.unitId == unit.id && it.location.penLocation == code }.distinctBy { it.id }
    val inventory = state.penInventory?.value?.takeIf { it.locationCode == code }
    if (inventory != null && inventory.pigs.map { it.pigId }.toSet() != targets.map { it.id }.toSet()) return null
    return targets
}
