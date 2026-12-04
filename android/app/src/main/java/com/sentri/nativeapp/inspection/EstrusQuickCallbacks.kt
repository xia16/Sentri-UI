package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.production.TaskMetadata
import com.sentri.nativeapp.pigs.PigProfile

data class EstrusQuickCallbacks(
    val save:suspend(TaskMetadata,PigProfile,EstrusQuickDraft)->EstrusQuickResult,
    val load:suspend(TaskMetadata,PigProfile)->EstrusQuickState,
    val cancel:suspend(TaskMetadata,PigProfile,String)->Unit)
