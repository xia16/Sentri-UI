package com.sentri.nativeapp.design

import androidx.compose.foundation.selection.toggleable

import android.os.Build
import android.view.WindowManager
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.core.updateTransition
import androidx.compose.animation.core.animateFloat
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R

object SentriDimens {
    val gutter = 18.dp
    val narrowGutter = 12.dp
    val panelPadding = 16.dp
    val panelRadius = 18.dp
    val insetRadius = 14.dp
    val controlRadius = 12.dp
    val segmentRadius = 10.dp
    val sheetRadius = 28.dp
    val tapMin = 48.dp
    val sectionGap = 24.dp
}

internal val LocalSentriFooter = staticCompositionLocalOf { false }

@Composable
fun SentriIcon(name: String, contentDescription: String?, modifier: Modifier = Modifier, tint: Color = SentriTheme.colors.ink) {
    val resource = SentriIcons.resolve(name) ?: return
    Icon(painterResource(resource), contentDescription = contentDescription, modifier = modifier, tint = tint)
}

@Composable
fun SentriPanel(modifier: Modifier = Modifier, background: Color = SentriTheme.colors.paper, content: @Composable () -> Unit) {
    Surface(
        modifier = modifier,
        color = background,
        shape = RoundedCornerShape(SentriDimens.panelRadius),
        border = BorderStroke(1.dp, SentriTheme.colors.line),
    ) { content() }
}

@Composable
fun SentriSectionHeading(title: String, modifier: Modifier = Modifier, meta: String? = null, icon: String? = null) {
    Row(modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        if (icon != null) {
            SentriIcon(icon, null, Modifier.size(18.dp), SentriTheme.colors.ink)
            Spacer(Modifier.width(8.dp))
        }
        Text(title, fontFamily = SentriType.sans, fontSize = 14.sp, lineHeight = 20.sp,
            fontWeight = FontWeight.SemiBold, color = SentriTheme.colors.ink, modifier = Modifier.weight(1f))
        meta?.let { Text(it, fontFamily = SentriType.mono, fontSize = 10.sp, color = SentriTheme.colors.muted) }
    }
}

