package com.sentri.heatcheck

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.design.Look
import com.sentri.design.text
import com.sentri.heatcheck.model.HeatCheck
import com.sentri.heatcheck.model.Sow
import com.sentri.heatcheck.ui.HeatCheckScreen
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.emptyFlow

/** Where the heat check leads to the rest of the app. */
class HeatCheckDoors(
    /** The worker stops for now. */
    val leave: () -> Unit,
    /** The check is over, for every room. Sows not found go on to Recount. */
    val finish: () -> Unit,
    /** Everything else you can do for a sow. */
    val actions: @Composable (sow: Sow, onClose: () -> Unit) -> Unit,
    /** Shown after a tap on Scan. Give each ear tag it reads to onScan. */
    val scanner: @Composable (check: HeatCheck, onClose: () -> Unit, onScan: (earTag: String) -> Unit) -> Unit,
    /** Ear tags from a reader in the worker's hand, which needs no tap on Scan. */
    val scans: Flow<String> = emptyFlow(),
)

/** The whole feature: show this, and the heat check runs. */
@Composable
fun HeatCheckRoute(model: HeatCheckViewModel, doors: HeatCheckDoors) {
    val ready by remember(model) { derivedStateOf { model.state != null } }
    when {
        ready -> HeatCheckScreen({ model.state!! }, model::on, doors, onFinish = {
            model.finish()
            doors.finish()
        })
        model.failed -> Failed(model::load)
        else -> Box(Modifier.fillMaxSize().background(Look.page))
    }
}

@Composable
private fun Failed(onRetry: () -> Unit) = Column(
    Modifier.fillMaxSize().background(Look.page),
    Arrangement.spacedBy(20.dp, Alignment.CenterVertically),
    Alignment.CenterHorizontally,
) {
    Text(stringResource(R.string.not_loaded), style = text(17.0, 500))
    Box(
        Modifier
            .height(56.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(Look.still)
            .clickable(onClick = onRetry)
            .padding(horizontal = 28.dp),
        Alignment.Center,
    ) { Text(stringResource(R.string.try_again), style = text(17.0, 600)) }
}
