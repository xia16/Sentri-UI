package com.sentri.nativeapp

import androidx.compose.runtime.*
import androidx.compose.material3.Text
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.pigs.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class HomeCachedPresentationTest {
    @get:Rule val compose = createComposeRule()
    @Test fun returningToUnitKeepsItsCardsBeforeRefreshOrProjectionCompletes() {
        val units = listOf("7", "8").map { id -> FarmUnit("u$id", "farm", "单元$id", "Unit $id", "Z-A-$id", "AnimalHousing",
            "section", "A", "配种舍", "Breeding", "Z", "生产区", "Production") }
        val places = HomePlaces.from(Locations(units, emptyList()))
        val tasks = units.map { unit -> TaskCatalogFixture.metadata.copy(id = "task:${unit.id}",
            pigs = listOf(TaskCatalogFixture.metadata.pigs.first().copy(id = "pig:${unit.id}", locationCode = "${unit.locationCode}-C1"))) }
        var selected by mutableIntStateOf(0)
        var networkStamp by mutableLongStateOf(1)
        val firstPaints = mutableListOf<Pair<Int, Boolean>>()
        var previous = -1
        compose.setContent { SentriAppTheme {
            val state = HomeLiveState(cacheRestoring = true, places = CachedResult(places, DataSource.CACHE, networkStamp),
                production = CachedResult(tasks, DataSource.CACHE, networkStamp))
            val prepared = rememberHomeWorkbench(state, places.sections.first(), units[selected], 1_800_000_000_000)
            SideEffect { if (previous != selected) { firstPaints += selected to (prepared != null); previous = selected } }
            Text("${units[selected].id}:${prepared?.cards?.size ?: -1}")
        } }
        compose.waitUntil { compose.onAllNodesWithText("u7:1").fetchSemanticsNodes().isNotEmpty() }
        compose.runOnIdle { selected = 1 }
        compose.waitUntil { compose.onAllNodesWithText("u8:1").fetchSemanticsNodes().isNotEmpty() }
        compose.runOnIdle { selected = 0; networkStamp++ }
        compose.waitUntil { firstPaints.size >= 3 }
        compose.runOnIdle { assertEquals(0 to true, firstPaints.last()) }
        compose.onNodeWithText("u7:1").assertIsDisplayed()
    }
}
