package com.sentri.nativeapp.therapy

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*

/** One row per method, then its distinct routes. A pick always returns an existing treatment ID. */
@Composable internal fun TreatmentMethodPicker(methods: List<TherapyTreatment>, selected: String?,
    onDismiss: () -> Unit, onPick: (String) -> Unit) {
    val chinese = LocalConfiguration.current.locales[0].language == "zh"
    val groups = remember(methods) { treatmentMethodGroups(methods) }
    var level by remember { mutableStateOf<List<String>?>(null) }
    val group = groups.firstOrNull { it.key == level }
    var pending by remember { mutableStateOf<String?>(null) }
    var dismiss by remember { mutableStateOf<(() -> Unit)?>(null) }
    fun pick(choice: TreatmentMethodChoice) { pending = choice.selectedId(selected); dismiss?.invoke() }
    SentriSheet(group?.method?.methodLabel(chinese) ?: stringResource(R.string.treatment_draft_method),
        stringResource(R.string.home_back), stringResource(R.string.home_close),
        onDismiss = { pending?.let(onPick) ?: onDismiss() }, onClose = onDismiss, centeredTitle = true,
        footerContent = { close ->
            SideEffect { dismiss = close }
            SentriButton(stringResource(R.string.home_back), { if (group != null) level = null else close() },
                Modifier.fillMaxWidth(), primary = false, leadingIcon = "back")
        }) {
        if (groups.isEmpty()) Text(stringResource(R.string.hu_no_options), fontFamily = SentriType.sans, color = SentriTheme.colors.muted)
        else SentriPanel(Modifier.fillMaxWidth().testTag(if (group == null) "treatment-method-groups" else "treatment-method-options")) {
            Column {
                if (group == null) groups.forEachIndexed { index, item ->
                    val direct = item.choices.singleOrNull()
                    SentriRow(item.method.methodLabel(chinese), null, null,
                        { if (direct == null) level = item.key else pick(direct) },
                        selected = direct?.let { selected in it.sourceIds })
                    if (direct == null && index < groups.lastIndex)
                        HorizontalDivider(color = SentriTheme.colors.line, thickness = .5.dp)
                } else group.choices.forEach { choice ->
                    SentriRow(choice.method.methodLabel(chinese, detail = true), null, null, { pick(choice) },
                        selected = selected in choice.sourceIds)
                }
            }
        }
    }
}
