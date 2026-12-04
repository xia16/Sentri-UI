package com.sentri.nativeapp.home

import com.sentri.nativeapp.network.FarmTimezone
import java.text.SimpleDateFormat
import java.util.*

internal data class HomeScheduleDay(val key: String, val millis: Long, val weekday: String, val number: String, val today: Boolean, val past: Boolean)
internal data class HomeScheduleWeek(val offset: Int, val weekNumber: Int, val previousWeek: Int, val nextWeek: Int,
    val label: String, val todayKey: String, val days: List<HomeScheduleDay>)
internal data class HomeScheduleRow(val card: HomeCardDisplay, val label: String, val cells: List<String>)
internal data class HomeScheduleLine(val key: String, val title: String = "", val category: String? = null,
    val row: HomeScheduleRow? = null)
internal data class HomeScheduleBoard(val week: HomeScheduleWeek, val filter: String, val lines: List<HomeScheduleLine>)

internal fun scheduleWeek(now: Long, timezone: String?, offset: Int, locale: Locale): HomeScheduleWeek {
    val zone = FarmTimezone.zone(timezone) ?: TimeZone.getDefault()
    fun calendar(at: Long) = Calendar.getInstance(zone, locale).apply {
        firstDayOfWeek = Calendar.MONDAY; minimalDaysInFirstWeek = 4; timeInMillis = at
    }
    val monday = calendar(now).apply {
        set(Calendar.HOUR_OF_DAY, 12); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
        add(Calendar.DAY_OF_MONTH, -((get(Calendar.DAY_OF_WEEK) + 5) % 7) + offset * 7)
    }
    val key = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply { timeZone = zone }
    val weekday = SimpleDateFormat("EEE", locale).apply { timeZone = zone }
    val today = key.format(Date(now))
    val days = (0..6).map { index ->
        val c = (monday.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, index) }
        val date = key.format(c.time)
        HomeScheduleDay(date, c.timeInMillis, weekday.format(c.time), c.get(Calendar.DAY_OF_MONTH).toString(), date == today, date < today)
    }
    val end = calendar(days.last().millis)
    val sameMonth = monday.get(Calendar.MONTH) == end.get(Calendar.MONTH) && monday.get(Calendar.YEAR) == end.get(Calendar.YEAR)
    val monthDate = SimpleDateFormat(if (locale.language == "zh") "M月d日" else "d MMM", locale).apply { timeZone = zone }
    val label = if (sameMonth && locale.language != "zh") "${days.first().number} – ${monthDate.format(end.time)}"
        else "${monthDate.format(monday.time)} – ${monthDate.format(end.time)}"
    val previous = (monday.clone() as Calendar).apply { add(Calendar.WEEK_OF_YEAR, -1) }.get(Calendar.WEEK_OF_YEAR)
    val next = (monday.clone() as Calendar).apply { add(Calendar.WEEK_OF_YEAR, 1) }.get(Calendar.WEEK_OF_YEAR)
    return HomeScheduleWeek(offset, monday.get(Calendar.WEEK_OF_YEAR), previous, next, label, today, days)
}

/** No formatting, parsing or grouping is performed by a cell's composition. */
internal fun prepareScheduleBoard(cards: List<HomeCardDisplay>, week: HomeScheduleWeek, filter: String,
    timezone: String?, checkCancelled: () -> Unit = {}): HomeScheduleBoard {
    val zone = FarmTimezone.zone(timezone) ?: TimeZone.getDefault()
    val format = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply { timeZone = zone }
    val rows = cards.filter { filter == "all" || it.category == filter }.mapNotNull { card ->
        checkCancelled()
        val startMillis = homeMillis(card.startAt)
        val start = startMillis?.let { format.format(Date(it)) }
        val hasDay = week.days.any { it.key in card.daily || it.key in card.scheduleCells }
        if (!hasDay && start != null && start > week.days.last().key) return@mapNotNull null
        val cells = week.days.map { day ->
            val counts = card.daily[day.key]
            // A plan duration or overdue status is not a daily count. Unknown days stay empty.
            val supplied = card.scheduleCells[day.key]?.takeIf { it.firstOrNull() in listOf('d', 'o', 'p') }
                ?.drop(1)?.toIntOrNull()
            val count = supplied ?: counts?.let { if (day.past) it.first else it.second }
            when {
                count == null || count < 0 -> ""
                day.past -> "d$count"
                day.today -> "o$count"
                else -> "p$count"
            }
        }
        val label = card.scheduleLabel.ifBlank {
            if (card.category == "production") card.context else card.context.take(4)
        }
        HomeScheduleRow(card, label, cells)
    }
    val lines = buildList {
        HOME_TASK_SECTIONS.forEach { category ->
            val group = rows.filter { it.card.category == category }
            if (group.isEmpty()) return@forEach
            if (filter == "all") add(HomeScheduleLine("band:$category", category = category))
            group.groupBy { it.card.title }.forEach { (title, items) ->
                add(HomeScheduleLine("type:$category:$title", title = title))
                items.forEach { row -> add(HomeScheduleLine(row.card.key, row = row)) }
            }
        }
    }
    return HomeScheduleBoard(week, filter, lines)
}

internal fun scheduleCompact(value: String): String {
    val n = value.toIntOrNull() ?: return value
    if (n < 1000) return value
    return if (n % 1000 < 100) "${n / 1000}k" else "${n / 1000}.${n % 1000 / 100}k"
}
