package com.sentri.nativeapp

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.production.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class HeatTaskEndUiTest {
    @get:Rule val compose = createComposeRule()
    @Test fun relatedUnsyncedRecordsAndMissingAcknowledgementDisableEndAndChangedReviewResetsConsent() {
        val meta = TaskMetadata("task", "farm", ProductionTaskKind.ESTRUS, ProductionTaskStatus.RUNNING,
            null, null, null, null, null, null, TaskBatch("batch", "0005", null, null, emptyList()), null,
            listOf(TaskPigReference("p", false, "E", null, null, null)), emptyList(), emptyList(), emptyList())
        val task = EstrusTask("task", "farm", "batch", "RUNNING", listOf(EstrusPig("p", "E", null, false, null, null)))
        var state by mutableStateOf(HeatEndUi(review = HeatEndReview(meta, task, 1)))
        val submissions = mutableListOf<HeatEndReview>()
        val label = InstrumentationRegistry.getInstrumentation().targetContext.getString(R.string.ht_end_task)
        compose.setContent { SentriAppTheme { Column { HeatTaskEndContent(state, {}, { submissions += it }) } } }
        compose.onNodeWithText(label).assertIsNotEnabled()
        compose.onNode(isToggleable()).assertIsNotEnabled()
        compose.runOnIdle { state = HeatEndUi(review = HeatEndReview(meta, task, 0)) }
        compose.onNodeWithText(label).assertIsNotEnabled()
        compose.onNode(isToggleable()).performClick()
        compose.onNodeWithText(label).assertIsEnabled().performClick()
        compose.runOnIdle { assertEquals(listOf(state.review), submissions) }
        compose.runOnIdle { state = HeatEndUi(review = HeatEndReview(meta, task.copy(pigs = task.pigs.map { it.copy(isInEstrus = true) }), 0)) }
        compose.onNodeWithText(label).assertIsNotEnabled()
    }
}
