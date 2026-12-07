package com.sentri.home.model

import com.sentri.home.examples.ExampleFarm
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CameraTest {
    private val farm = ExampleFarm.farm
    private val win = Window(390f, 150f, 430f)
    private val furthest = Zoom.furthest(farm)

    @Test fun theFurthestZoomKeepsEveryRoomTappable() {
        farm.rooms.forEach { assertTrue(minOf(it.box.w, it.box.h) * furthest >= Zoom.FINGER - .01f) }
    }

    @Test fun roomsThatFitAreAllFramed() {
        val boxes = listOf("S1", "G1", "G2").map { farm.room(it).box }
        val v = Zoom.frame(boxes, win, furthest)
        boxes.forEach { assertTrue(Zoom.inView(it, v, win)) }
        assertTrue(v.scale >= furthest)
    }

    @Test fun roomsTooFarApartFrameTheFirstAtTheFurthestZoom() {
        val boxes = listOf("F4", "Q1").map { farm.room(it).box }
        val v = Zoom.frame(boxes, win, furthest)
        assertEquals(furthest, v.scale, .001f)
        assertTrue(Zoom.inView(boxes[0], v, win))
        assertFalse(Zoom.inView(boxes[1], v, win))
    }

    @Test fun pinchingStopsAtTheLimits() {
        val v = Zoom.centre(400f, 300f, 1f, win)
        assertEquals(furthest, Zoom.pinch(v, .01f, 200f, 300f, furthest).scale, .001f)
        assertEquals(Zoom.CLOSEST, Zoom.pinch(v, 100f, 200f, 300f, furthest).scale, .001f)
    }
}
