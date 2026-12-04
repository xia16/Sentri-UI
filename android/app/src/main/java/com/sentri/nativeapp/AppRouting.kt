package com.sentri.nativeapp

import com.sentri.nativeapp.ui.ConnectionUiState
import com.sentri.nativeapp.ui.Page

/** Restored/selected accounts enter the real workbench; sign-in and farm selection stay in auth. */
internal fun shouldShowHome(state:ConnectionUiState):Boolean =
    state.page==Page.ACCOUNT&&state.account!=null&&state.webUrl==null
