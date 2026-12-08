package com.sentri.home.model

import com.sentri.home.examples.ExampleFarm
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CameraTest {
    private val farm = ExampleFarm.farm
    private val win = Window(390f, 150f, 563f)

    @Test fun framedRoomsAreAlwaysTappable() {
        val v = Zoom.frame(listOf("F4", "Q1").map { farm.room(it).box }, win, farm)
        assertTrue(farm.smallestSide * v.scale >= Zoom.FINGER - .01f)
    }

    @Test fun roomsThatFitAreAllFramed() {
        val boxes = listOf("S1", "G1", "G2").map { farm.room(it).box }
        val v = Zoom.frame(boxes, win, farm)
        boxes.forEach { assertTrue(Zoom.inView(it, v, win)) }
        assertFalse(Zoom.isFarmView(v, farm))
    }

    @Test fun roomsTooFarApartFrameTheFirst() {
        val boxes = listOf("F4", "Q1").map { farm.room(it).box }
        val v = Zoom.frame(boxes, win, farm)
        assertTrue(Zoom.inView(boxes[0], v, win))
        assertFalse(Zoom.inView(boxes[1], v, win))
    }

    @Test fun theFarmViewFitsTheWholeFarm() {
        val v = Zoom.farmView(farm, win)
        assertTrue(Zoom.isFarmView(v, farm))
        farm.buildings.forEach { assertTrue(it.name, Zoom.inView(it.box, v, win)) }
        assertTrue(farm.smallestSide * v.scale >= Zoom.FARM_ROOM - .01f)
    }

    @Test fun pinchingStopsAtTheLimits() {
        val v = Zoom.centre(400f, 300f, 1f, win)
        assertEquals(Zoom.furthest(farm, win), Zoom.pinch(v, .01f, 200f, 300f, farm, win).scale, .001f)
        assertEquals(Zoom.CLOSEST, Zoom.pinch(v, 100f, 200f, 300f, farm, win).scale, .001f)
    }

    @Test fun aGlideEndsWhereItWasSent() {
        val a = Zoom.farmView(farm, win)
        val b = Zoom.frame(listOf(farm.room("G1").box), win, farm)
        val end = Zoom.between(a, b, 1f, win)
        assertEquals(b.scale, end.scale, .001f)
        assertEquals(b.x, end.x, .01f)
        assertEquals(b.y, end.y, .01f)
    }
}
