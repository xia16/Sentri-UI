package com.sentri.nativeapp

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import com.apollographql.apollo.ApolloClient
import com.sentri.nativeapp.auth.AuthRepository
import com.sentri.nativeapp.auth.EncryptedSessionStore
import com.sentri.nativeapp.auth.LogtoAuthGateway
import com.sentri.nativeapp.config.AppConfig
import com.sentri.nativeapp.network.GraphqlFarmRepository
import com.sentri.nativeapp.update.ApkUpdateRepository
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.home.HomePlacesReader
import com.sentri.nativeapp.home.HomeProductionCatalogReader
import com.sentri.nativeapp.home.GraphqlHomeTransferRemote
import com.sentri.nativeapp.home.HomeTransferCatalogReader
import com.sentri.nativeapp.home.GraphqlHomeTransferDetailRemote
import com.sentri.nativeapp.home.HomeTransferDetailReader
import com.sentri.nativeapp.home.GraphqlHomeUnitMaintenanceRemote
import com.sentri.nativeapp.home.HomeUnitMaintenanceReads
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.therapy.GraphqlTherapyReads
import com.sentri.nativeapp.therapy.TherapyReads
import com.sentri.nativeapp.therapy.TherapyWorkspaceReads
import com.sentri.nativeapp.vaccination.GraphqlVaccinationReads
import com.sentri.nativeapp.vaccination.VaccinationReads
import com.sentri.nativeapp.vaccination.VaccinationWorkspaceReads
import com.sentri.nativeapp.sampling.GraphqlSamplingReads
import com.sentri.nativeapp.sampling.SamplingReads
import com.sentri.nativeapp.sampling.SamplingWorkspaceReads
import com.sentri.nativeapp.inspection.DeviceInspectionReads
import com.sentri.nativeapp.inspection.GraphqlDeviceInspectionReads
import com.sentri.nativeapp.inspection.UnitInspectionReads
import com.sentri.nativeapp.inspection.GraphqlUnitInspectionReads
import com.sentri.nativeapp.inspection.UnitCheckInHistoryReads
import com.sentri.nativeapp.inspection.GraphqlUnitCheckInHistoryRemote
import com.sentri.nativeapp.inspection.RecentUnitCheckInsReads
import com.sentri.nativeapp.inspection.GraphqlRecentUnitCheckInsRemote
import com.sentri.nativeapp.inspection.GraphqlUnitInspectionGateway
import com.sentri.nativeapp.inspection.InspectionCheckInService
import com.sentri.nativeapp.inspection.InspectionCheckInWork
import com.sentri.nativeapp.inspection.HealthReferenceReads
import com.sentri.nativeapp.inspection.GraphqlHealthReferenceReads
import com.sentri.nativeapp.inspection.PigMeasurementReads
import com.sentri.nativeapp.inspection.GraphqlPigMeasurementReads
import com.sentri.nativeapp.inspection.LocationInventoryReads
import com.sentri.nativeapp.inspection.GraphqlLocationInventoryReads

