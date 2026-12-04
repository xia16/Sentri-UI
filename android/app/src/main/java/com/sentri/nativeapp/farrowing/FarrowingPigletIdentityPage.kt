package com.sentri.nativeapp.farrowing

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.production.IdentityPiglet
import com.sentri.nativeapp.production.PigletSex
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable internal fun FarrowingPigletIdentityPage(row: FarrowingRoomRow, original: IdentityPiglet?,
    model: FarrowingTaskViewModel, onBack: () -> Unit, onSaved: () -> Unit) {
    val c = SentriTheme.colors
    var tag by remember(original) { mutableStateOf(original?.earTag.orEmpty()) }
    var notch by remember(original) { mutableStateOf(original?.earNotch.orEmpty()) }
    var sex by remember(original) { mutableStateOf(original?.sex) }
    var weight by remember(original) { mutableStateOf(original?.birthWeight?.toPlainString().orEmpty()) }
    var chooseSex by remember { mutableStateOf(false) }
    var scanning by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val kilograms = weight.trim().replace(',', '.').toBigDecimalOrNull()
    val weightValid = weight.isBlank() || kilograms != null && kilograms.signum() >= 0
    val complete = weightValid && (tag.isNotBlank() || notch.isNotBlank() || sex != null || kilograms != null)
    val close = { if (!saving) onBack() }
    BackHandler(saving) { }
    Column(Modifier.fillMaxSize().background(c.background).safeDrawingPadding().imePadding().testTag("farrowing-identity")) {
        Box(Modifier.weight(1f)) {
            SentriDetailPage(stringResource(if (original == null) R.string.fr_identity_add else R.string.fr_identity_title),
                stringResource(R.string.fr_back), close) {
                Text(farrowingCode(row), fontFamily = SentriType.mono, fontSize = 14.sp, color = c.muted)
                if (scanning) FarrowingRosterScanner({ scanning = false }, R.string.fr_scan_unverified) { code ->
                    tag = code
                    scanning = false
                    true
                }
                SentriField(tag, { tag = it; failed = false }, stringResource(R.string.ph_tag),
                    Modifier.testTag("farrowing-identity-tag"), enabled = !saving)
                SentriButton(stringResource(R.string.fr_identity_scan), { scanning = !scanning },
                    Modifier.fillMaxWidth(), primary = false, leadingIcon = "scan", enabled = !saving)
                SentriField(notch, { notch = it; failed = false }, stringResource(R.string.ph_notch),
                    Modifier.testTag("farrowing-identity-notch"), enabled = !saving)
                SentriPickerField(stringResource(R.string.ph_sex), stringResource(when (sex) {
                    PigletSex.FEMALE -> R.string.ph_female
                    PigletSex.MALE -> R.string.ph_male
                    null -> R.string.ph_not_recorded
                }), { if (!saving) chooseSex = true })
                SentriField(weight, { weight = it; failed = false }, stringResource(R.string.ph_birth_weight),
                    Modifier.testTag("farrowing-identity-weight"), enabled = !saving, unit = "kg",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    error = if (weightValid) null else stringResource(R.string.fr_identity_weight_error))
                Text(stringResource(R.string.fr_identity_partial), color = c.muted, fontSize = 13.sp)
                if (failed) Text(stringResource(R.string.fr_identity_error), color = c.red, fontSize = 13.sp)
            }
        }
        HorizontalDivider(color = c.rule)
        Box(Modifier.fillMaxWidth().background(c.paper).padding(horizontal = 18.dp, vertical = 12.dp)) {
            SentriButton(stringResource(R.string.fr_identity_save), {
                if (!saving && complete) scope.launch {
                    saving = true
                    failed = false
                    try {
                        model.saveIdentity(row, original?.sequence, tag.trim().takeIf(String::isNotEmpty),
                            notch.trim().takeIf(String::isNotEmpty), sex, kilograms)
                        onSaved()
                    } catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { failed = true }
                    finally { saving = false }
                }
            }, Modifier.fillMaxWidth(), enabled = complete && !saving)
        }
    }
    if (chooseSex) SentriSheet(stringResource(R.string.ph_sex), stringResource(R.string.fr_back),
        stringResource(R.string.home_close), { chooseSex = false }, centeredTitle = true) {
        SentriPanel { Column {
            val options = listOf(null) + PigletSex.entries
            options.forEachIndexed { index, option ->
                if (index > 0) HorizontalDivider(color = c.rule)
                SentriRow(stringResource(when (option) {
                    PigletSex.FEMALE -> R.string.ph_female
                    PigletSex.MALE -> R.string.ph_male
                    null -> R.string.ph_not_recorded
                }), null, null, { sex = option; chooseSex = false; failed = false }, selected = sex == option)
            }
        } }
    }
}

@Composable internal fun FarrowingPendingIdentityPage(saved: PendingFarrowingIdentity, model: FarrowingTaskViewModel,
    onBack: () -> Unit, onWithdrawn: () -> Unit) {
    val c = SentriTheme.colors
    var saving by remember { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    SentriSheet(stringResource(R.string.fr_identity_title), stringResource(R.string.fr_back),
        stringResource(R.string.home_close), onBack, centeredTitle = true, dismissEnabled = !saving,
        footerContent = { dismiss ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                SentriButton(stringResource(R.string.fr_back), dismiss, Modifier.weight(1f), primary = false,
                    enabled = !saving, leadingIcon = "back")
                SentriButton(stringResource(R.string.fr_disposition_withdraw), {
                    if (!saving) scope.launch {
                        saving = true
                        failed = false
                        try { model.withdrawIdentity(saved); onWithdrawn() }
                        catch (cancelled: CancellationException) { throw cancelled }
                        catch (_: Exception) { failed = true }
                        finally { saving = false }
                    }
                }, Modifier.weight(2f), enabled = !saving)
            }
        }) {
        val input = saved.input
        SentriPanel { Column {
            input.earTag?.let { SentriRow(stringResource(R.string.ph_tag), it, "tag", null) }
            input.earNotch?.let { SentriRow(stringResource(R.string.ph_notch), it, "tag", null) }
            input.sex?.let { SentriRow(stringResource(R.string.ph_sex), stringResource(
                if (it == PigletSex.FEMALE) R.string.ph_female else R.string.ph_male), null, null) }
            input.birthWeight?.let { SentriRow(stringResource(R.string.ph_birth_weight), "${it.toPlainString()} kg", null, null) }
        } }
        if (failed) Text(stringResource(R.string.fr_identity_error), color = c.red, fontSize = 13.sp)
    }
}
