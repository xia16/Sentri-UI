package com.sentri.home.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.sentri.design.Ico
import com.sentri.design.Icon
import com.sentri.design.text
import com.sentri.home.model.Day
import com.sentri.home.model.Person
import com.sentri.home.model.Room

/** The people working in a building other than you, each once. */
internal fun Day.peopleIn(building: String): List<Person> = farm.roomsIn(building).mapNotNull { it.worker }.distinct()

/** The building chip: the building in the middle of the map, and who works there. Tap for the farm as a list. */
@Composable
internal fun BuildingChip(day: Day, building: String, open: Boolean, onClick: () -> Unit) = Row(
    Modifier.shadow(6.dp, RoundedCornerShape(14.dp)).clip(RoundedCornerShape(14.dp)).background(Color.White)
        .clickable(onClick = onClick).height(44.dp).padding(start = 14.dp, end = 10.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    Text(building, style = text(15.0, 600))
    Spacer(Modifier.width(8.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) { day.peopleIn(building).forEach { Face(it, 22.dp) } }
    Spacer(Modifier.width(6.dp))
    Icon(if (open) Ico.Up else Ico.Down, 16.dp, Hue.quiet, 2.2f)
}

/**
 * The farm as a nested list: the building you are looking at, open, its rooms as tiles grouped by kind, each
 * with the face of whoever works it; the other buildings closed to one line. Tap a room to go to it.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun BuildingList(day: Day, open: String, top: Dp, onBuilding: (String) -> Unit, onRoom: (String) -> Unit, onClose: () -> Unit) {
    Box(Modifier.fillMaxWidth().heightIn(min = 2000.dp).background(Color(0x2E20291F)).clickable(onClick = onClose))
    Column(
        Modifier.padding(start = 12.dp, end = 12.dp).offset(y = top).fillMaxWidth().heightIn(max = 560.dp)
            .shadow(14.dp, RoundedCornerShape(20.dp)).clip(RoundedCornerShape(20.dp)).background(Color.White)
            .verticalScroll(rememberScrollState()).padding(start = 16.dp, end = 16.dp, top = 14.dp, bottom = 6.dp),
    ) {
        Row(Modifier.height(30.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(open, Modifier.weight(1f), style = text(17.0, 600))
            Icon(Ico.Tick, 18.dp, Hue.doneInk, 2.6f)
        }
        val b = day.farm.buildings.first { it.name == open }
        b.groups.forEach { g ->
            val rooms = day.farm.roomsIn(open).filter { it.name.startsWith(g) }.sortedBy { it.name.substringAfterLast(' ').toIntOrNull() ?: 0 }
            Text(g, Modifier.padding(top = 12.dp, bottom = 8.dp), style = text(13.0, 500, Hue.quiet))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                rooms.forEach { RoomKey(day, it) { onRoom(it.id) } }
            }
        }
        day.farm.buildings.filter { it.name != open }.forEach { o ->
            Box(Modifier.padding(top = 14.dp).fillMaxWidth().height(1.dp).background(Hue.line))
            Row(
                Modifier.fillMaxWidth().clickable { onBuilding(o.name) }.height(52.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(o.name, Modifier.weight(1f), style = text(16.0, 500))
                val mine = day.farm.roomsIn(o.name).filter { it.mine }.joinToString(", ") { it.code }
                if (mine.isNotEmpty()) Text(mine, style = text(13.5, 500, Hue.quiet))
                Spacer(Modifier.width(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) { day.peopleIn(o.name).forEach { Face(it, 22.dp) } }
                Spacer(Modifier.width(6.dp))
                Icon(Ico.Right, 16.dp, Hue.muted)
            }
        }
    }
}

/** A room in the list: its code on its colour; the next step's rooms ringed; someone else's face on the corner. */
@Composable
private fun RoomKey(day: Day, r: Room, onClick: () -> Unit) = Box {
    val t = if (r.mine) r.kind.tint() else Other
    val next = day.next?.rooms?.contains(r.id) == true
    Box(
        Modifier.size(50.dp).clip(RoundedCornerShape(12.dp)).background(t.fill)
            .then(if (next) Modifier.border(2.5.dp, Hue.blue, RoundedCornerShape(12.dp)) else Modifier)
            .clickable(onClick = onClick),
        Alignment.Center,
    ) { Text(r.code, style = text(if (r.code.length > 2) 12.5 else 14.0, if (r.mine) 700 else 500, t.ink)) }
    r.worker?.let { Box(Modifier.offset(32.dp, 32.dp).border(2.dp, Color.White, RoundedCornerShape(8.dp))) { Face(it, 24.dp) } }
    if (day.roomFinished(r.id)) Box(
        Modifier.offset(34.dp, 34.dp).size(22.dp).background(Color.White, CircleShape).padding(2.dp).background(Hue.done, CircleShape),
        Alignment.Center,
    ) { Icon(Ico.Tick, 11.dp, Hue.doneInk, 3f) }
}