/** Explicit constructor injection; UI and tests depend on interfaces rather than a global locator. */
class AppContainer(context: Context) {
    val config = AppConfig.current()
    val language = com.sentri.nativeapp.i18n.AppLanguage(com.sentri.nativeapp.i18n.AndroidLanguageStore(context))
    val businessText = com.sentri.nativeapp.i18n.BusinessText(context, language)
    val auth = AuthRepository(EncryptedSessionStore(context), LogtoAuthGateway(context, config))
    val graphql = ApolloClient.Builder().serverUrl(config.graphqlUrl).build()
    val businessCache = SqliteSnapshotCache(context)
    val scopeGate = ScopeGate(config.environment, auth)
    val faultDrafts = com.sentri.nativeapp.inspection.FileDeviceFaultDraftStore(context)
    val penNoteDrafts = com.sentri.nativeapp.inspection.SnapshotPenNoteDraftStore(businessCache, scopeGate::check)
    val farrowingMortalityPhotos = com.sentri.nativeapp.farrowing.FarrowingMortalityPhotoStore(context)
    val farrowingVisitDrafts = com.sentri.nativeapp.farrowing.FarrowingVisitDraftStore(businessCache, scopeGate::check)
    val farms = CachedFarmRepository(GraphqlFarmRepository(graphql, auth) { language.current().tag }, businessCache, auth, config.environment) { language.current().tag }
    val pigs = PigRepository(GraphqlPigRemote(GraphqlExecutor(graphql, auth) { language.current().tag }), businessCache, scopeGate::check)
    val homePlaces = HomePlacesReader(pigs)
    private val taskExecutor = GraphqlExecutor(graphql, auth) { language.current().tag }
    val health: com.sentri.nativeapp.health.HealthService = com.sentri.nativeapp.health.GraphqlHealthService(taskExecutor, com.sentri.nativeapp.health.HealthOutbox(context), scopeGate::check)
    val pigProfiles = PigProfileReads(GraphqlPigProfiles(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val pigNotes = com.sentri.nativeapp.pigs.PigNotes(taskExecutor, businessCache, scopeGate::check)
    val taskCatalog = TaskCatalogReads(GraphqlTaskCatalog(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val homeProductionCatalog = HomeProductionCatalogReader(taskCatalog, businessCache, scopeGate::check, includeRecentClosed = true)
    val productionAuxiliary = ProductionAuxiliaryReads(GraphqlProductionAuxiliary(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val therapy = TherapyReads(GraphqlTherapyReads(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val homeTherapyCatalog = com.sentri.nativeapp.home.HomeTherapyCatalogReader(therapy, businessCache, scopeGate::check)
    val vaccination = VaccinationReads(GraphqlVaccinationReads(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val homeVaccinationCatalog = com.sentri.nativeapp.home.HomeVaccinationCatalogReader(
        VaccinationReads(GraphqlVaccinationReads(taskExecutor, scopeGate::check, summaryOnly = true),
            businessCache, scopeGate::check, summaryOnly = true), businessCache, scopeGate::check,
        summaryOnly = true)
    val homeTransferCatalog = HomeTransferCatalogReader(
        GraphqlHomeTransferRemote(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val homeTransferDetail = HomeTransferDetailReader(
        GraphqlHomeTransferDetailRemote(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val sampling = SamplingReads(GraphqlSamplingReads(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val deviceInspections = DeviceInspectionReads(GraphqlDeviceInspectionReads(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val unitInspections = UnitInspectionReads(GraphqlUnitInspectionReads(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val unitCheckInHistory = UnitCheckInHistoryReads(GraphqlUnitCheckInHistoryRemote(taskExecutor, scopeGate::check),
        businessCache, scopeGate::check)
    val recentUnitCheckIns = RecentUnitCheckInsReads(GraphqlRecentUnitCheckInsRemote(taskExecutor, scopeGate::check),
        businessCache, scopeGate::check)
    val healthReferences = HealthReferenceReads(GraphqlHealthReferenceReads(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val pigMeasurements = PigMeasurementReads(GraphqlPigMeasurementReads(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val locationInventory = LocationInventoryReads(GraphqlLocationInventoryReads(taskExecutor, scopeGate::check), businessCache, scopeGate::check)
    val homeUnitStock = com.sentri.nativeapp.home.HomeUnitStockReads(
        com.sentri.nativeapp.home.GraphqlHomeUnitStockRemote(taskExecutor, scopeGate::check),
        businessCache, scopeGate::check)
    val homeUnitPenRoster = com.sentri.nativeapp.home.HomeUnitPenRosterReads(
        com.sentri.nativeapp.home.GraphqlHomeUnitPenRosterRemote(taskExecutor, scopeGate::check),
        businessCache, scopeGate::check)
    val homeUnitMaintenance = HomeUnitMaintenanceReads(GraphqlHomeUnitMaintenanceRemote(taskExecutor,
        GraphqlDeviceInspectionReads(taskExecutor, scopeGate::check), scopeGate::check),
        businessCache, scopeGate::check)
    val estrus = ProductionTaskReads(GraphqlEstrusReads(taskExecutor, scopeGate::check), businessCache, ProductionTaskCodecs.estrus, scopeGate::check)
    val mating = ProductionTaskReads(GraphqlMatingReads(taskExecutor, scopeGate::check), businessCache, ProductionTaskCodecs.mating, scopeGate::check)
    val reEstrus = ProductionTaskReads(GraphqlReEstrusReads(taskExecutor, scopeGate::check), businessCache, ProductionTaskCodecs.reEstrus, scopeGate::check)
    val pregnancy = ProductionTaskReads(GraphqlPregnancyReads(taskExecutor, scopeGate::check), businessCache, ProductionTaskCodecs.pregnancy, scopeGate::check)
    val farrowing = ProductionTaskReads(GraphqlFarrowingReads(taskExecutor, scopeGate::check), businessCache, ProductionTaskCodecs.farrowing, scopeGate::check)
    internal val farrowingHistory = FarrowingHistoryReads(taskExecutor, businessCache, scopeGate::check)
    val piglet = ProductionTaskReads(GraphqlPigletReads(taskExecutor, scopeGate::check), businessCache, ProductionTaskCodecs.piglet, scopeGate::check)
    val postpartum = ProductionTaskReads(GraphqlPostpartumReads(taskExecutor, scopeGate::check), businessCache, StageTaskCodecs.postpartum, scopeGate::check)
    val lactation = ProductionTaskReads(GraphqlLactationReads(taskExecutor, scopeGate::check), businessCache, StageTaskCodecs.lactation, scopeGate::check)
    val nursery = ProductionTaskReads(GraphqlNurseryReads(taskExecutor, scopeGate::check), businessCache, StageTaskCodecs.nursery, scopeGate::check)
    val fattening = ProductionTaskReads(GraphqlFatteningReads(taskExecutor, scopeGate::check), businessCache, StageTaskCodecs.fattening, scopeGate::check)
    val commandQueue = com.sentri.nativeapp.offline.SqliteCommandQueue(context)
    internal val farrowingLedger = FarrowingLedgerApi(taskExecutor, businessCache, scopeGate::check)
    internal val farrowingLedgerSync = com.sentri.nativeapp.farrowing.FarrowingLedgerSync(commandQueue, farrowingLedger, farrowingMortalityPhotos) { lease ->
        try {
            scopeGate.check(lease)
            val manager = context.getSystemService(ConnectivityManager::class.java)
            com.sentri.nativeapp.offline.QueueContext(lease.scope, lease.revision, auth.session.value?.farmId == lease.scope.farmId,
                manager.activeNetwork?.let(manager::getNetworkCapabilities)?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true)
        } catch (_: com.sentri.nativeapp.network.RequestContextChanged) { null }
    }
    internal val farrowingLedgerWork = com.sentri.nativeapp.farrowing.FarrowingLedgerWork(context)
    val pigMeasurementWork = com.sentri.nativeapp.inspection.PigMeasurementWork(context)
    val pigMeasurementSync = com.sentri.nativeapp.inspection.PigMeasurementSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlPigMeasurementGateway(taskExecutor), scopeGate::check,
        context = { lease -> runCatching {
            scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope, lease.revision, auth.session.value?.farmId == lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let { network ->
                    context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)
                }?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true)
        }.getOrNull() })
    val pigMeasurementActions = com.sentri.nativeapp.inspection.PigMeasurementActions(commandQueue,
        scopeGate::check, pigMeasurementWork::schedule)
    val pregnancyQuickWork = com.sentri.nativeapp.inspection.PregnancyQuickWork(context)
    val pregnancyQuickSync = com.sentri.nativeapp.inspection.PregnancyQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlPregnancyCommandGateway(taskExecutor),
        read={lease,id->pregnancy.task(lease,id).also{require(it.source==com.sentri.nativeapp.pigs.DataSource.NETWORK)}.value},check=scopeGate::check,
        context={lease->runCatching { scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let { network ->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network) }?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val pregnancyQuickActions = com.sentri.nativeapp.inspection.PregnancyQuickActions(pregnancy,commandQueue,scopeGate,pregnancyQuickWork::schedule)
    val reEstrusQuickWork = com.sentri.nativeapp.inspection.ReEstrusQuickWork(context)
    val reEstrusQuickSync = com.sentri.nativeapp.inspection.ReEstrusQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlReEstrusCommandGateway(taskExecutor),
        read={lease,id->reEstrus.task(lease,id).also{require(it.source==com.sentri.nativeapp.pigs.DataSource.NETWORK)}.value},check=scopeGate::check,
        context={lease->runCatching { scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let { network ->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network) }?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val reEstrusQuickActions = com.sentri.nativeapp.inspection.ReEstrusQuickActions(reEstrus,commandQueue,scopeGate,reEstrusQuickWork::schedule)
    val estrusQuickWork = com.sentri.nativeapp.inspection.EstrusQuickWork(context)
    val estrusQuickSync = com.sentri.nativeapp.inspection.EstrusQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlEstrusCommandGateway(taskExecutor),
        read={lease,id->estrus.task(lease,id).also{require(it.source==com.sentri.nativeapp.pigs.DataSource.NETWORK)}.value},check=scopeGate::check,
        context={lease->runCatching { scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let { network ->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network) }?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val estrusQuickActions = com.sentri.nativeapp.inspection.EstrusQuickActions(estrus,commandQueue,scopeGate,estrusQuickWork::schedule)
    val heatTaskCompletion = com.sentri.nativeapp.home.HeatTaskCompletion(
        { lease, id -> taskCatalog.metadata(lease, id) }, { lease, id -> estrus.task(lease, id) }, commandQueue,
        com.sentri.nativeapp.home.GraphqlHeatEndGateway(taskExecutor), scopeGate::check,
        context = { lease -> runCatching {
            scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope, lease.revision, auth.session.value?.farmId == lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let { network ->
                    context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)
                }?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true)
        }.getOrNull() })
    val heatRecordReads = com.sentri.nativeapp.inspection.HeatRecordReads(pigProfiles,productionAuxiliary)
    val heatRecordWork = com.sentri.nativeapp.inspection.HeatRecordWork(context)
    val heatRecordSync = com.sentri.nativeapp.inspection.HeatRecordSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlHeatRecordGateway(taskExecutor),
        read={lease,id->heatRecordReads.context(lease,id,networkOnly=true)},
        batch={lease,id->heatRecordReads.batch(lease,id,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching { scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let { network ->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network) }?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val heatRecordActions = com.sentri.nativeapp.inspection.HeatRecordActions(heatRecordReads,commandQueue,scopeGate::check,heatRecordWork::schedule)
    val matingQuickReads = com.sentri.nativeapp.inspection.MatingQuickReads(mating,taskCatalog,pigProfiles)
    val matingQuickWork = com.sentri.nativeapp.inspection.MatingQuickWork(context)
    val matingQuickSync = com.sentri.nativeapp.inspection.MatingQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlMatingQuickGateway(taskExecutor),
        read={lease,task,pig->matingQuickReads.context(lease,task,pig,networkOnly=true)},
        boar={lease,id->matingQuickReads.boar(lease,id,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val matingQuickActions = com.sentri.nativeapp.inspection.MatingQuickActions(matingQuickReads,commandQueue,scopeGate::check,matingQuickWork::schedule)
    val pregnantRecordReads = com.sentri.nativeapp.inspection.PregnantRecordReads(pigProfiles,productionAuxiliary)
    val pregnantRecordWork = com.sentri.nativeapp.inspection.PregnantRecordWork(context)
    val pregnantRecordSync = com.sentri.nativeapp.inspection.PregnantRecordSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlPregnantRecordGateway(taskExecutor),
        read={lease,id->pregnantRecordReads.context(lease,id,networkOnly=true)},
        batch={lease,id->pregnantRecordReads.batch(lease,id,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val pregnantRecordActions = com.sentri.nativeapp.inspection.PregnantRecordActions(pregnantRecordReads,commandQueue,scopeGate::check,pregnantRecordWork::schedule)
    val farrowingQuickReads = com.sentri.nativeapp.inspection.FarrowingQuickReads(farrowing,taskCatalog,pigProfiles)
    val farrowingQuickWork = com.sentri.nativeapp.inspection.FarrowingQuickWork(context)
    val farrowingQuickSync = com.sentri.nativeapp.inspection.FarrowingQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.RetiredFarrowingQuickGateway,
        read={lease,task,pig->farrowingQuickReads.context(lease,task,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val farrowingQuickActions = com.sentri.nativeapp.inspection.FarrowingQuickActions(farrowingQuickReads,commandQueue,scopeGate::check,farrowingQuickWork::schedule)
    val farrowingEntryReads = com.sentri.nativeapp.inspection.FarrowingEntryReads(pigProfiles,productionAuxiliary,farrowingQuickReads,matingQuickReads)
    val farrowingEntryWork = com.sentri.nativeapp.inspection.FarrowingEntryWork(context)
    val farrowingEntrySync = com.sentri.nativeapp.inspection.FarrowingEntrySync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlFarrowingEntryGateway(taskExecutor),
        read={lease,id->farrowingEntryReads.context(lease,id,networkOnly=true)},
        batch={lease,id->farrowingEntryReads.batch(lease,id,networkOnly=true)},boar={lease,id->farrowingEntryReads.boar(lease,id,networkOnly=true)},
        after=farrowingEntryReads::after,check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val farrowingEntryActions = com.sentri.nativeapp.inspection.FarrowingEntryActions(farrowingEntryReads,commandQueue,scopeGate::check) { lease,command ->
        if(command.input is com.sentri.nativeapp.inspection.JoinFarrowingBatchInput)farrowingEntryWork.schedule(lease,command)else farrowingQuickWork.schedule(lease,command)
    }
    val pigletIdentityProbe = com.sentri.nativeapp.inspection.PigletIdentityProbe(taskExecutor,scopeGate::check)
    val pigletQuickReads = com.sentri.nativeapp.inspection.PigletQuickReads(piglet,taskCatalog,pigProfiles,farrowingLedger::processingStock)
    val pigletQuickWork = com.sentri.nativeapp.inspection.PigletQuickWork(context)
    val pigletQuickSync = com.sentri.nativeapp.inspection.PigletQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlPigletQuickGateway(taskExecutor),
        read={lease,task,pig->pigletQuickReads.context(lease,task,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()},identitiesAvailable=pigletIdentityProbe::available)
    val pigletQuickActions = com.sentri.nativeapp.inspection.PigletQuickActions(pigletQuickReads,commandQueue,scopeGate::check,pigletQuickWork::schedule)
    val postpartumQuickReads = com.sentri.nativeapp.inspection.PostpartumQuickReads(postpartum,taskCatalog,pigProfiles)
    val postpartumQuickWork = com.sentri.nativeapp.inspection.PostpartumQuickWork(context)
    val postpartumQuickSync = com.sentri.nativeapp.inspection.PostpartumQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlPostpartumQuickGateway(taskExecutor),
        read={lease,task,pig->postpartumQuickReads.context(lease,task,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val postpartumQuickActions = com.sentri.nativeapp.inspection.PostpartumQuickActions(postpartumQuickReads,commandQueue,scopeGate::check,postpartumQuickWork::schedule)
    val weaningQuickReads = com.sentri.nativeapp.inspection.WeaningQuickReads(lactation,taskCatalog,pigProfiles)
    val weaningQuickWork = com.sentri.nativeapp.inspection.WeaningQuickWork(context)
    val weaningQuickSync = com.sentri.nativeapp.inspection.WeaningQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlWeaningQuickGateway(taskExecutor),
        read={lease,task,pig->weaningQuickReads.context(lease,task,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()},identitiesAvailable=pigletIdentityProbe::available)
    val weaningQuickActions = com.sentri.nativeapp.inspection.WeaningQuickActions(weaningQuickReads,commandQueue,scopeGate::check,weaningQuickWork::schedule)
    val taskMarkReads = com.sentri.nativeapp.inspection.TaskMarkReads(taskCatalog,pigProfiles)
    val taskMarkWork = com.sentri.nativeapp.inspection.TaskMarkWork(context)
    val taskMarkSync = com.sentri.nativeapp.inspection.TaskMarkSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlTaskMarkGateway(taskExecutor),
        read={lease,task,pig->taskMarkReads.context(lease,task,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val taskMarkActions = com.sentri.nativeapp.inspection.TaskMarkActions(taskMarkReads,commandQueue,scopeGate::check,taskMarkWork::schedule)
    val growingQuickReads = com.sentri.nativeapp.inspection.GrowingQuickReads(nursery,fattening,taskCatalog,pigProfiles)
    val growingQuickWork = com.sentri.nativeapp.inspection.GrowingQuickWork(context)
    val growingQuickSync = com.sentri.nativeapp.inspection.GrowingQuickSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlGrowingQuickGateway(taskExecutor),
        read={lease,task,pig->growingQuickReads.context(lease,task,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val growingQuickActions = com.sentri.nativeapp.inspection.GrowingQuickActions(growingQuickReads,commandQueue,scopeGate::check,growingQuickWork::schedule)
    val pigIdentityReads = com.sentri.nativeapp.inspection.PigIdentityReads(pigProfiles)
    val pigIdentityWork = com.sentri.nativeapp.inspection.PigIdentityWork(context)
    private val pigIdentityGateway = com.sentri.nativeapp.inspection.GraphqlPigIdentityGateway(taskExecutor)
    val pigIdentitySync = com.sentri.nativeapp.inspection.PigIdentitySync(commandQueue,pigIdentityGateway,
        read={lease,pig->pigIdentityReads.context(lease,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()},available=pigIdentityGateway::available)
    val pigIdentityActions = com.sentri.nativeapp.inspection.PigIdentityActions(pigIdentityReads,commandQueue,scopeGate::check,pigIdentityWork::schedule)
    val breederRoleReads = com.sentri.nativeapp.inspection.BreederRoleReads(pigProfiles,taskCatalog,nursery,fattening,commandQueue)
    val breederRoleWork = com.sentri.nativeapp.inspection.BreederRoleWork(context)
    val breederRoleSync = com.sentri.nativeapp.inspection.BreederRoleSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlBreederRoleGateway(taskExecutor),
        read={lease,pig->breederRoleReads.context(lease,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()})
    val breederRoleActions = com.sentri.nativeapp.inspection.BreederRoleActions(breederRoleReads,commandQueue,scopeGate::check,breederRoleWork::schedule)
    // Product decision: finishing remains check-only; no finishing completion is exposed or sent.
    private val growingCompletionStages = setOf(com.sentri.nativeapp.production.GrowingStage.NURSERY)
    private val growingCompletionContext:(com.sentri.nativeapp.pigs.ScopeLease)->com.sentri.nativeapp.offline.QueueContext? = { lease->runCatching{scopeGate.check(lease)
        com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
            context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
    }.getOrNull() }
    val growingCompletionReads = com.sentri.nativeapp.inspection.GrowingCompletionReads(nursery,fattening,taskCatalog,commandQueue,growingCompletionContext)
    val growingCompletionWork = com.sentri.nativeapp.inspection.GrowingCompletionWork(context)
    val growingCompletionSync = com.sentri.nativeapp.inspection.GrowingCompletionSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlGrowingCompletionGateway(taskExecutor),
        read={lease,task,exclude->growingCompletionReads.context(lease,task,networkOnly=true,exclude=exclude)},check=scopeGate::check,
        context=growingCompletionContext,enabledStages=growingCompletionStages)
    val growingCompletionActions = com.sentri.nativeapp.inspection.GrowingCompletionActions(growingCompletionReads,commandQueue,scopeGate::check,growingCompletionStages)
    val batchMembershipReads = com.sentri.nativeapp.inspection.BatchMembershipReads(pigProfiles,productionAuxiliary)
    val batchMembershipWork = com.sentri.nativeapp.inspection.BatchMembershipWork(context)
    private val batchMembershipGateway = com.sentri.nativeapp.inspection.GraphqlBatchMembershipGateway(taskExecutor)
    val batchMembershipSync = com.sentri.nativeapp.inspection.BatchMembershipSync(commandQueue,batchMembershipGateway,
        read={lease,pig->batchMembershipReads.context(lease,pig,networkOnly=true)},check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()},target={lease,id->batchMembershipReads.target(lease,id,networkOnly=true)})
    val batchMembershipActions = com.sentri.nativeapp.inspection.BatchMembershipActions(batchMembershipReads,commandQueue,scopeGate::check,batchMembershipWork::schedule)

    val abortionRecordReads = com.sentri.nativeapp.inspection.AbortionRecordReads(pigProfiles,productionAuxiliary,taskCatalog,farrowing)
    val abortionRecordWork = com.sentri.nativeapp.inspection.AbortionRecordWork(context)
    val abortionCauseBacklog = com.sentri.nativeapp.inspection.AbortionCauseBacklog(commandQueue,scopeGate::check)
    val abortionRecordSync = com.sentri.nativeapp.inspection.AbortionRecordSync(commandQueue,
        com.sentri.nativeapp.inspection.GraphqlAbortionRecordGateway(taskExecutor),
        read={lease,id->abortionRecordReads.context(lease,id,networkOnly=true)},after=abortionRecordReads::after,check=scopeGate::check,
        context={lease->runCatching{scopeGate.check(lease)
            com.sentri.nativeapp.offline.QueueContext(lease.scope,lease.revision,auth.session.value?.farmId==lease.scope.farmId,
                context.getSystemService(ConnectivityManager::class.java).activeNetwork?.let{network->context.getSystemService(ConnectivityManager::class.java).getNetworkCapabilities(network)}?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)==true)
        }.getOrNull()}, unopenedLitter = { lease, input -> abortionRecordReads.unopenedLitter(lease, input, networkOnly = true) })
    val abortionRecordActions = com.sentri.nativeapp.inspection.AbortionRecordActions(abortionRecordReads,commandQueue,scopeGate::check,abortionRecordWork::schedule)
    val inspectionCheckInWork = InspectionCheckInWork(context)
    private val connectivity = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    val inspectionCheckIn = InspectionCheckInService(commandQueue, GraphqlUnitInspectionGateway(taskExecutor),
        unitInspections, scopeGate, auth, online = {
            connectivity.activeNetwork?.let(connectivity::getNetworkCapabilities)
                ?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
        }, onSaved = inspectionCheckInWork::schedule)
    val therapyWorkspace = TherapyWorkspaceReads(therapy, commandQueue, scopeGate::check)
    val vaccinationWorkspace = VaccinationWorkspaceReads(vaccination, commandQueue, scopeGate::check)
    val samplingWorkspace = SamplingWorkspaceReads(sampling, commandQueue, scopeGate::check)
    val productionWorkspace = ProductionWorkspaceReads(taskCatalog, mapOf<ProductionTaskKind, ProductionDetailRead>(
        ProductionTaskKind.ESTRUS to { lease, id, offline -> estrus.task(lease, id, offline) },
        ProductionTaskKind.MATING to { lease, id, offline -> mating.task(lease, id, offline) },
        ProductionTaskKind.RE_ESTRUS to { lease, id, offline -> reEstrus.task(lease, id, offline) },
        ProductionTaskKind.PREGNANCY to { lease, id, offline -> pregnancy.task(lease, id, offline) },
        ProductionTaskKind.FARROWING to { lease, id, offline -> farrowing.task(lease, id, offline) },
        ProductionTaskKind.PIGLET_PROCESSING to { lease, id, offline -> piglet.task(lease, id, offline) },
        ProductionTaskKind.POSTPARTUM to { lease, id, offline -> postpartum.task(lease, id, offline) },
        ProductionTaskKind.LACTATION to { lease, id, offline -> lactation.task(lease, id, offline) },
        ProductionTaskKind.NURSERY to { lease, id, offline -> nursery.task(lease, id, offline) },
        ProductionTaskKind.FATTENING to { lease, id, offline -> fattening.task(lease, id, offline) },
    ), commandQueue, scopeGate::check, pigProfiles)
    val offlinePreparation by lazy {
        val dependencies = com.sentri.nativeapp.offline.cache.NativeOfflineDependencies(this)
        com.sentri.nativeapp.offline.cache.OfflinePreparation(businessCache, scopeGate::check,
            dependencies::core, dependencies::dependent, { language.current().tag })
    }
    val updates = ApkUpdateRepository(context)
}
