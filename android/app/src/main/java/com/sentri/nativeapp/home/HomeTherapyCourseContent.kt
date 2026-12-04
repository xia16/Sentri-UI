package com.sentri.nativeapp.home

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.therapy.TherapyRow

@Composable internal fun HomeTherapyCourseContent(row: TherapyRow, scope: String) {
    val zh = LocalConfiguration.current.locales[0].language == "zh"
    Text(row.medication?.let { if (zh) it.chinese else it.english }.orEmpty(), fontFamily = SentriType.sans,
        fontSize = 18.sp, fontWeight = FontWeight.SemiBold, color = SentriTheme.colors.ink)
    row.treatment?.let { Text(if (zh) it.chinese else it.english, color = SentriTheme.colors.muted) }
    Text("${row.dosage.stripTrailingZeros().toPlainString()} ${row.unit}", color = SentriTheme.colors.ink)
    val targets = row.tasks.filter { it.pig?.locationCode?.startsWith(scope) == true }
    targets.groupBy { it.times }.toSortedMap().forEach { (times, records) ->
        Spacer(Modifier.height(12.dp))
        SentriSectionHeading(stringResource(R.string.home_revision_administration, times, row.times))
        SentriPanel(Modifier.fillMaxWidth()) { Column { records.forEachIndexed { index, record ->
            if (index > 0) HomeHairline()
            SentriRow(record.pig?.earTag ?: record.pig?.earNotch ?: record.targetId,
                record.pig?.locationCode, null, onClick = null, trailing = stringResource(when(record.status) {
                    "Done" -> R.string.home_revision_recorded; "Skipped" -> R.string.home_revision_skipped
                    else -> R.string.home_revision_waiting
                }))
        } } }
    }
}
