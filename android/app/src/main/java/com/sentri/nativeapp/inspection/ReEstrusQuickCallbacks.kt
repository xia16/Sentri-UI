package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.production.TaskMetadata
import com.sentri.nativeapp.pigs.PigProfile

data class ReEstrusQuickCallbacks(
    val save:suspend(TaskMetadata,PigProfile,ReEstrusQuickDraft)->ReEstrusQuickResult,
    val load:suspend(TaskMetadata,PigProfile)->ReEstrusQuickState,
    val cancel:suspend(TaskMetadata,PigProfile,String)->Unit)
