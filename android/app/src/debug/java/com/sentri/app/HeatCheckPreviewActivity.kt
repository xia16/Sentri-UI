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
import com.sentri.heatcheck.data.HeatCheckRepository
import com.sentri.heatcheck.examples.ExampleActions
import com.sentri.heatcheck.examples.ExampleHeatCheckApi
import com.sentri.heatcheck.examples.ExampleScanner
import com.sentri.heatcheck.examples.MemoryHeatCheckStore

class HeatCheckPreviewActivity : ComponentActivity() {
    private val heatCheck by viewModels<HeatCheckViewModel> {
        viewModelFactory {
            initializer {
                val api = ExampleHeatCheckApi(application.assets).apply { left = intent.getIntExtra("left", -1) }
                val repository = HeatCheckRepository("example-task", api, MemoryHeatCheckStore(), worker = { "example-worker" })
                HeatCheckViewModel(repository, intent.getStringExtra("room"))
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
