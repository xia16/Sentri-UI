package com.sentri.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.sentri.design.SentriTheme
import com.sentri.heatcheck.HeatCheckDoors
import com.sentri.heatcheck.HeatCheckRoute
import com.sentri.heatcheck.HeatCheckViewModel
import com.sentri.heatcheck.examples.ExampleActions
import com.sentri.heatcheck.examples.ExampleHeatCheckApi
import com.sentri.heatcheck.examples.ExampleScanner
import com.sentri.home.examples.ExampleFarm
import com.sentri.home.ui.HomeScreen

/** Opens Home. Started with a "room" (the heat check's test scripts do), it opens the heat check instead. */
class MainActivity : ComponentActivity() {
    private val heatCheck by viewModels<HeatCheckViewModel> {
        viewModelFactory {
            initializer {
                val connections = (application as SentriApp).connections
                (connections.heatCheckApi as? ExampleHeatCheckApi)?.left = intent.getIntExtra("left", -1)
                HeatCheckViewModel(connections.heatCheck("example-task"), intent.getStringExtra("room"))
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val leave = { moveTaskToBack(true); Unit }
        val doors = HeatCheckDoors(
            leave = leave,
            finish = leave,
            actions = { sow, onClose -> ExampleActions(sow, onClose) },
            scanner = { check, onClose, onScan -> ExampleScanner(check, onClose, onScan) },
        )
        val heatCheckFirst = intent.hasExtra("room")
        setContent {
            SentriTheme {
                // waiting for the day's plan from the scheduler: the example farm stands in
                if (heatCheckFirst) HeatCheckRoute(heatCheck, doors) else HomeScreen(ExampleFarm.day())
            }
        }
    }
}
