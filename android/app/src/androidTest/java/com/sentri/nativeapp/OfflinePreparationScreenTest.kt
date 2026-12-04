package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.offline.cache.*
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class OfflinePreparationScreenTest {
    @get:Rule val compose = createComposeRule()
    @Test fun preparationIsMandatoryWithoutAContinueAction() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        compose.setContent { SentriAppTheme {
            OfflinePreparationScreen(OfflinePreparationProgress(5, 20))
        } }
        compose.onNodeWithText(context.getString(R.string.offline_prepare_title)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.offline_prepare_progress, 5, 20)).assertIsDisplayed()
        compose.onAllNodes(hasClickAction()).assertCountEquals(0)
    }
}
