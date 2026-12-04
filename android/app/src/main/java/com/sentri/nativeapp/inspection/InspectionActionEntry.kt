package com.sentri.nativeapp.inspection

/** A transient host request; selection must already have passed the unit/farm check in the ViewModel. */
data class InspectionActionEntry(val id: String, val unitId: String, val pigIds: Set<String>, val action: InspectionVerifyAction)
