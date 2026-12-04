package com.sentri.nativeapp.inspection

import java.util.GregorianCalendar
import java.util.TimeZone
import java.util.Date
import java.text.DateFormat
import java.text.SimpleDateFormat
import java.util.Locale

/** Calendar days supported on API 24; independent of DST for range/age arithmetic. */
internal data class RecordDay(val value:Long):Comparable<RecordDay> {
    override fun compareTo(other:RecordDay)=value.compareTo(other.value)
    fun isBefore(other:RecordDay)=this<other
    fun isAfter(other:RecordDay)=this>other
    fun minusDays(days:Long)=RecordDay(value-days)
    fun label():String=DateFormat.getDateInstance(DateFormat.MEDIUM).apply{timeZone=TimeZone.getTimeZone("UTC")}.format(Date(value*86400000L))
    companion object {
        private val datePattern = Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}")
        private val parsedDates = object : LinkedHashMap<String, RecordDay>(128, .75f, true) {
            override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, RecordDay>?) = size > 512
        }
        fun today()=fromMillis(System.currentTimeMillis())
        fun fromMillis(time:Long):RecordDay {
            // A local calendar day is the UTC epoch day after applying the offset at this
            // instant. Avoid constructing two Calendars for every pig's age/stage label.
            val dayMillis = 86_400_000L
            val offset = TimeZone.getDefault().getOffset(time)
            return RecordDay(Math.floorDiv(time, dayMillis) +
                Math.floorDiv(Math.floorMod(time, dayMillis) + offset, dayMillis))
        }
        fun of(year:Int,month:Int,day:Int):RecordDay {
            val c=GregorianCalendar(TimeZone.getTimeZone("UTC")).apply{isLenient=false;clear();set(year,month-1,day)}
            return RecordDay(c.timeInMillis/86400000L)
        }
        fun parse(text:String):RecordDay {
            synchronized(parsedDates) { parsedDates[text] }?.let { return it }
            require(text.matches(datePattern))
            val parts=text.split('-').map(String::toInt)
            return of(parts[0],parts[1],parts[2]).also { synchronized(parsedDates) { parsedDates[text] = it } }
        }
    }
}
