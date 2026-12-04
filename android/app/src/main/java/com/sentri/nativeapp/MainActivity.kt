package com.sentri.nativeapp

import android.os.Bundle
import androidx.compose.foundation.layout.fillMaxSize
import android.webkit.CookieManager
import android.webkit.WebStorage
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.compose.runtime.LaunchedEffect
import android.widget.Toast
import android.net.Uri
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.content.Context
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.sentri.nativeapp.ui.ConnectionScreen
import com.sentri.nativeapp.ui.ConnectionViewModel
import com.sentri.nativeapp.update.ApkUpdateViewModel
import com.sentri.nativeapp.update.ApkUpdateScreen
import com.sentri.nativeapp.update.UpdatePhase
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.home.ConnectedHomeScreen
import com.sentri.nativeapp.home.HomeLiveViewModel
import com.sentri.nativeapp.home.HomePregnancyDetailViewModel
import com.sentri.nativeapp.home.HomeEstrusDetailViewModel
import com.sentri.nativeapp.home.HomeTaskCardFactsViewModel
import com.sentri.nativeapp.home.HomeReEstrusDetailViewModel
import com.sentri.nativeapp.home.HomeMatingDetailViewModel
import com.sentri.nativeapp.home.HomeOtherProductionDetailViewModel
import com.sentri.nativeapp.home.HomeTransferDetailViewModel
import com.sentri.nativeapp.home.HomeVaccinationDetailViewModel
import com.sentri.nativeapp.home.HomeUnitOverviewViewModel
import com.sentri.nativeapp.home.HomePickerSummaryViewModel
import com.sentri.nativeapp.inspection.InspectionWalkViewModel
import com.sentri.nativeapp.therapy.MedicineDirectoryViewModel
import com.sentri.nativeapp.production.ProductionTaskKind

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val container = (application as SentriApplication).container
        setContent {
            val model: ConnectionViewModel = viewModel(factory = viewModelFactory {
                initializer { ConnectionViewModel(container.auth, container.farms) }
            })
            val state by model.state.collectAsStateWithLifecycle()
            val homeModel: HomeLiveViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeLiveViewModel(container.homePlaces, container.homeProductionCatalog,
                    container.scopeGate, container.commandQueue, container.homeVaccinationCatalog,
                    container.homeTransferCatalog, container.homeTherapyCatalog, preparation = container.offlinePreparation) }
            })
            val homeState by homeModel.state.collectAsStateWithLifecycle()
            val pregnancyDetailModel: HomePregnancyDetailViewModel = viewModel(factory = viewModelFactory {
                initializer { HomePregnancyDetailViewModel(
                    { lease, id -> container.pregnancy.task(lease, id) }, container.scopeGate,
                    readCached = { lease, id -> container.pregnancy.task(lease, id, true) }) }
            })
            val estrusDetailModel: HomeEstrusDetailViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeEstrusDetailViewModel(
                    { lease, id -> container.estrus.task(lease, id) }, container.scopeGate,
                    readCached = { lease, id -> container.estrus.task(lease, id, true) },
                    workflow = com.sentri.nativeapp.home.HeatTaskWorkflow(container.pigProfiles, container.estrusQuickActions,
                        container.estrusQuickSync, container.commandQueue, container.scopeGate), onQueueChanged = homeModel::refreshSavedWork, completion = container.heatTaskCompletion, onProductionChanged = homeModel::refresh,
                    penRoster = { lease, unitId, cached -> container.homeUnitPenRoster.current(lease, unitId, cached) }) }
            })
            val farrowingTaskModel: com.sentri.nativeapp.farrowing.FarrowingTaskViewModel = viewModel(factory = viewModelFactory {
                initializer { com.sentri.nativeapp.farrowing.FarrowingTaskViewModel(container.farrowingVisitDrafts, container.scopeGate::check,
                    roster = { lease, unitId, cached -> container.homeUnitPenRoster.current(lease, unitId, cached) },
                    unitPigs = { lease, unitId, cached -> container.pigProfiles.completeUnitRoster(lease, unitId, cached) },
                    queue = container.commandQueue, onQueueChanged = homeModel::refreshSavedWork,
                    farmScan = container.pigProfiles::exactFarmEarCode,
                    sowProfile = { lease, id -> container.pigProfiles.detail(lease, id) },
                    processingReads = container.pigletQuickReads, processingActions = container.pigletQuickActions,
                    mortalityPhotos = container.farrowingMortalityPhotos,
                    abortionReads = container.abortionRecordReads, abortionActions = container.abortionRecordActions,
                    farmSearch = container.pigProfiles::searchActiveFarmPigs,
                    farrowingHistory = container.farrowingHistory::read, measurementActions = container.pigMeasurementActions,
                    pigNoteWriter = container.pigNotes, refreshNoteProfiles = container.pigProfiles::refreshNoteDetails,
                    scheduleLedger = container.farrowingLedgerWork::schedule,
                    synchronizeLedger = container.farrowingLedgerSync::sync, ledgerApi = container.farrowingLedger) }
            })
            val reEstrusDetailModel: HomeReEstrusDetailViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeReEstrusDetailViewModel(
                    { lease, id -> container.reEstrus.task(lease, id) }, container.scopeGate,
                    readCached = { lease, id -> container.reEstrus.task(lease, id, true) }) }
            })
            val matingDetailModel: HomeMatingDetailViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeMatingDetailViewModel(
                    { lease, id -> container.mating.task(lease, id) }, container.scopeGate,
                    readCached = { lease, id -> container.mating.task(lease, id, true) }) }
            })
            val otherProductionDetailModel: HomeOtherProductionDetailViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeOtherProductionDetailViewModel({ lease, kind, id -> when (kind) {
                    ProductionTaskKind.FARROWING -> container.farrowing.task(lease, id)
                    ProductionTaskKind.PIGLET_PROCESSING -> container.piglet.task(lease, id)
                    ProductionTaskKind.POSTPARTUM -> container.postpartum.task(lease, id)
                    ProductionTaskKind.LACTATION -> container.lactation.task(lease, id)
                    ProductionTaskKind.NURSERY -> container.nursery.task(lease, id)
                    ProductionTaskKind.FATTENING -> container.fattening.task(lease, id)
                    else -> error("Not an other-production detail kind")
                } }, container.scopeGate, readCached = { lease, kind, id -> when (kind) {
                    ProductionTaskKind.FARROWING -> container.farrowing.task(lease, id, true)
                    ProductionTaskKind.PIGLET_PROCESSING -> container.piglet.task(lease, id, true)
                    ProductionTaskKind.POSTPARTUM -> container.postpartum.task(lease, id, true)
                    ProductionTaskKind.LACTATION -> container.lactation.task(lease, id, true)
                    ProductionTaskKind.NURSERY -> container.nursery.task(lease, id, true)
                    ProductionTaskKind.FATTENING -> container.fattening.task(lease, id, true)
                    else -> error("Not an other-production detail kind")
                } }) }
            })
            val transferDetailModel: HomeTransferDetailViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeTransferDetailViewModel(
                    { lease, id -> container.homeTransferDetail.task(lease, id) }, container.scopeGate,
                    readCached = { lease, id -> container.homeTransferDetail.task(lease, id, true) }) }
            })
            val vaccinationDetailModel: HomeVaccinationDetailViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeVaccinationDetailViewModel(
                    { lease, id -> container.vaccination.detail(lease, id) }, container.scopeGate,
                    readCached = { lease, id -> container.vaccination.detail(lease, id, true) }) }
            })
            val unitOverviewModel: HomeUnitOverviewViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeUnitOverviewViewModel(container.homeUnitStock, container.homeUnitPenRoster,
                    container.unitCheckInHistory, container.homeUnitMaintenance, container.scopeGate) }
            })
            val homePickerModel: HomePickerSummaryViewModel = viewModel(factory = viewModelFactory {
                initializer { HomePickerSummaryViewModel(container.homeUnitStock,
                    container.unitCheckInHistory, container.scopeGate::check) }
            })
            val homeCardFactsModel: HomeTaskCardFactsViewModel = viewModel(factory = viewModelFactory {
                initializer { HomeTaskCardFactsViewModel(
                    { lease, id -> container.estrus.task(lease, id) }, container.scopeGate::check,
                    readCached = { lease, id -> container.estrus.task(lease, id, true) }) }
            })
            val inspectionModel: InspectionWalkViewModel = viewModel(factory = viewModelFactory {
                initializer { InspectionWalkViewModel(container.pigProfiles, container.scopeGate,
                    container.inspectionCheckIn, homeModel::refreshSavedWork, container.healthReferences,
                    container.unitCheckInHistory, container.deviceInspections, container.recentUnitCheckIns,
                    container.homeUnitPenRoster, container.unitInspections, container.locationInventory,
                    container.faultDrafts, container.penNoteDrafts,
                    readBatch = { lease, id -> container.productionAuxiliary.batch(lease, id) },pregnancyQuick=container.pregnancyQuickActions,pregnancySync=container.pregnancyQuickSync,onProductionSaved=homeModel::refresh,reEstrusQuick=container.reEstrusQuickActions,reEstrusSync=container.reEstrusQuickSync,estrusQuick=container.estrusQuickActions,estrusSync=container.estrusQuickSync,heatRecordReads=container.heatRecordReads,heatRecordActions=container.heatRecordActions,heatRecordSync=container.heatRecordSync,matingQuickReads=container.matingQuickReads,matingQuickActions=container.matingQuickActions,matingQuickSync=container.matingQuickSync,pregnantRecordReads=container.pregnantRecordReads,pregnantRecordActions=container.pregnantRecordActions,pregnantRecordSync=container.pregnantRecordSync,abortionRecordReads=container.abortionRecordReads,abortionRecordActions=container.abortionRecordActions,farrowingQuickReads=container.farrowingQuickReads,farrowingQuickActions=container.farrowingQuickActions,farrowingQuickSync=container.farrowingQuickSync,farrowingEntryReads=container.farrowingEntryReads,farrowingEntryActions=container.farrowingEntryActions,farrowingEntrySync=container.farrowingEntrySync,pigletQuickReads=container.pigletQuickReads,pigletQuickActions=container.pigletQuickActions,pigletQuickSync=container.pigletQuickSync,abortionRecordSync=container.abortionRecordSync,postpartumQuickReads=container.postpartumQuickReads,postpartumQuickActions=container.postpartumQuickActions,postpartumQuickSync=container.postpartumQuickSync,weaningQuickReads=container.weaningQuickReads,weaningQuickActions=container.weaningQuickActions,weaningQuickSync=container.weaningQuickSync,taskMarkReads=container.taskMarkReads,taskMarkActions=container.taskMarkActions,taskMarkSync=container.taskMarkSync,growingQuickReads=container.growingQuickReads,growingQuickActions=container.growingQuickActions,growingQuickSync=container.growingQuickSync,batchMembershipReads=container.batchMembershipReads,batchMembershipActions=container.batchMembershipActions,batchMembershipSync=container.batchMembershipSync,pigIdentityReads=container.pigIdentityReads,pigIdentityActions=container.pigIdentityActions,pigIdentitySync=container.pigIdentitySync,breederRoleReads=container.breederRoleReads,breederRoleActions=container.breederRoleActions,breederRoleSync=container.breederRoleSync,growingCompletionReads=container.growingCompletionReads,growingCompletionActions=container.growingCompletionActions,growingCompletionSync=container.growingCompletionSync,scheduleGrowingCompletion=container.growingCompletionWork::ensureScheduled) }
            })
            val medicineModel: MedicineDirectoryViewModel = viewModel(factory = viewModelFactory {
                initializer { MedicineDirectoryViewModel(container.therapy, container.scopeGate) }
            })
            val uiScope = rememberCoroutineScope()
            suspend fun syncFarrowingLedger(lease: com.sentri.nativeapp.pigs.ScopeLease) {
                try { container.farrowingLedgerSync.sync(lease) }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (_: Exception) { /* Retain durable records for the next connected pass. */ }
            }
            LaunchedEffect(homeState.lease) {
                val lease = homeState.lease ?: return@LaunchedEffect
                container.farrowingLedgerSync.changedScopes.collect { completed ->
                    if (completed == lease) {
                        homeModel.refreshSavedWork()
                        if (otherProductionDetailModel.state.value.kind == ProductionTaskKind.FARROWING)
                            otherProductionDetailModel.refresh()
                    }
                }
            }
            DisposableEffect(homeState.lease) {
                val lease = homeState.lease
                if (lease == null) onDispose { }
                else {
                    val connectivity = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
                    val callback = object : ConnectivityManager.NetworkCallback() {
                        override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) {
                            // A reachable farm API can work even when Android's public validation probe fails.
                            if (capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET))
                                uiScope.launch {
                                    homeModel.retryOfflineInBackground()
                                    syncFarrowingLedger(lease)
                                    try { container.pigMeasurementSync.sync(lease);container.inspectionCheckIn.sync(lease);container.pregnancyQuickSync.sync(lease);container.reEstrusQuickSync.sync(lease);container.estrusQuickSync.sync(lease);container.heatRecordSync.sync(lease);container.matingQuickSync.sync(lease);container.pregnantRecordSync.sync(lease);container.farrowingEntrySync.sync(lease);container.farrowingQuickSync.sync(lease);container.pigletQuickSync.sync(lease);container.abortionRecordSync.sync(lease);container.postpartumQuickSync.sync(lease);container.weaningQuickSync.sync(lease);container.taskMarkSync.sync(lease);container.growingQuickSync.sync(lease);container.batchMembershipSync.sync(lease);container.pigIdentitySync.sync(lease);container.breederRoleSync.sync(lease);container.growingCompletionSync.reconcile(lease) }
                                    catch (cancelled: CancellationException) { throw cancelled }
                                    catch (_: Exception) { /* Keep the durable queue for the next valid connection. */ }
                                    inspectionModel.refreshProductionResults()
                    inspectionModel.refreshCheckIn()
                                    estrusDetailModel.refresh()
                                    homeModel.refreshSavedWork()
                                }
                        }
                    }
                    connectivity.registerDefaultNetworkCallback(callback)
                    onDispose { connectivity.unregisterNetworkCallback(callback) }
                }
            }
            LaunchedEffect(homeState.lease) {
                val lease = homeState.lease ?: return@LaunchedEffect
                try { container.farrowingLedgerWork.ensureScheduled(lease);container.pigMeasurementWork.ensureScheduled(lease);container.inspectionCheckInWork.ensureScheduled(lease);container.pregnancyQuickWork.ensureScheduled(lease);container.reEstrusQuickWork.ensureScheduled(lease);container.estrusQuickWork.ensureScheduled(lease);container.heatRecordWork.ensureScheduled(lease);container.matingQuickWork.ensureScheduled(lease);container.pregnantRecordWork.ensureScheduled(lease);container.farrowingEntryWork.ensureScheduled(lease);container.farrowingQuickWork.ensureScheduled(lease);container.pigletQuickWork.ensureScheduled(lease);container.abortionRecordWork.ensureScheduled(lease);container.postpartumQuickWork.ensureScheduled(lease);container.weaningQuickWork.ensureScheduled(lease);container.taskMarkWork.ensureScheduled(lease);container.growingQuickWork.ensureScheduled(lease);container.batchMembershipWork.ensureScheduled(lease);container.pigIdentityWork.ensureScheduled(lease);container.breederRoleWork.ensureScheduled(lease);container.growingCompletionWork.ensureScheduled(lease) }
                catch (_: Exception) { /* Foreground retry remains available. */ }
                while (isActive) {
                    syncFarrowingLedger(lease)
                    try { container.pigMeasurementSync.sync(lease);container.inspectionCheckIn.sync(lease);container.pregnancyQuickSync.sync(lease);container.reEstrusQuickSync.sync(lease);container.estrusQuickSync.sync(lease);container.heatRecordSync.sync(lease);container.matingQuickSync.sync(lease);container.pregnantRecordSync.sync(lease);container.farrowingEntrySync.sync(lease);container.farrowingQuickSync.sync(lease);container.pigletQuickSync.sync(lease);container.abortionRecordSync.sync(lease);container.postpartumQuickSync.sync(lease);container.weaningQuickSync.sync(lease);container.taskMarkSync.sync(lease);container.growingQuickSync.sync(lease);container.batchMembershipSync.sync(lease);container.pigIdentitySync.sync(lease);container.breederRoleSync.sync(lease);container.growingCompletionSync.reconcile(lease) }
                    catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { /* Reconcile by ID on a later connected pass. */ }
                    inspectionModel.refreshProductionResults()
                    inspectionModel.refreshCheckIn()
                    homeModel.refreshSavedWork()
                    delay(30_000)
                }
            }
            LaunchedEffect(state.account) {
                state.account?.let(homeModel::open) ?: run { homeModel.clear(); inspectionModel.clear() }
            }
            DisposableEffect(state.account) {
                val observer = androidx.lifecycle.LifecycleEventObserver { _, event ->
                    if (event == androidx.lifecycle.Lifecycle.Event.ON_START) state.account?.let(homeModel::open)
                }
                lifecycle.addObserver(observer)
                onDispose { lifecycle.removeObserver(observer) }
            }
            LaunchedEffect(homeState.preparationFailed) {
                if (homeState.preparationFailed) Toast.makeText(this@MainActivity,
                    R.string.offline_prepare_partial, Toast.LENGTH_LONG).show()
            }
            val updateModel: ApkUpdateViewModel = viewModel(factory = viewModelFactory {
                initializer { ApkUpdateViewModel(container.updates) }
            })
            val updateState by updateModel.state.collectAsStateWithLifecycle()
            LaunchedEffect(updateState.phase) {
                // Match the old startup policy: an unavailable check does not block app access.
                if (updateState.phase == UpdatePhase.FAILED) {
                    Toast.makeText(this@MainActivity, R.string.update_failed, Toast.LENGTH_LONG).show()
                    updateModel.proceed()
                }
            }
            fun clearBrowserSession() {
                CookieManager.getInstance().removeAllCookies { CookieManager.getInstance().flush() }
                val issuer = Uri.parse(container.config.authIssuer)
                // The upgrade shares the old sandbox; preserve legacy business/offline origins.
                WebStorage.getInstance().deleteOrigin("${issuer.scheme}://${issuer.encodedAuthority}")
            }
            SentriAppTheme {
                if (updateState.phase != UpdatePhase.IDLE) ApkUpdateScreen(updateState, updateModel)
                else if (shouldShowHome(state)) {
                    androidx.compose.foundation.layout.Box(androidx.compose.ui.Modifier.fillMaxSize()) {
                        val hasHomeContext = homeState.lease != null && homeState.account?.farm?.id == state.account?.farm?.id &&
                            homeState.account?.identity?.userId == state.account?.identity?.userId
                        if (hasHomeContext) ConnectedHomeScreen(homeState, inspectionModel, medicineModel,
                            pregnancyDetailModel, unitOverviewModel, vaccinationDetailModel,
                            estrusDetailModel, reEstrusDetailModel, matingDetailModel, transferDetailModel,
                            otherProductionDetailModel, homeModel::refresh,
                            onExit = { moveTaskToBack(true) },
                            pickerSummaries = homePickerModel, cardFacts = homeCardFactsModel, farrowingSession = farrowingTaskModel, health = container.health, pigNotes = container.pigNotes,
                            onSwitchFarm=model::switchFarm,onSignOut=model::signOut)
                        if (!hasHomeContext || homeState.preparationBlocking) {
                            com.sentri.nativeapp.offline.cache.OfflinePreparationScreen(
                                homeState.preparation ?: com.sentri.nativeapp.offline.cache.OfflinePreparationProgress())
                            androidx.activity.compose.BackHandler {
                                moveTaskToBack(true)
                            }
                        }
                    }
                }
                else ConnectionScreen(state, container.config, model::login, model::refresh, model::selectFarm,
                    model::signOut,
                    onCallback = { url ->
                        if (state.loggingOut) clearBrowserSession()
                        model.callback(url)
                    },
                    onCloseWeb = {
                        if (state.loggingOut) clearBrowserSession()
                        model.closeWeb()
                    },
                    onWebFailure = {
                        if (state.loggingOut) clearBrowserSession()
                        model.webFailure()
                    })
            }
        }
    }
}