@Composable
fun SentriButton(label: String, onClick: () -> Unit, modifier: Modifier = Modifier, primary: Boolean = true,
    enabled: Boolean = true, leadingIcon: String? = null, leadingIconRotation: Float = 0f,
    destructive: Boolean = false, contentPadding: androidx.compose.foundation.layout.PaddingValues = ButtonDefaults.ContentPadding,
    maxLines: Int = Int.MAX_VALUE) {
    val colors = SentriTheme.colors
    Button(
        onClick = onClick,
        modifier = modifier.defaultMinSize(minHeight = if (LocalSentriFooter.current) 56.dp else SentriDimens.tapMin),
        enabled = enabled,
        contentPadding = contentPadding,
        shape = RoundedCornerShape(SentriDimens.controlRadius),
        border = if (primary) null else BorderStroke(1.dp, if (destructive) colors.red else colors.controlBorder),
        colors = ButtonDefaults.buttonColors(
            containerColor = if (primary) { if (destructive) colors.red else colors.ink } else { if (destructive) colors.redWash else colors.paper },
            contentColor = if (primary) colors.paper else if (destructive) colors.red else colors.ink,
        ),
    ) {
        leadingIcon?.let {
            SentriIcon(it, null, Modifier.size(17.dp).rotate(leadingIconRotation), if (primary) colors.paper else colors.ink)
            Spacer(Modifier.width(8.dp))
        }
        Text(label, fontFamily = SentriType.sans, fontSize = 13.sp, fontWeight = FontWeight.Medium,
            maxLines = maxLines, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
    }
}

@Composable
fun SentriIconButton(name: String, label: String, onClick: () -> Unit, modifier: Modifier = Modifier,
    bordered: Boolean = true, enabled: Boolean = true) {
    val colors = SentriTheme.colors
    Box(
        modifier = modifier.size(SentriDimens.tapMin)
            .clip(RoundedCornerShape(SentriDimens.controlRadius))
            .then(if (bordered) Modifier.border(1.dp, if (enabled) colors.controlBorder else colors.disabledBorder,
                RoundedCornerShape(SentriDimens.controlRadius)) else Modifier)
            .then(if (!enabled) Modifier.focusable() else Modifier)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) { SentriIcon(name, label, Modifier.size(20.dp), if (enabled) colors.ink else colors.disabledInk) }
}

@Composable
fun SentriBanner(
    title: String,
    detail: String,
    icon: String,
    onClick: (() -> Unit)?,
    modifier: Modifier = Modifier,
    tone: BannerTone = BannerTone.Notice,
) {
    val colors = SentriTheme.colors
    val background = when (tone) { BannerTone.Danger -> colors.redWash; BannerTone.Notice -> colors.pendingSurface; BannerTone.Success -> colors.greenWash }
    val border = when (tone) { BannerTone.Danger -> colors.dangerBorder; BannerTone.Notice -> colors.pendingBorder; BannerTone.Success -> colors.controlBorder }
    val accent = when (tone) { BannerTone.Danger -> colors.red; BannerTone.Notice -> colors.amber; BannerTone.Success -> colors.green }
    Row(
        modifier.fillMaxWidth().defaultMinSize(minHeight = 68.dp)
            .clip(RoundedCornerShape(if (tone == BannerTone.Danger) 12.dp else SentriDimens.insetRadius))
            .background(background)
            .border(1.dp, border, RoundedCornerShape(if (tone == BannerTone.Danger) 12.dp else SentriDimens.insetRadius))
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .padding(horizontal = if (tone == BannerTone.Danger) 14.dp else 12.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(if (tone == BannerTone.Danger) 8.dp else 10.dp),
    ) {
        SentriIcon(icon, null, Modifier.size(21.dp), tint = if (tone == BannerTone.Danger) colors.ink else accent)
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(if (tone == BannerTone.Danger) 4.dp else 3.dp)) {
            Text(title, fontFamily = SentriType.sans, fontSize = if (tone == BannerTone.Danger) 16.sp else 12.sp,
                lineHeight = if (tone == BannerTone.Danger) 22.sp else 17.sp,
                fontWeight = FontWeight.SemiBold, color = if (tone == BannerTone.Danger) accent else colors.ink,
                maxLines = if (tone == BannerTone.Danger) 1 else Int.MAX_VALUE, overflow = TextOverflow.Ellipsis)
            Text(detail, fontFamily = SentriType.sans, fontSize = if (tone == BannerTone.Danger) 13.sp else 10.sp,
                lineHeight = if (tone == BannerTone.Danger) 20.sp else 15.sp, color = colors.muted)
        }
        if (onClick != null) SentriIcon("chevron", null, Modifier.size(16.dp), tint = colors.muted)
    }
}

enum class BannerTone { Notice, Success, Danger }

@Composable
fun SentriRow(
    title: String,
    detail: String?,
    icon: String?,
    onClick: (() -> Unit)?,
    modifier: Modifier = Modifier,
    selected: Boolean? = null,
    current: Boolean = false,
    trailing: String? = null,
    menuCurrent: Boolean = false,
    trailingTag: Boolean = false,
    multiSelect: Boolean = false,
    selectedCount: Int = 0,
) {
    val colors = SentriTheme.colors
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val rowFill = when {
        pressed -> Color(0xFFEAF0E2)
        else -> Color.Transparent
    }
    Box(modifier.fillMaxWidth().background(rowFill)
        .then(if (onClick != null && multiSelect) Modifier.toggleable(value = selected == true, role = Role.Checkbox,
            interactionSource = interactionSource, indication = null, onValueChange = { onClick() })
        else if (onClick != null) Modifier.clickable(interactionSource = interactionSource, indication = null, onClick = onClick) else Modifier)) {
        Row(
            Modifier.fillMaxWidth().defaultMinSize(minHeight = if (selected != null || multiSelect) 56.dp else 68.dp)
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            icon?.let {
                Box(Modifier.size(38.dp).clip(RoundedCornerShape(SentriDimens.segmentRadius))
                    .background(colors.rowIconBackground), contentAlignment = Alignment.Center) {
                    SentriIcon(it, null, Modifier.size(20.dp), colors.rowIconInk)
                }
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(title, fontFamily = SentriType.sans, fontSize = 14.sp,
                    fontWeight = if (menuCurrent || current || selected == true && !multiSelect) FontWeight.SemiBold else if (selected != null) FontWeight.Normal else FontWeight.Medium,
                    color = colors.ink)
                detail?.let { Text(it, fontFamily = SentriType.sans, fontSize = 11.sp,
                    color = colors.muted) }
            }
            trailing?.let {
                if (trailingTag) Box(Modifier.clip(RoundedCornerShape(8.dp)).background(colors.well)
                    .padding(horizontal = 8.dp, vertical = 5.dp)) {
                    Text(it, fontFamily = SentriType.sans, fontSize = 10.sp, color = colors.muted)
                } else Text(it, fontFamily = SentriType.sans, fontSize = 11.sp, color = colors.muted)
            }
            if (selectedCount > 0) {
                val description = stringResource(R.string.sentri_selected_count, selectedCount)
                Box(Modifier.clip(RoundedCornerShape(8.dp)).background(Color(0xFF258048))
                    .padding(horizontal = 6.dp, vertical = 2.dp).clearAndSetSemantics { contentDescription = description }) {
                    Text(selectedCount.toString(), fontFamily = SentriType.mono, fontSize = 11.sp, color = colors.paper)
                }
            }
            if (multiSelect) androidx.compose.material3.Checkbox(selected == true, null, Modifier.size(24.dp),
                colors = androidx.compose.material3.CheckboxDefaults.colors(checkedColor = Color(0xFF258048), checkmarkColor = colors.paper))
            else if (selected == true || current || menuCurrent || selected == null && onClick != null) {
                val checked = selected == true || current || menuCurrent
                SentriIcon(if (checked) "check" else "chevron", null,
                    Modifier.size(17.dp).testTag(if (checked) "choice-check" else "row-chevron"), if (checked) colors.ink else colors.muted)
            }
        }
        if (selected != null || multiSelect) Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(.5.dp)
            .background(colors.line).testTag("choice-divider"))
    }
}

