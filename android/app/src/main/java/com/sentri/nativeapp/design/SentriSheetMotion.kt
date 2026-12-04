package com.sentri.nativeapp.design

import androidx.compose.animation.core.CubicBezierEasing

/** Actions is the canonical bottom-Sheet motion; presentation changes never select another curve. */
internal object SentriSheetMotion {
    const val surfaceMillis = 170
    const val contentMillis = 150
    const val surfaceTravelDp = 20f
    const val contentTravelDp = 10f
    val easing = CubicBezierEasing(0f, 0f, .58f, 1f)
}
