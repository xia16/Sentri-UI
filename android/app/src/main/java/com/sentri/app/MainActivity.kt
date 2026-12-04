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

/** Opens the heat check at once: it is the only feature here so far. */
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
        setContent { SentriTheme { HeatCheckRoute(heatCheck, doors) } }
    }
}
