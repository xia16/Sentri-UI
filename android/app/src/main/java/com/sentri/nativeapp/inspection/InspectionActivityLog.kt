package com.sentri.nativeapp.inspection

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import java.text.DateFormat
import java.util.Date

internal fun activityDay(time: Long?): RecordDay? = time?.let { RecordDay.fromMillis(it) }
internal fun logInitials(name:String?):String?=name?.trim()?.takeIf(String::isNotBlank)?.let { raw ->
    if(raw.any { it.code>127 }) raw else raw.split(Regex("\\s+")).mapNotNull{it.firstOrNull()?.uppercaseChar()}.joinToString(".")
}
@Composable private fun logDayLabel(day:RecordDay?):String {
    val today=RecordDay.today()
    val locale=androidx.compose.ui.platform.LocalConfiguration.current.locales[0]
    return when(day) {
        null -> stringResource(R.string.ir_before)
        today -> stringResource(R.string.ir_today)
        today.minusDays(1) -> stringResource(R.string.ir_yesterday)
        else -> {
            val distance=today.value-day.value
            java.text.SimpleDateFormat(if(distance in 2..6)"EEE" else if(day.label().contains(java.util.Calendar.getInstance().get(java.util.Calendar.YEAR).toString()))"MMM d" else "MMM d, yyyy",locale).apply{timeZone=java.util.TimeZone.getTimeZone("UTC")}.format(Date(day.value*86400000L))
        }
    }
}
internal fun activityMatches(row: PenActivity, category: String, from: RecordDay?, to: RecordDay?): Boolean =
    (category == "all" || row.kind == category) && (if (from == null && to == null) true else
        activityDay(row.time)?.let { (from == null || !it.isBefore(from)) && (to == null || !it.isAfter(to)) } == true)

