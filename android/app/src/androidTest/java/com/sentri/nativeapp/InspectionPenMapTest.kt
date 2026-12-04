package com.sentri.nativeapp

import androidx.compose.material3.Text
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class InspectionPenMapTest {
    @get:Rule val compose = createComposeRule()
    @Test fun mapHasEntranceAxesCodeOnlyTilesAndKeepsEmptyPenEntry() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val registered = (1..6).flatMap { row -> ('A'..'D').map { lane -> "$lane$row" } }
            .mapIndexed { index, name -> HomeRegisteredPen(index, "U-$name", index + 1) }
        val counts = listOf("C1", "C2", "D4").map { name ->
            val pen = registered.single { it.code == "U-$name" }; HomePenCount(pen.code!!, pen.number, 1)
        }
        val roster = HomeUnitPenRoster("u", 3, 0, counts, registered)
        val plain = PigProfileFixture.pig.copy(health = PigProfileFixture.pig.health!!.copy(triage = "Normal"))
        val urgent = plain.copy(id = "urgent", health = plain.health!!.copy(triage = "Emergency"))
        val shown = mapOf("U-C1" to listOf(plain), "U-C2" to listOf(urgent), "U-D4" to listOf(plain.copy(id = "d4")))
        var chosen: String? = null
        compose.setContent { SentriAppTheme {
            InspectionPenMapSheet(CachedResult(roster, DataSource.NETWORK, 1), false, false, shown,
                false, emptyMap(), "U-C1", {}, {}, { chosen = it }) { Text(it.earTag.orEmpty()) }
        } }
        // With no surveyed door, the component centers the orientation label.
        compose.onNodeWithText(context.getString(R.string.pen_map_entrance)).assertIsDisplayed()
        listOf("A", "B", "C", "D", "A1", "C2").forEach { compose.onNodeWithText(it).assertIsDisplayed() }
        compose.onNodeWithText("D6").assertExists()
        compose.onNodeWithText(context.getString(R.string.pen_map_needs_one, 1)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.inspection_pen_map_pigs, 1)).assertDoesNotExist()
        compose.onNodeWithTag("pen-map-U-A1").assertHasClickAction()
        compose.waitForIdle()
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { bitmap ->
            context.openFileOutput("inspection-pen-map.png", 0).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
        }
        compose.onNodeWithTag("pen-map-U-C2").performClick()
        compose.runOnIdle { assertEquals("U-C2", chosen) }
    }
}
