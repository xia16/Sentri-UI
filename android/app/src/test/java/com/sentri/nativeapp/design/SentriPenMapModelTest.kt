package com.sentri.nativeapp.design

import com.sentri.nativeapp.home.*
import org.junit.Assert.*
import org.junit.Test

class SentriPenMapModelTest {
    private fun pen(code: String) = PenMapPen("id:$code", code, "unit-$code", PenMapLevel.PLAIN)
    private fun run(letter: String, count: Int, size: Double? = null, start: Int = 1) =
        PenMapRun((start until start + count).map { "id:$letter$it" }, sizeCm = size)

    @Test fun tenPerGroupAndTypesNeverMix() {
        val pens = (1..23).map { pen("A$it") }
        val room = PenMapRoom(pens, PenMapLayout(listOf(PenMapLane("A", listOf(
            run("A", 13, 483.0), run("A", 10, 65.0, 14))))))
        val tiles = penMapDrawing(room, 320f, true).tiles
        assertEquals(listOf(10, 3, 10), tiles.map { it.ids.size })
        assertEquals(pens.map { it.id }, tiles.flatMap { it.ids })
        assertTrue(tiles.first().height > tiles.last().height)
    }

    @Test fun differentLaneLengthsDoNotInventEmptyPensAndMixedSizesRemoveRowAxis() {
        val room = PenMapRoom((1..3).map { pen("A$it") } + pen("B1"), PenMapLayout(listOf(
            PenMapLane("A", listOf(run("A", 1, 483.0), run("A", 2, 65.0, 2))),
            PenMapLane("B", listOf(run("B", 1, 180.0))))))
        val drawing = penMapDrawing(room, 320f, false)
        assertEquals(4, drawing.tiles.size)
        assertTrue(drawing.numbers.isEmpty())
        assertEquals(56f, drawing.tiles[1].height, .01f)
        assertEquals(94.08f, drawing.tiles.first().height, .01f)
        assertTrue(drawing.tiles.last().height in 56f..94.08f)
    }

    @Test fun crossRowsAndApartKeepIdentityAndMirrorFromRight() {
        val pens = listOf(pen("A1"), pen("B1")) + (1..5).map { pen("C$it") } + pen("D1")
        val room = PenMapRoom(pens, PenMapLayout(listOf(PenMapLane("A", listOf(run("A", 1))),
            PenMapLane("B", listOf(run("B", 1)))), rows = listOf(PenMapCrossRow("C", true, listOf(run("C", 5)))),
            apart = listOf(PenMapApart("id:D1", "D", 1)), aSide = PenMapSide.RIGHT,
            entranceAt = PenMapSide.LEFT, backDoorAt = PenMapSide.RIGHT))
        val drawing = penMapDrawing(room, 320f, false)
        assertEquals(listOf("D", "B", "A"), drawing.columns.map { it.label })
        val byId = drawing.tiles.associateBy { it.ids.single() }
        assertTrue(byId.getValue("id:C1").x > byId.getValue("id:C3").x)
        assertTrue(byId.getValue("id:C5").y < byId.getValue("id:A1").y)
        assertEquals(byId.getValue("id:A1").y, byId.getValue("id:D1").y)
        assertEquals(pens.map { it.id }.toSet(), byId.keys)
    }

    @Test fun wideMapNeverShrinksBelowGloveTarget() {
        val pens = ('A'..'H').map { pen("${it}1") }
        val room = PenMapRoom(pens, PenMapLayout(('A'..'H').map { PenMapLane(it.toString(), listOf(run(it.toString(), 1))) }))
        val drawing = penMapDrawing(room, 280f, false)
        assertTrue(drawing.width > 280f)
        assertTrue(drawing.tiles.all { it.width >= 56 && it.height >= 56 })
    }

    @Test fun registryRetainsIdsRoutesAndEmptyPenAccessWithoutInventingLanes() {
        val roster = HomeUnitPenRoster("unit", 1, 0, listOf(HomePenCount("zone-unit-01", 1, 1)), listOf(
            HomeRegisteredPen(42, "zone-unit-01", 1), HomeRegisteredPen(43, "zone-unit-02", 2)))
        val room = roster.penMapRoom(mapOf("zone-unit-01" to PenMapLevel.NEEDS_YOU), emptyPensEnterable = true)
        assertNull(room.layout)
        assertEquals("registered:42", room.pens.first().id)
        assertEquals("zone-unit-01", room.pens.first().destination)
        assertEquals("01", room.pens.first().code)
        assertTrue(room.pens.last().enabled)
        assertFalse(roster.penMapRoom(emptyMap()).pens.first().enabled)
        val renamed = roster.copy(pens = listOf(HomePenCount("unit-renamed", 1, 1)), registeredPens =
            listOf(HomeRegisteredPen(42, "unit-renamed", 1), HomeRegisteredPen(43, "zone-unit-02", 2)))
        assertEquals(room.pens.first().id, renamed.penMapRoom(emptyMap()).pens.first().id)
    }

    @Test fun sparseNumberingAndStaleLayoutFallBackWithoutLosingAnimals() {
        val roster = HomeUnitPenRoster("unit", 2, 0, listOf(HomePenCount("U-A1", 1, 1), HomePenCount("U-A3", 3, 1)))
        val room = roster.penMapRoom(mapOf("U-A3" to PenMapLevel.PLAIN), extraCodes = listOf("U-A8"),
            publishedLayout = PenMapLayout(listOf(PenMapLane("X", listOf(PenMapRun(listOf("missing")))))))
        assertNull(room.layout)
        assertEquals(listOf("U-A1", "U-A3", "U-A8"), room.pens.map { it.destination })
        assertEquals(3, penMapDrawing(room, 320f, false).tiles.size)
        assertNull(roster.penMapRoom(emptyMap()).layout)
    }

    @Test fun existingServerRowsAndGroupsWorkWithoutDecodingLocationStrings() {
        val registered = (1..13).flatMap { number -> listOf("A", "B").mapIndexed { row, letter ->
            HomeRegisteredPen(row * 100 + number, "zone-unit-$letter-$number", number,
                "row-$letter", "zone-unit-$letter", letter, "$letter-${if (number <= 5) 1 else 2}", 10)
        } }
        val roster = HomeUnitPenRoster("unit", 0, 0, emptyList(), registered)
        val room = roster.penMapRoom(emptyMap())
        assertEquals(listOf("A", "B"), room.layout!!.lanes.map { it.letter })
        assertEquals(listOf(5, 8), room.layout!!.lanes.first().runs.map { it.ids.size })
        assertEquals("A1", room.pens.first().code)
        assertEquals("zone-unit-A-1", room.pens.first().destination)
        assertNull(room.layout!!.entranceAt)
        assertEquals(listOf(5, 8, 5, 8), penMapDrawing(room, 320f, true).tiles.map { it.ids.size })
    }
}
