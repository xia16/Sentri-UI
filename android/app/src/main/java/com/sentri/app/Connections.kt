package com.sentri.app

import android.content.Context
import com.sentri.heatcheck.data.HeatCheckApi
import com.sentri.heatcheck.data.HeatCheckRepository
import com.sentri.heatcheck.data.HeatCheckStore
import com.sentri.heatcheck.examples.ExampleHeatCheckApi
import com.sentri.heatcheck.examples.MemoryHeatCheckStore

/** Everything the features get from outside the phone's screen. Put the real ones in here, one by one. */
class Connections(context: Context) {
    // waiting for the API
    val heatCheckApi: HeatCheckApi = ExampleHeatCheckApi(context.assets)
    // waiting for the app's database
    private val heatCheckStore: HeatCheckStore = MemoryHeatCheckStore()
    // waiting for sign-in
    private val worker = { "example-worker" }

    fun heatCheck(task: String) = HeatCheckRepository(task, heatCheckApi, heatCheckStore, worker)
}