@Composable
fun SentriSheet(title: String, backLabel: String, closeLabel: String, onDismiss: () -> Unit,
    onClose: () -> Unit = onDismiss, avoidIme: Boolean = false,
    footerContent: (@Composable (() -> Unit) -> Unit)? = null,
    headerAction: (@Composable () -> Unit)? = null, centeredTitle: Boolean = false, leadingClose: Boolean = false,
    headerContent: (@Composable () -> Unit)? = null, compactHeader: Boolean = false,
    containerColor: Color = SentriTheme.colors.background, pickerPresentation: Boolean = false, scrollBody: Boolean = true,
    onShown: (() -> Unit)? = null, dismissEnabled: Boolean = true, content: @Composable () -> Unit) {
    val colors = SentriTheme.colors
    val maxHeight = LocalConfiguration.current.screenHeightDp.dp - 56.dp
    val visible = remember { MutableTransitionState(false) }
    var closing by remember { mutableStateOf(false) }
    var closingEntireSheet by remember { mutableStateOf(false) }
    val canDismiss by rememberUpdatedState(dismissEnabled)
    val dismiss: () -> Unit = {
        if (!closing && canDismiss) {
            closing = true
            visible.targetState = false
        }
    }
    val close: () -> Unit = {
        if (!closing && canDismiss) {
            closingEntireSheet = true
            closing = true
            visible.targetState = false
        }
    }
    LaunchedEffect(closing, visible.isIdle, visible.currentState) {
        if (closing && visible.isIdle && !visible.currentState) {
            if (closingEntireSheet) onClose() else onDismiss()
        }
    }
    val latestShown by rememberUpdatedState(onShown)
    var shown by remember { mutableStateOf(false) }
    LaunchedEffect(visible.isIdle, visible.currentState, closing) {
        if (!shown && !closing && visible.isIdle && visible.currentState) {
            shown = true
            latestShown?.invoke()
        }
    }
    Dialog(onDismissRequest = dismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false,
            dismissOnClickOutside = false)) {
        // Let the native window attach before starting the short CSS-equivalent transition.
        var sheetReady by remember { mutableStateOf(false) }
        LaunchedEffect(sheetReady, closing) {
            if (sheetReady && !closing) {
                androidx.compose.runtime.withFrameNanos { }
                visible.targetState = true
            }
        }
        val view = LocalView.current
        val density = LocalDensity.current
        DisposableEffect(view, density, pickerPresentation) {
            val window = (view.parent as? DialogWindowProvider)?.window
            if (window != null) {
                window.setWindowAnimations(0) // Compose owns this transition; avoid a second platform animation.
                val hadDimFlag = window.attributes.flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND != 0
                val previousDim = window.attributes.dimAmount
                if (hadDimFlag) window.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
                val hadBlurFlag = window.attributes.flags and WindowManager.LayoutParams.FLAG_BLUR_BEHIND != 0
                val previousRadius = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) window.attributes.blurBehindRadius else 0
                // A picker overlays a retained form. That form already owns the background blur.
                if (!pickerPresentation && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val alreadyBlurred = android.view.inspector.WindowInspector.getGlobalWindowViews().any { other ->
                        val attributes = other.layoutParams as? WindowManager.LayoutParams
                        other !== window.decorView && other.isAttachedToWindow && other.windowVisibility == android.view.View.VISIBLE &&
                            attributes != null && attributes.flags and WindowManager.LayoutParams.FLAG_BLUR_BEHIND != 0
                    }
                    if (!alreadyBlurred) {
                    val params = window.attributes
                    params.blurBehindRadius = with(density) { 4.dp.roundToPx() }
                    window.attributes = params
                    window.addFlags(WindowManager.LayoutParams.FLAG_BLUR_BEHIND)
                    }
                }
                onDispose {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        val restored = window.attributes
                        restored.blurBehindRadius = previousRadius
                        window.attributes = restored
                        if (!hadBlurFlag) window.clearFlags(WindowManager.LayoutParams.FLAG_BLUR_BEHIND)
                    }
                    if (hadDimFlag) {
                        window.setDimAmount(previousDim)
                        window.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
                    }
                }
            } else onDispose { }
        }
        val motion = updateTransition(visible, label = "Sheet surface")
        val progress by motion.animateFloat(transitionSpec = { tween(SentriSheetMotion.surfaceMillis, easing = SentriSheetMotion.easing) }, label = "Sheet fraction") {
            if (it) 1f else 0f
        }
        val contentProgress by motion.animateFloat(transitionSpec = { tween(SentriSheetMotion.contentMillis, easing = SentriSheetMotion.easing) }, label = "Sheet content") {
            if (it) 1f else 0f
        }
        Box(Modifier.fillMaxSize().then(if (avoidIme) Modifier.imePadding() else Modifier)) {
            Box(Modifier.fillMaxSize()
                .drawBehind { drawRect(Color(0x4937402C).copy(alpha = 0x49 / 255f * progress)) }
                .clickable(interactionSource = remember { MutableInteractionSource() }, indication = null,
                    onClickLabel = closeLabel, onClick = close))
            val sheetSurface: @Composable () -> Unit = {
                Surface(Modifier.fillMaxWidth(), color = containerColor,
                    shape = RoundedCornerShape(topStart = SentriDimens.sheetRadius, topEnd = SentriDimens.sheetRadius),
                    shadowElevation = 14.dp) {
                    Column(Modifier.fillMaxWidth().heightIn(max = maxHeight)
                        .then(if (pickerPresentation) Modifier.height(LocalConfiguration.current.screenHeightDp.dp * .85f) else Modifier)
                        .navigationBarsPadding()) {
                        Column(Modifier.pointerInput(closing) {
                            val threshold = 72.dp.toPx()
                            var distance = 0f
                            detectVerticalDragGestures(
                                onDragStart = { distance = 0f },
                                onVerticalDrag = { change, amount ->
                                    distance = (distance + amount).coerceAtLeast(0f)
                                    change.consume()
                                },
                                onDragEnd = { if (distance >= threshold) close() },
                            )
                        }) {
                            Box(Modifier.fillMaxWidth().height(24.dp), contentAlignment = Alignment.TopCenter) {
                                Box(Modifier.padding(top = 8.dp).width(42.dp).height(4.dp)
                                    .background(colors.controlBorder, RoundedCornerShape(2.dp)))
                            }
                            if (centeredTitle && compactHeader) Box(Modifier.fillMaxWidth().padding(horizontal = 21.dp)
                                .padding(top = 2.dp, bottom = 16.dp), contentAlignment = Alignment.Center) {
                                Column(Modifier.fillMaxWidth().heightIn(min = 48.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterVertically)) {
                                    Text(title, fontFamily = SentriType.sans, fontSize = 20.sp,
                                        lineHeight = 28.sp, fontWeight = FontWeight.Medium, color = colors.ink,
                                        textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                                        modifier = Modifier.padding(horizontal = if (leadingClose || headerAction != null) 48.dp else 0.dp))
                                    if (headerContent != null) headerContent()
                                }
                                if (leadingClose) SentriIconButton("close", closeLabel, close,
                                    Modifier.align(Alignment.CenterStart), bordered = false)
                                if (headerAction != null) Box(Modifier.align(Alignment.CenterEnd)) { headerAction() }
                            } else if (centeredTitle) {
                                Box(Modifier.fillMaxWidth().heightIn(min = 48.dp).padding(horizontal = 21.dp),
                                    contentAlignment = Alignment.Center) {
                                    Text(title, fontFamily = SentriType.sans, fontSize = 20.sp,
                                        lineHeight = 28.sp, fontWeight = FontWeight.Medium, color = colors.ink,
                                        modifier = if (headerAction == null) Modifier else Modifier.padding(horizontal = 60.dp),
                                        textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                                    if (leadingClose) SentriIconButton("close", closeLabel, close,
                                        Modifier.align(Alignment.CenterStart), bordered = false)
                                    if (headerAction != null) Box(Modifier.align(Alignment.CenterEnd)) { headerAction() }
                                }
                                if (headerContent != null) Box(Modifier.fillMaxWidth().padding(horizontal = 21.dp, vertical = 8.dp)) {
                                    headerContent()
                                }
                            } else {
                                Row(Modifier.fillMaxWidth().padding(start = 21.dp, end = 16.dp, bottom = 13.dp),
                                    verticalAlignment = Alignment.CenterVertically) {
                                    Text(title, Modifier.weight(1f), fontFamily = SentriType.sans, fontSize = 20.sp,
                                        lineHeight = 28.sp, fontWeight = FontWeight.Medium, color = colors.ink)
                                    if (headerAction != null) headerAction()
                                    else SentriIconButton("close", closeLabel, close, bordered = false)
                                }
                                if (headerContent != null) Box(Modifier.fillMaxWidth().padding(horizontal = 21.dp, vertical = 8.dp)) {
                                    headerContent()
                                }
                            }
                        }
                        Box(Modifier.fillMaxWidth().height(1.dp).background(colors.line))
                        Column(Modifier.fillMaxWidth().weight(1f, fill = pickerPresentation)
                            .graphicsLayer {
                                alpha = .65f + .35f * contentProgress
                                translationX = SentriSheetMotion.contentTravelDp.dp.toPx() * (1f - contentProgress)
                            }.then(if (scrollBody) Modifier.verticalScroll(rememberScrollState()) else Modifier)
                            .padding(start = 21.dp, end = 21.dp, top = 24.dp, bottom = 18.dp)) {
                            content()
                        }
                        Box(Modifier.fillMaxWidth().height(1.dp).background(colors.line))
                        Box(Modifier.fillMaxWidth().background(colors.paper).padding(start = 21.dp, end = 21.dp, top = 14.dp, bottom = 38.dp)) {
                            CompositionLocalProvider(LocalSentriFooter provides true) {
                                if (footerContent != null) footerContent(dismiss)
                                else SentriButton(backLabel, dismiss, Modifier.fillMaxWidth(), primary = false, leadingIcon = "back")
                            }
                        }
                    }
                }
            }
            Box(Modifier.align(Alignment.BottomCenter).onGloballyPositioned { sheetReady = true }
                .graphicsLayer {
                    translationY = SentriSheetMotion.surfaceTravelDp.dp.toPx() * (1f - progress)
                    alpha = if (closing) progress else if (visible.targetState || visible.currentState) .6f + .4f * progress else 0f
                }) { sheetSurface() }
        }
    }
}

@Composable
fun SentriProgress(value: Int, total: Int, modifier: Modifier = Modifier, height: Dp = 6.dp,
    fill: Color = Color(0xFF66835B), track: Color = SentriTheme.colors.well) {
    val fraction = if (total > 0) (value.toFloat() / total).coerceIn(0f, 1f) else 0f
    Box(modifier.fillMaxWidth().height(height).clip(RoundedCornerShape(4.dp))
        .background(track)) {
        Box(Modifier.fillMaxWidth(fraction).height(height).background(fill))
    }
}