/** Shared pen/pig log: typed categories, original event dates, no synthetic timestamps. */
@Composable internal fun InspectionActivityLog(title: String, entries: List<PenActivity>, onBack: () -> Unit) {
    BackHandler(onBack = onBack)
    val c = SentriTheme.colors
    var category by remember { mutableStateOf("all") }
    var range by remember { mutableStateOf("all") }
    var picker by remember { mutableStateOf<String?>(null) }
    var start by remember { mutableStateOf("") }
    var end by remember { mutableStateOf("") }
    val categories = listOf("all" to R.string.ir_all,"production" to R.string.ir_production,"health" to R.string.ir_health,
        "movement" to R.string.ir_movement,"feed" to R.string.ir_feed,"measurements" to R.string.ir_measure,
        "notes" to R.string.ir_notes,"equipment" to R.string.ir_equipment,"observation" to R.string.ir_observe)
    val ranges = listOf("all" to R.string.ir_any_date,"today" to R.string.ir_today,"7" to R.string.ir_7,"30" to R.string.ir_30,"custom" to R.string.ir_custom)
    val today = RecordDay.today()
    val from = when(range) { "today" -> today; "7" -> today.minusDays(6); "30" -> today.minusDays(29); "custom" -> runCatching { RecordDay.parse(start) }.getOrNull(); else -> null }
    val to = if(range == "custom") runCatching { RecordDay.parse(end) }.getOrNull() else if(range != "all") today else null
    val invalid = range == "custom" && (from == null || to == null || to.isBefore(from))
    val shown = if(invalid) emptyList() else entries.filter { activityMatches(it,category,from,to) }.sortedWith(compareByDescending<PenActivity>{it.time}.thenBy{it.id})
    Column(Modifier.fillMaxSize().background(c.background).padding(18.dp), verticalArrangement=Arrangement.spacedBy(14.dp)) {
        Row(horizontalArrangement=Arrangement.spacedBy(12.dp), verticalAlignment=androidx.compose.ui.Alignment.CenterVertically) {
            SentriIconButton("back",stringResource(R.string.home_back),onBack)
            Text(title,fontFamily=SentriType.sans,fontSize=20.sp,color=c.ink)
        }
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            SentriPickerField(stringResource(R.string.ir_all),stringResource(categories.first{it.first==category}.second),{picker="category"},Modifier.weight(1f))
            SentriPickerField(stringResource(R.string.ir_dates),stringResource(ranges.first{it.first==range}.second),{picker="date"},Modifier.weight(1f))
        }
        if(range=="custom") {
            SentriField(start,{start=it},stringResource(R.string.ir_start),Modifier.fillMaxWidth())
            SentriField(end,{end=it},stringResource(R.string.ir_end),Modifier.fillMaxWidth())
            if(invalid) Text(stringResource(R.string.ir_date_error),color=c.red,fontSize=12.sp)
        }
        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween) {
            Text(stringResource(R.string.ir_results,shown.size),fontFamily=SentriType.sans,color=c.muted,fontSize=12.sp)
            if(category!="all"||range!="all") SentriButton(stringResource(R.string.ir_clear),{category="all";range="all";start="";end=""},primary=false)
        }
        LazyColumn(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(12.dp)) {
            if(shown.isEmpty()&&!invalid) item { Text(stringResource(if(category!="all"||range!="all") R.string.ir_empty_filter else R.string.pen_page_no_activity),color=c.muted) }
            shown.groupBy { activityDay(it.time) }.forEach { (day,rows) ->
                item(key="date:$day") { SentriSectionHeading(logDayLabel(day)) }
                item(key="rows:$day") { SentriPanel(Modifier.fillMaxWidth()) { Column {
                    rows.forEachIndexed { i,row ->
                        var categoryHeight by remember { mutableFloatStateOf(0f) }
                        var titleHeight by remember { mutableFloatStateOf(0f) }
                        Row(Modifier.height(IntrinsicSize.Min).padding(horizontal=14.dp)) {
                            androidx.compose.foundation.Canvas(Modifier.width(18.dp).fillMaxHeight()) {
                                val x=4.dp.toPx();val y=14.dp.toPx()+categoryHeight+6.dp.toPx()+titleHeight/2f
                                drawLine(c.line,androidx.compose.ui.geometry.Offset(x,if(i==0)y else 0f),androidx.compose.ui.geometry.Offset(x,if(i==rows.lastIndex)y else size.height),1.dp.toPx())
                                drawCircle(c.muted,3.dp.toPx(),androidx.compose.ui.geometry.Offset(x,y))
                            }
                            Column(Modifier.weight(1f).padding(top=14.dp,bottom=18.dp),verticalArrangement=Arrangement.spacedBy(6.dp)) {
                                Text(stringResource(categories.firstOrNull{it.first==row.kind}?.second?:R.string.ir_notes),fontFamily=SentriType.sans,fontSize=11.sp,color=c.muted,onTextLayout={categoryHeight=it.size.height.toFloat()})
                                Text(row.title,fontFamily=SentriType.sans,fontSize=16.sp,fontWeight=androidx.compose.ui.text.font.FontWeight.Medium,color=c.ink,onTextLayout={titleHeight=it.getLineBottom(0)-it.getLineTop(0)})
                                row.detail?.takeIf{it.isNotBlank()&&it!=row.title}?.let { Text(it,fontFamily=SentriType.sans,fontSize=13.sp,color=c.muted) }
                                val stamp=listOfNotNull(row.time?.let{DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(it))},logInitials(row.author)).joinToString(" · ")
                                if(stamp.isNotBlank())Text(stamp,fontFamily=SentriType.sans,fontSize=13.sp,color=c.muted)
                            }
                        }
                    }
                } } }
            }
        }
    }
    picker?.let { kind -> val options=if(kind=="category") categories else ranges
        com.sentri.nativeapp.therapy.TreatmentChoiceSheet(stringResource(if(kind=="category") R.string.ir_all else R.string.ir_dates),
            options.map{Triple(it.first,stringResource(it.second),null)},if(kind=="category")category else range,{picker=null},{if(kind=="category")category=it else range=it;picker=null})
    }
}
