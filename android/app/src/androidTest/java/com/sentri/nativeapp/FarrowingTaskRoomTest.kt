package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.runtime.*
import com.sentri.nativeapp.design.SentriButton
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.home.*
import com.sentri.nativeapp.inspection.AbortionCause
import com.sentri.nativeapp.inspection.AbortionRecordReceipt
import com.sentri.nativeapp.inspection.RecordAbortionInput
import com.sentri.nativeapp.inspection.InspectionActionEntry
import com.sentri.nativeapp.inspection.InspectionVerifyAction
import com.sentri.nativeapp.inspection.InspectionWalkScreen
import com.sentri.nativeapp.inspection.InspectionWalkState
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*
import com.sentri.nativeapp.offline.*
import kotlinx.coroutines.launch
import org.junit.After
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import java.util.UUID

class FarrowingTaskRoomTest {
    @get:Rule val compose = createComposeRule()
    private val context get() = InstrumentationRegistry.getInstrumentation().targetContext
    private val dbName = "farrowing-room-${UUID.randomUUID()}"
    private var cache: SqliteSnapshotCache? = null
    private var outbox: SqliteCommandQueue? = null
    private val models = androidx.lifecycle.ViewModelStore()
    private val units = listOf(
        FarmUnit("u7", PigProfileFixture.scope.farmId, "七单元", "Unit 7", "Z-A-7", "AnimalHousing", "section", "A", "分娩舍", "Farrowing", "Z", "生产区", "Production"),
        FarmUnit("u8", PigProfileFixture.scope.farmId, "八单元", "Unit 8", "Z-A-8", "AnimalHousing", "section", "A", "分娩舍", "Farrowing", "Z", "生产区", "Production"))
    private fun result(status: FarrowingStatus) = FarrowingResult(status, false, 0, 0, if (status == FarrowingStatus.NOT_FARROWING) 0 else 2,
        if (status == FarrowingStatus.NOT_FARROWING) null else "2026-11-06T08:00:00Z",
        if (status == FarrowingStatus.NOT_FARROWING) null else "2026-11-06T09:00:00Z",
        "2026-07-15T08:00:00Z", null, null, null,
        if (status == FarrowingStatus.NOT_FARROWING) emptyList() else listOf(IdentityPiglet(1, null, "P-101", "N-101", null)),
        FarrowingPigletType.entries.map { PigletCount(it, if (it == FarrowingPigletType.HEALTHY && status != FarrowingStatus.NOT_FARROWING) 8 else 0) }, emptyList())
    private val pigs get() = listOf(
        FarrowingPig("a", "A001", null, false, TaskPigLocation("Z-A-7-A1", "u7", "7", "A1"), result(FarrowingStatus.NOT_FARROWING)),
        FarrowingPig("c", "C001", null, false, TaskPigLocation("Z-A-7-C2", "u7", "7", "C2"), result(FarrowingStatus.COMPLETED)),
        FarrowingPig("b", "B001", null, false, TaskPigLocation("Z-A-8-B1", "u8", "8", "B1"), result(FarrowingStatus.FARROWING)))
    private fun showRoom(enableLocalSave: Boolean = false, trackResume: Boolean = false, completed: Boolean = false, extraAwaiting: Int = 0, deadSow: Boolean = false, batchPreview: Boolean = false, abortion: CommandStatus? = null,
        sowLeft: Boolean = false, queueVisits: Boolean = false, parityFixture: Boolean = false,
        visitPhotoPicker: Boolean = false, closureDrafts: Boolean = false,
        farmFinder: (suspend (ScopeLease, String, Int, Boolean) -> CachedResult<PigProfilePage>)? = null,
        history: (suspend (ScopeLease, String, String, String, Boolean) -> CachedResult<FarrowingHistory>)? = null): FarrowingTaskViewModel {
        val database = SqliteSnapshotCache(context, dbName).also { cache = it }
        val queue = if (enableLocalSave || abortion != null || closureDrafts) SqliteCommandQueue(context, "$dbName-outbox").also { outbox = it } else null
        val store = FarrowingVisitDraftStore(database, {})
        if (closureDrafts) kotlinx.coroutines.runBlocking {
            val lease = PigProfileFixture.lease
            val baseline = com.sentri.nativeapp.inspection.farrowingObservation(pigs.single { it.id == "b" }).toString()
            val counts = FarrowingVisitDraft(1)
            val original = requireNotNull(queue).enqueue(lease.scope, "withdraw-b", FarrowingVisitInput("task", "b", baseline, counts), emptySet(), 1)
            queue.cancel(lease.scope, original.record.id, 2)
            store.save(lease, "task", "b", counts, baseline, restoredFrom = original.record.operationId)
            val published = queue.enqueue(lease.scope, "publish-a", FarrowingVisitInput("task", "a", null, counts), emptySet(), 3)
            store.save(lease, "task", "a", counts, null, publishId = published.record.operationId)
            store.save(lease, "task-other", "a", counts, null)
            store.save(lease.copy(scope = lease.scope.copy(farmId = "another-farm")), "task", "a", counts, null)
        }
        if (abortion != null && queue != null) {
            val lease = PigProfileFixture.lease
            val input = RecordAbortionInput("a", "2026-11-06T09:00:00Z", AbortionCause.OTHER, "Observed cause",
                "batch", "line-default", "line", setOf("task"), "PRODUCTION_SOW", "PREGNANT",
                "2026-07-15T08:00:00Z", null, "Z-A-7-A1", "u7", "task")
            queue.enqueue(lease.scope, "abort", input, emptySet(), 1)
            if (abortion == CommandStatus.SYNCED) {
                val claimed = requireNotNull(queue.claim(QueueContext(lease.scope, lease.revision, true, true), 2))
                queue.finish(claimed, CommandOutcome.Success(
                    AbortionRecordReceipt("abort", "a", input.abortionAt, input.targetBatchId, confirmed = true).encode()), 3)
            }
        }
        if (queueVisits) {
            val scope = PigProfileFixture.scope
            requireNotNull(queue).enqueue(scope, "visit-one",
                FarrowingVisitInput("task", "a", "test", FarrowingVisitDraft(1)), emptySet(), 1)
            queue.enqueue(scope, "visit-other",
                FarrowingVisitInput("another-task", "a", "test", FarrowingVisitDraft(1)), emptySet(), 2)
        }
        val previewPigs = listOf(PigProfileFixture.pig.copy(id = "a", earTag = "A001",
            location = PigProfileFixture.pig.location?.copy(unitId = "u7")),
            PigProfileFixture.pig.copy(id = "c", earTag = "C001", location = PigProfileFixture.pig.location?.copy(unitId = "u7")))
        val model = FarrowingTaskViewModel(store, {}, roster = { _, unit, _ ->
            val pens = listOf(HomeRegisteredPen(1, "A1", 1), HomeRegisteredPen(2, "B1", 2), HomeRegisteredPen(3, "C2", 3))
            CachedResult(HomeUnitPenRoster(unit, 0, 0, emptyList(), pens), DataSource.CACHE, 1)
        }, queue = queue, unitPigs = { _, unit, _ ->
            CachedResult(UnitPigProfileRoster(unit, previewPigs, previewPigs.size), DataSource.CACHE, 1)
        }, mortalityPhotos = if (visitPhotoPicker) FarrowingMortalityPhotoStore(context) else null,
            farmSearch = farmFinder, farrowingHistory = history).also { models.put("room", it) }
        val existing = pigs.map { pig ->
            if (deadSow && pig.id == "c") pig.copy(disabled = true, lifecycle = PigLifecycle.DEAD,
                exitAt = "2026-11-06T12:00:00Z", result = result(FarrowingStatus.FARROWING).copy(disabled = true))
            else if (sowLeft && pig.id == "a") pig.copy(disabled = true)
            else if (parityFixture) pig.copy(parity = if (pig.id == "c") 8 else 2)
            else pig
        }
        val roomPigs = existing + (1..extraAwaiting).map { n ->
            FarrowingPig("extra-$n", "F$n", null, false, TaskPigLocation("Z-A-7-D$n", "u7", "7", "D$n"),
                result(FarrowingStatus.NOT_FARROWING))
        }
        val meta = TaskMetadata("task", PigProfileFixture.scope.farmId, ProductionTaskKind.FARROWING, ProductionTaskStatus.RUNNING,
            null, null, null, null, null, null, TaskBatch("batch", "000034", null, null, emptyList()), null,
            roomPigs.map { TaskPigReference(it.id, false, it.earTag, null, it.location.locationCode, null) }, emptyList(), emptyList(), emptyList())
        val places = HomePlaces.from(Locations(units, emptyList()))
        val task = FarrowingTask(meta.id, meta.farmId, meta.batch.id, if (completed) "COMPLETED" else "RUNNING", roomPigs)
        val scoped = HomeTaskScopeProjector.project(listOf(meta), places, System.currentTimeMillis()).visible.single()
        compose.setContent { SentriAppTheme {
            var show by remember { mutableStateOf(true) }
            val history by model.roomHistory.collectAsState()
            var action by remember { mutableStateOf<FarrowingSharedAction?>(null) }
            var entryId by remember { mutableStateOf("") }
            var result by remember { mutableStateOf<FarrowingBatchReturn?>(null) }
            if (show) FarrowingTaskScreen(scoped, places, setOf("u7"),
                HomeOtherProductionDetailState(PigProfileFixture.lease, meta.id, meta.kind, CachedResult(task, DataSource.CACHE, 1)),
                model, "Asia/Shanghai", HomeSavedWork(2, 0, 0), {}, { if (trackResume) show = false },
                onSharedAction = if (batchPreview) ({ request ->
                    action = request
                    entryId = UUID.randomUUID().toString()
                    true
                }) else null,
                resume = history.room(PigProfileFixture.lease, meta.id, setOf("u7")), visible = action == null,
                batchReturn = result, onBatchReturnConsumed = { result = null }, simulateScanner = false)
            else SentriButton(context.getString(R.string.fr_title), { show = true })
            action?.let { request ->
                val selected = request.pigs.associateBy { it.id }
                InspectionWalkScreen(request.unit, InspectionWalkState(PigProfileFixture.lease, request.unit, selectedPigs = selected),
                    {}, {}, {}, {}, {}, actionEntry = InspectionActionEntry(entryId, request.unit.id, selected.keys, request.action),
                    onActionEntryClosed = { action = null },
                    onActionEntryFinished = { id, record ->
                        result = FarrowingBatchReturn(id, record?.input?.action, record?.changedPigIds?.size ?: 0)
                    })
            }
        } }
        val ready = if (completed) context.getString(R.string.fr_task_finished_farrowing) else if (sowLeft) "C001" else "A001"
        compose.waitUntil(10_000) { compose.onAllNodesWithText(ready).fetchSemanticsNodes().isNotEmpty() }
        return model
    }
    @After fun clean() { models.clear(); cache?.close(); outbox?.close(); context.deleteDatabase(dbName); context.deleteDatabase("$dbName-outbox") }
    @Test fun crossUnitSearchOpensSowAndReturnsWithoutChangingRoomUnit() {
        showRoom()
        shot("room")
        compose.onNodeWithContentDescription(context.getString(R.string.fr_filter)).performClick()
        shot("filter")
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_map)).performClick()
        shot("map")
        compose.onNodeWithTag("farrowing-map-pen:C2").performTouchInput { down(center) }
        compose.mainClock.advanceTimeBy(400)
        compose.waitForIdle()
        compose.onAllNodesWithText("C001").onLast().assertIsDisplayed()
        shot("map-peek")
        compose.onNodeWithTag("farrowing-map-pen:C2").performTouchInput { up() }
        shot("map")
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_overview)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_whole_task_progress)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_current_unit)).assertIsDisplayed()
        shot("overview")
        compose.onNodeWithText(context.getString(R.string.fr_end_early)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_finish_one_sow_first)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_end_metrics)).assertIsDisplayed()
        shot("end-review")
        compose.onNodeWithText(context.getString(R.string.fr_still_farrowing)).performClick()
        compose.onNodeWithText("B001").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_whole_task_progress)).assertIsDisplayed()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_search)).performClick()
        compose.onNodeWithTag("farrowing-search").performTextInput("B001")
        compose.onNode(hasText("B001") and hasClickAction() and !hasSetTextAction()).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_alive_unavailable)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithTag("farrowing-search").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.cancel)).performClick()
        compose.onNodeWithText("A001").assertIsDisplayed()
        compose.onNodeWithText("B001").assertDoesNotExist()
    }
    @Test fun pendingAbortionStaysInTheRoomAndBlocksClosureReview() {
        showRoom(abortion = CommandStatus.QUEUED)
        val waiting = compose.onNodeWithText(context.getString(R.string.fr_abortion_waiting))
        compose.waitUntil(5_000) { waiting.isDisplayed() }
        compose.onNodeWithText("A001").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_overview)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_end_early)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_abortion_blocking, 1)).assertExists()
        compose.onNodeWithText(context.getString(R.string.fr_aborted_count, 1)).assertDoesNotExist()
    }

    @Test fun farmFindCombinesTaskSowsAndReadOnlyProfilesWithoutSwitchingRooms() {
        val base = PigProfileFixture.pig.copy(semen = null, health = null)
        val taskPig = base.copy(id = "a", earTag = "A001", location = base.location?.copy(unitId = "u7"))
        val outside = base.copy(id = "outside", earTag = "A001-X", location = base.location?.copy(unitId = "u8", penLocation = "B3"))
        val another = outside.copy(id = "another", earTag = "A001-Y")
        showRoom(farmFinder = { _, query, offset, cacheOnly ->
            val request = PigProfileRequest(PigFilter(search = query, pageSize = 30), offset = offset)
            val matches = if (offset == 0) listOf(taskPig, outside) else listOf(another)
            CachedResult(PigProfilePage(request, matches, 3),
                if (cacheOnly) DataSource.CACHE else DataSource.NETWORK, 1)
        })
        compose.onNodeWithContentDescription(context.getString(R.string.fr_search)).performClick()
        compose.onNodeWithTag("farrowing-search").performTextInput("A001")
        val find = hasAnyAncestor(hasTestTag("farrowing-find"))
        val external = compose.onNode(hasText("A001-X") and find)
        compose.waitUntil(5_000) { external.isDisplayed() }
        compose.onAllNodes(hasText("A001") and hasClickAction() and !hasSetTextAction() and find).assertCountEquals(1)
        compose.onNodeWithText(context.getString(R.string.fr_search_more)).performScrollTo().performClick()
        compose.waitUntil(5_000) { compose.onNode(hasText("A001-Y") and find).isDisplayed() }
        shot("farm-find-results")
        external.performClick()
        compose.onNodeWithText(context.getString(R.string.fr_scan_outside_task)).assertIsDisplayed()
        shot("farm-find-outside")
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNode(hasText("A001") and hasSetTextAction()).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.cancel)).performClick()
        compose.onNodeWithText("A001").assertIsDisplayed()
        compose.onNodeWithText("B001").assertDoesNotExist()
    }

    @Test fun endReviewOnlyShowsSavedWorkForThisTask() {
        showRoom(enableLocalSave = true, queueVisits = true)
        compose.onNodeWithText(context.getString(R.string.fr_overview)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_end_early)).performClick()
        val waiting = context.getString(R.string.connected_saved_waiting, 1)
        compose.waitUntil(5_000) { compose.onAllNodesWithText(waiting).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText(context.getString(R.string.connected_saved_waiting, 2)).assertDoesNotExist()
        compose.onNodeWithText(waiting).performScrollTo().assertIsDisplayed()
        shot("end-pending-work")
    }

    @Test fun sowDeathIsHeldOnDeviceWithoutChangingTheServerOutcome() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("A001").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.loaded == true }
        compose.onNodeWithContentDescription(context.getString(R.string.fr_death)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_sow_death)).performClick()
        val hold = compose.onNodeWithText(context.getString(R.string.fr_sow_death_record))
        hold.assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.fr_sow_death_prolapse)).performClick()
        hold.assertIsEnabled().performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.OnLongClick)
        compose.waitUntil(5_000) { model.localOutcomeRevision.value > 0 }
        val records = requireNotNull(outbox)
        val lease = PigProfileFixture.lease
        val command = records.list(lease.scope).single()
        assertEquals(FarrowingSowDeathCause.PROLAPSE, (command.input as FarrowingSowDeathInput).cause)
        assertEquals(CommandStatus.QUEUED, command.record.status)
        assertNull(records.claim(QueueContext(lease.scope, lease.revision, true, true), System.currentTimeMillis()))
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.waitUntil(5_000) { compose.onAllNodesWithText("A001").fetchSemanticsNodes().isEmpty() }
        compose.onNodeWithContentDescription(context.getString(R.string.fr_search)).performClick()
        compose.onNodeWithTag("farrowing-search").performTextInput("A001")
        val historyRow = hasText("A001") and !hasSetTextAction()
        compose.waitUntil(5_000) { compose.onNode(historyRow).isDisplayed() }
        compose.onNode(historyRow).performClick()
        compose.onNode(hasText(context.getString(R.string.fr_sow_died)) and
            hasAnyAncestor(hasTestTag("farrowing-sow"))).assertIsDisplayed()
    }

    @Test fun finishedSowDeathKeepsLitterAndAllowsRecordingPigletDeaths() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("C001").performClick()
        compose.waitUntil(5_000) { model.drafts.value["c"]?.loaded == true }
        compose.onNodeWithText(context.getString(R.string.fr_actions)).performClick()
        compose.onNodeWithTag("farrowing-sow-actions").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.wb_production)).assertExists()
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_record_dead)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_sow_death)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_sow_death_found)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_sow_death_record))
            .assertIsEnabled().performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.OnLongClick)
        compose.waitUntil(5_000) { model.localOutcomeRevision.value > 0 }
        val command = requireNotNull(outbox).list(PigProfileFixture.scope).single()
        val death = command.input as FarrowingSowDeathInput
        assertEquals("c", death.pigId)
        assertEquals(FarrowingSowDeathCause.FOUND_DEAD, death.cause)
        assertEquals(com.sentri.nativeapp.inspection.farrowingObservation(pigs.single { it.id == "c" }).toString(), death.baseline)
        assertEquals(CommandStatus.QUEUED, command.record.status)
        compose.onNode(hasText(context.getString(R.string.fr_sow_died)) and
            hasAnyAncestor(hasTestTag("farrowing-sow"))).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_record_dead)).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase,
            context.getString(R.string.fr_dead_crushed))).performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_save)).performClick()
        compose.waitUntil(5_000) { model.drafts.value["c"]?.pending?.size == 1 }
        val followUp = requireNotNull(outbox).list(PigProfileFixture.scope).single { it.input is FarrowingVisitInput }
        assertEquals(setOf(command.record.id), followUp.record.dependsOn)
        compose.onNodeWithText(context.getString(R.string.fr_details)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_log)).performClick()
        compose.onNode(hasText(context.getString(R.string.fr_sow_death_record)) and
            hasAnyAncestor(hasTestTag("farrowing-record-log"))).assertIsDisplayed()
        compose.onNode(hasText(context.getString(R.string.fr_sow_death_found)) and
            hasAnyAncestor(hasTestTag("farrowing-record-log"))).assertIsDisplayed()
        shot("locked-sow-death")
    }

    @Test fun finishedSowRecordsDeathWithoutChangingBornAndUndoRestoresTheDraft() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("C001").performClick()
        val recordDead = compose.onNodeWithText(context.getString(R.string.fr_record_dead))
        compose.waitUntil(5_000) { recordDead.isDisplayed() }
        recordDead.performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase,
            context.getString(R.string.fr_dead_stillborn))).assertExists()
        val increment = compose.onNodeWithContentDescription(
            context.getString(R.string.inspection_count_increase, context.getString(R.string.fr_dead_crushed)))
        increment.performScrollTo().performClick()
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        compose.waitUntil(5_000) { model.drafts.value["c"]?.value?.afterFinish == true }
        recordDead.performClick()
        compose.onNodeWithText(context.getString(R.string.fr_save)).performClick()
        compose.waitUntil(5_000) { model.drafts.value["c"]?.pending?.size == 1 }
        val recorded = model.drafts.value.getValue("c").pending.single().input
        assertTrue(recorded.afterFinish)
        assertEquals(0, recorded.counts.bornAlive)
        assertEquals(0, recorded.counts.deaths.bornDead)
        assertEquals(1, recorded.counts.deaths.crushed)
        compose.onNodeWithText(context.getString(R.string.fr_details)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_log)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_undo)).performClick()
        compose.onNodeWithTag("farrowing-undo-sheet").assertIsDisplayed()
        shot("undo-sheet")
        compose.onAllNodesWithText(context.getString(R.string.fr_undo)).onLast().performClick()
        compose.waitUntil(5_000) { model.drafts.value["c"]?.value?.restoredFrom != null }
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_save)).assertIsEnabled()
        assertEquals(recorded.counts, model.drafts.value.getValue("c").value?.draft)
    }

    @Test fun finishedStillbornAndMummifiedSurviveDraftAndQueueReload() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("C001").performClick()
        val recordDead = compose.onNodeWithText(context.getString(R.string.fr_record_dead))
        compose.waitUntil(5_000) { recordDead.isDisplayed() }
        recordDead.performClick()
        listOf(R.string.fr_dead_stillborn, R.string.fr_dead_mummified).forEach { label ->
            compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase,
                context.getString(label))).performScrollTo().performClick()
        }
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        compose.waitUntil(5_000) { model.drafts.value["c"]?.value?.afterFinish == true && model.drafts.value["c"]?.saving == false }
        recordDead.performClick()
        compose.onNodeWithText(context.getString(R.string.fr_save)).performClick()
        compose.waitUntil(5_000) { model.drafts.value["c"]?.pending?.size == 1 }
        var restored: FarrowingVisitInput? = null
        val reader = kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.Main).launch {
            restored = outbox?.list(PigProfileFixture.scope)?.single()?.input as? FarrowingVisitInput
        }
        try { compose.waitUntil(5_000) { restored != null } } finally { reader.cancel() }
        assertTrue(requireNotNull(restored).afterFinish)
        assertEquals(FarrowingDeaths(stillborn = 1, mummified = 1), restored?.counts?.deaths)
    }

    @Test fun finishRetainsQueueDependenciesWithoutInlineSyncOrWithdrawal() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("A001").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.loaded == true }
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase,
            context.getString(R.string.fr_birth_alive))).performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.saving == false }
        compose.onNodeWithTag("farrowing-visit-save").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.pending?.size == 1 }
        listOf("minus" to "back", "alive" to "finish", "death" to "actions").forEach { (counter, footer) ->
            val upper = compose.onNodeWithTag("farrowing-count-$counter").fetchSemanticsNode().boundsInRoot
            val lower = compose.onNodeWithTag("farrowing-footer-$footer").fetchSemanticsNode().boundsInRoot
            assertEquals(upper.left, lower.left, 1f)
            assertEquals(upper.right, lower.right, 1f)
        }
        val left = compose.onNodeWithTag("farrowing-count-minus").fetchSemanticsNode().boundsInRoot
        val right = compose.onNodeWithTag("farrowing-count-death").fetchSemanticsNode().boundsInRoot
        val middle = compose.onNodeWithTag("farrowing-count-alive").fetchSemanticsNode().boundsInRoot
        assertEquals(left.width, right.width, 1f)
        assertTrue(middle.width > left.width * 2)
        shot("record-footer-aligned")
        compose.onNodeWithText(context.getString(R.string.fr_finish)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_yes)).performScrollTo().performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.saving == false }
        shot("finish-form")
        compose.onNodeWithTag("farrowing-finish-hold").assertIsEnabled()
            .performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.OnLongClick)
        val locked = compose.onNodeWithTag("farrowing-locked-card", useUnmergedTree = true)
        compose.waitUntil(5_000) { locked.isDisplayed() }
        compose.onNodeWithText(context.getString(R.string.fr_finish_local_pending)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.fr_finish_withdraw)).assertDoesNotExist()
        val scope = PigProfileFixture.scope
        val commands = requireNotNull(outbox)
        val rows = commands.list(scope)
        val visit = rows.single { it.input is FarrowingVisitInput }
        val finish = rows.single { it.input is FarrowingFinishInput }
        assertEquals(setOf(visit.record.id), finish.record.dependsOn)
        val intent = finish.input as FarrowingFinishInput
        assertEquals(1, intent.born)
        assertEquals(1, intent.alive)
        assertTrue(intent.details.assisted)
        assertNull(commands.claim(QueueContext(scope, PigProfileFixture.lease.revision, true, true), System.currentTimeMillis()))
        compose.onNodeWithTag("farrowing-locked-card", useUnmergedTree = true).performClick()
        compose.onNodeWithTag("farrowing-finish-fact-weak").performScrollTo().assertTextEquals("0")
        compose.onNodeWithTag("farrowing-finish-fact-deformed").assertTextEquals("0")
        compose.onNodeWithTag("farrowing-finish-fact-assisted").assertTextEquals(context.getString(R.string.fr_yes))
        compose.onNodeWithTag("farrowing-finish-fact-weight").assertTextEquals("—")
        compose.onNode(hasText(context.getString(R.string.fr_pending_visit)) and hasAnyAncestor(hasTestTag("farrowing-at-finish")))
            .assertDoesNotExist()
        compose.onNodeWithTag("farrowing-against-batch").performScrollTo().assertIsDisplayed()
        compose.onNodeWithTag("farrowing-against-self").performScrollTo().assertIsDisplayed()
        shot("details-comparisons")
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_finish_withdraw)).assertDoesNotExist()
        assertEquals(CommandStatus.QUEUED, commands.list(scope).single { it.input is FarrowingFinishInput }.record.status)
        assertEquals(CommandStatus.QUEUED, commands.list(scope).single { it.input is FarrowingVisitInput }.record.status)
    }

    @Test fun localFinishOpensPigletsAndAllowsDeathBeforeMovingTheRemainingStock() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("A001").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.loaded == true }
        repeat(4) {
            compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase,
                context.getString(R.string.fr_birth_alive))).performClick()
            compose.waitUntil(5_000) { model.drafts.value["a"]?.saving == false }
        }
        compose.onNodeWithTag("farrowing-visit-save").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.pending?.size == 1 }
        compose.onNodeWithText(context.getString(R.string.fr_finish)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_yes)).performScrollTo().performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.saving == false }
        compose.onNodeWithTag("farrowing-finish-hold").performSemanticsAction(
            androidx.compose.ui.semantics.SemanticsActions.OnLongClick)
        compose.waitUntil(5_000) { compose.onNodeWithTag("farrowing-piglets-card").isDisplayed() }
        compose.onNodeWithTag("farrowing-footer-record-dead").assertIsEnabled()
        shot("local-finish-piglets")
        compose.onNodeWithTag("farrowing-footer-record-dead").performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase,
            context.getString(R.string.fr_dead_crushed))).performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_save)).performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.pending?.size == 2 }
        val commands = requireNotNull(outbox)
        val scope = PigProfileFixture.scope
        val finish = commands.list(scope).single { it.input is FarrowingFinishInput }
        val death = commands.list(scope).single { (it.input as? FarrowingVisitInput)?.afterFinish == true }
        assertTrue(finish.record.id in death.record.dependsOn)
        assertEquals(4, (finish.input as FarrowingFinishInput).born)
        assertEquals(0, (death.input as FarrowingVisitInput).counts.bornAlive)
        compose.onNodeWithText(context.getString(R.string.fr_piglets)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglets_available, 3L)).assertIsDisplayed()
        shot("local-finish-piglets-list")
        compose.onNodeWithTag("farrowing-piglet-quantity").performTextInput("1")
        compose.onNodeWithTag("farrowing-piglet-quantity").performImeAction()
        compose.onNodeWithText(context.getString(R.string.fr_piglet_actions, 1L)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_move_piglets)).performClick()
        compose.onNodeWithTag("pen-map-B1").performClick()
        compose.onNodeWithText(context.getString(R.string.move_review)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_disposition_save)).performClick()
        compose.waitUntil(5_000) {
            compose.onNodeWithText(context.getString(R.string.fr_piglets_reserved, 1L)).isDisplayed()
        }
        val movement = commands.list(scope).single { it.input is FarrowingPigletDisposition }
        assertTrue(movement.record.dependsOn.containsAll(setOf(finish.record.id, death.record.id)))
        assertEquals(4, (movement.input as FarrowingPigletDisposition).unidentifiedOnRecord)
        var remaining: Int? = null
        val source = FarrowingTaskProjection.from(FarrowingTask("task", scope.farmId, "batch", "RUNNING", pigs),
            System.currentTimeMillis(), "Asia/Shanghai").rows.first { it.pig.id == "a" }
        val reader = kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.Main).launch {
            remaining = model.readAvailablePiglets(source).untagged
        }
        try { compose.waitUntil(5_000) { remaining != null }; assertEquals(2, remaining) }
        finally { reader.cancel() }
        assertNull(commands.claim(QueueContext(scope, PigProfileFixture.lease.revision, true, true), System.currentTimeMillis()))
    }

    @Test fun endReviewFindsAndResolvesPersistedDraftInAnotherUnit() {
        val model = showRoom(closureDrafts = true)
        val review = kotlinx.coroutines.runBlocking {
            model.readQueueReview(PigProfileFixture.lease, "task", "batch", checkDrafts = true)
        }
        assertEquals(setOf("b"), review.draftSows)
        assertEquals(setOf("a"), review.pending.single().pigIds)
        compose.onNodeWithText(context.getString(R.string.fr_overview)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_end_early)).performClick()
        val drafts = compose.onNodeWithText(context.getString(R.string.fr_end_drafts))
        compose.waitUntil(5_000) { drafts.isDisplayed() }
        shot("end-unsaved-drafts")
        drafts.performClick()
        compose.onNodeWithText("Unit 8").assertIsDisplayed()
        compose.onNode(hasText("A001") and hasAnyAncestor(isDialog())).assertDoesNotExist()
        compose.onNodeWithText("B001").performClick()
        val clear = compose.onNodeWithText(context.getString(R.string.fr_clear))
        compose.waitUntil(5_000) { clear.isDisplayed() }
        clear.performClick()
        compose.waitUntil(5_000) { model.drafts.value["b"]?.saving == false }
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        val empty = compose.onNodeWithText(context.getString(R.string.fr_end_no_drafts))
        compose.waitUntil(5_000) { empty.isDisplayed() }
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        drafts.assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.connected_saved_waiting, 1)).performScrollTo().assertIsDisplayed()
    }

    @Test fun confirmedAbortionIsListedUnderExitedSowsAndOpensLocalCause() {
        showRoom(abortion = CommandStatus.SYNCED, sowLeft = true)
        compose.onNodeWithText("A001").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.fr_overview)).performClick()
        val outcome = compose.onNodeWithText(context.getString(R.string.fr_aborted_count, 1))
        compose.waitUntil(5_000) { compose.onAllNodesWithText(context.getString(R.string.fr_aborted_count, 1)).fetchSemanticsNodes().isNotEmpty() }
        outcome.performScrollTo()
        outcome.performClick()
        compose.onNodeWithText("A001").performClick()
        compose.onNodeWithTag("farrowing-record-log").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_production_log)).assertIsDisplayed()
        compose.onNodeWithText("Observed cause", substring = true).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.arecord_event_synced), substring = true).assertIsDisplayed()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_production_log)).assertDoesNotExist()
        compose.onNodeWithText("A001").assertIsDisplayed()
    }

    @Test fun openingScanFromSearchAndBackKeepsTheQuery() {
        showRoom()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_search)).performClick()
        compose.onNodeWithTag("farrowing-search").performTextInput("B001")
        shot("search")
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_scan)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_scan_tags)).assertIsDisplayed()
        shot("scan")
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNode(hasText("B001") and hasSetTextAction()).assertIsDisplayed()
    }
    @Test fun savedLocalVisitAppearsInTheActiveRoomBeforeItSyncs() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("A001").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.loaded == true }
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase,
            context.getString(R.string.fr_birth_alive))).performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.saving == false }
        compose.onNodeWithTag("farrowing-visit-save").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.pending?.size == 1 }
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_room_local_active)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_room_local_alive, 1)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_active)).performClick()
        compose.onNodeWithText("A001").assertIsDisplayed()
        compose.onNodeWithText("C001").assertDoesNotExist()
        assertEquals(CommandStatus.QUEUED, model.drafts.value.getValue("a").pending.single().status)
    }

    @Test fun visitIsKeptAcrossDrawerCloseAndNeverShownAsUploaded() {
        val model = showRoom(visitPhotoPicker = true)
        compose.onNodeWithText("A001").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.loaded == true }
        val aliveFigure = compose.onNodeWithTag("farrowing-alive-figure", useUnmergedTree = true)
        val emptyHeight = aliveFigure.fetchSemanticsNode().boundsInRoot.height
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase, context.getString(R.string.fr_birth_alive))).performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.saving == false && model.drafts.value["a"]?.value?.draft?.bornAlive == 1 }
        compose.onNodeWithText(context.getString(R.string.fr_save)).assertIsNotEnabled()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_death)).performClick()
        val addPhotos = compose.onNodeWithContentDescription(context.getString(R.string.fr_mortality_photo_add))
        addPhotos.performScrollTo().assertIsNotEnabled()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase, context.getString(R.string.fr_dead_crushed))).performScrollTo().performClick()
        addPhotos.performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_mortality_photo_camera)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_mortality_photo_library)).assertIsDisplayed()
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        shot("death")
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        assertEquals(0, model.drafts.value["a"]?.value?.draft?.deaths?.crushed)
        compose.onNodeWithContentDescription(context.getString(R.string.fr_death)).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase, context.getString(R.string.fr_dead_crushed))).performScrollTo().performClick()
        compose.onAllNodesWithText(context.getString(R.string.fr_done)).onLast().performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_decrease, context.getString(R.string.fr_birth_alive))).assertIsNotEnabled()
        assertEquals(1, model.drafts.value["a"]?.value?.draft?.bornAlive)
        assertEquals(emptyHeight, aliveFigure.fetchSemanticsNode().boundsInRoot.height, 1f)
        shot("visit")
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithText("A001").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_draft_births, 1)).assertIsDisplayed()
        assertEquals(1, model.drafts.value["a"]?.value?.draft?.bornAlive)
    }
    @Test fun detailsAndLogReturnToTheOriginalSowDrawer() {
        showRoom()
        compose.onNodeWithText("C001").performClick()
        shot("finished")
        compose.onNodeWithText(context.getString(R.string.fr_details)).performClick()
        compose.onNodeWithTag("farrowing-record-details").assertIsDisplayed()
        shot("details")
        compose.onNodeWithTag("farrowing-sow").assertExists()
        compose.onNodeWithText(context.getString(R.string.fr_log)).performClick()
        compose.onNodeWithTag("farrowing-record-log").assertIsDisplayed()
        shot("log")
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithTag("farrowing-record-details").assertIsDisplayed()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithTag("farrowing-sow").assertIsDisplayed()
    }

    @Test fun finishedLitterComparesTheCurrentAndTwoPreviousRecords() {
        showRoom(history = { _, pig, task, _, cacheOnly ->
            assertEquals("c", pig)
            assertEquals("task", task)
            CachedResult(FarrowingHistory(4, listOf(
                FarrowingPastLitter("prev1", "2026-04-04T09:00:00Z", 12),
                FarrowingPastLitter("prev2", "2025-11-16T09:00:00Z", 11),
            )), if (cacheOnly) DataSource.CACHE else DataSource.NETWORK, 1)
        })
        compose.onNodeWithText("C001").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_details)).performClick()
        compose.onNodeWithTag("farrowing-against-self").performScrollTo().assertIsDisplayed()
        val chart = hasAnyAncestor(hasTestTag("farrowing-against-self"))
        compose.waitUntil(5_000) { compose.onNode(hasText("12") and chart).isDisplayed() }
        compose.onNode(hasText("11") and chart).assertExists()
    }
    @Test fun saveKeepsVisitInTheOutboxWithoutAnyEligibleTransport() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("A001").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.loaded == true }
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase, context.getString(R.string.fr_birth_alive))).performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.saving == false }
        compose.onNodeWithTag("farrowing-visit-save").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.pending?.size == 1 }
        compose.onNodeWithText(context.getString(R.string.fr_pending_visits, 1)).assertIsDisplayed()
        compose.onNodeWithTag("farrowing-visit-save").assertDoesNotExist()
        val scope = PigProfileFixture.scope
        val network = QueueContext(scope, 1, authenticated = true, goodNetwork = true)
        val reopened = SqliteCommandQueue(context, "$dbName-outbox")
        reopened.use { queue ->
            val command = queue.list(scope).single()
            assertEquals(CommandStatus.QUEUED, command.record.status)
            assertEquals(1, (command.input as FarrowingVisitInput).counts.bornAlive)
            assertNull(queue.claim(network, System.currentTimeMillis()))
            assertNull(queue.claimOperations(network, System.currentTimeMillis(), setOf(command.input.operationName)))
        }
        compose.onNodeWithText(context.getString(R.string.fr_details)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_litter_born, 1)).assertIsDisplayed()
        shot("litter-pending")
        compose.onNodeWithText(context.getString(R.string.fr_log)).performClick()
        compose.onNode(hasText(context.getString(R.string.fr_pending_visit), substring = true) and
            hasAnyAncestor(hasTestTag("farrowing-record-log"))).assertIsDisplayed()
        shot("pending-log")
        compose.onNodeWithText(context.getString(R.string.fr_undo)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_undo_question)).assertIsDisplayed()
        compose.onAllNodesWithText(context.getString(R.string.fr_undo_figure, 1, 0)).assertCountEquals(2)
        shot("undo-figures")
        compose.onAllNodesWithText(context.getString(R.string.fr_undo)).onLast().performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.visits?.singleOrNull()?.status == CommandStatus.CANCELLED }
        compose.onNodeWithText(context.getString(R.string.fr_withdrawn), substring = true).assertIsDisplayed()
        assertEquals(CommandStatus.CANCELLED, outbox?.list(scope)?.single()?.record?.status)
        val withdrawn = requireNotNull(model.drafts.value["a"]?.visits?.single())
        assertNotNull(withdrawn.withdrawnAt)
        SqliteCommandQueue(context, "$dbName-outbox").use { queue ->
            assertEquals(withdrawn.withdrawnAt, queue.cancellationTimes(scope, setOf(withdrawn.queueId))[withdrawn.queueId])
            assertTrue(queue.cancellationTimes(scope.copy(farmId = "other"), setOf(withdrawn.queueId)).isEmpty())
        }
        fun returnToDraft() {
            compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
            compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
            compose.onNodeWithTag("farrowing-visit-save").assertIsDisplayed()
        }
        fun openLog() {
            compose.onNodeWithText(context.getString(R.string.fr_details)).performClick()
            compose.onNodeWithText(context.getString(R.string.fr_log)).performClick()
        }
        fun undoCurrent() {
            compose.onNodeWithText(context.getString(R.string.fr_undo)).performClick()
            compose.onAllNodesWithText(context.getString(R.string.fr_undo)).onLast().performClick()
            compose.waitUntil(5_000) { model.drafts.value["a"]?.value?.restoredFrom != null }
        }
        assertEquals(1, model.drafts.value["a"]?.value?.draft?.bornAlive)
        returnToDraft()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase, context.getString(R.string.fr_birth_alive))).performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.saving == false }
        compose.onNodeWithTag("farrowing-visit-save").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.pending?.singleOrNull()?.input?.counts?.bornAlive == 2 }
        openLog()
        compose.onNodeWithText(context.getString(R.string.fr_visit_corrected)).assertIsDisplayed()
        val was = context.getString(R.string.fr_visit_was, context.getString(R.string.fr_draft_births, 1))
        compose.onNodeWithText(was).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_withdrawn), substring = true).assertDoesNotExist()
        shot("undo-corrected")

        undoCurrent()
        returnToDraft()
        compose.onNodeWithTag("farrowing-visit-save").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.pending?.size == 1 }
        openLog()
        compose.onAllNodesWithText(was).assertCountEquals(1)
        undoCurrent()
        returnToDraft()
        compose.onNodeWithText(context.getString(R.string.fr_clear)).performClick()
        compose.onNodeWithTag("farrowing-visit-save").assertDoesNotExist()
        openLog()
        compose.onNodeWithText(context.getString(R.string.fr_withdrawn), substring = true).assertIsDisplayed()
        assertTrue(outbox?.list(scope).orEmpty().all { it.record.status == CommandStatus.CANCELLED })
    }

    @Test fun batchCancelRestoresSelectionAndPreviewSaveReturnsAReceipt() {
        showRoom(batchPreview = true)
        compose.onNodeWithContentDescription(context.getString(R.string.fr_actions)).performClick()
        compose.onNodeWithTag("farrowing-action-NOTE").performClick()
        val inPicker = hasAnyAncestor(hasTestTag("farrowing-batch-pick"))
        val first = compose.onNode(hasText("A001") and inPicker)
        compose.waitUntil(5_000) { first.isDisplayed() }
        first.performClick()
        compose.onNode(hasText("C001") and inPicker).performClick()
        val next = compose.onNodeWithText(context.getString(R.string.fr_next_pigs, 2))
        next.performClick()
        compose.waitUntil(5_000) { compose.onNodeWithTag("verify-note").isDisplayed() }
        compose.onAllNodesWithText(context.getString(R.string.home_back)).onLast().performClick()
        compose.waitUntil(5_000) { next.isDisplayed() }
        compose.onNodeWithTag("farrowing-batch-receipt").assertDoesNotExist()

        next.performClick()
        compose.waitUntil(5_000) { compose.onNodeWithTag("verify-note").isDisplayed() }
        compose.onNodeWithTag("verify-note").performTextInput("Check again at the next walk")
        compose.onNodeWithTag("verify-save").performClick()
        compose.waitUntil(5_000) { compose.onNodeWithTag("farrowing-batch-receipt").isDisplayed() }
        compose.onNodeWithText(context.getString(R.string.fr_batch_result,
            context.getString(com.sentri.nativeapp.inspection.verifyActionLabel(InspectionVerifyAction.NOTE)), 2)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_batch_result_preview)).assertIsDisplayed()
        shot("batch-preview-receipt")
        compose.waitUntil(6_000) { !compose.onNodeWithTag("farrowing-batch-receipt").isDisplayed() }
    }

    @Test fun pigletMortalityStaysOnDeviceAndReservesTheReportedStock() {
        val database = SqliteSnapshotCache(context, dbName).also { cache = it }
        val queue = SqliteCommandQueue(context, "$dbName-outbox").also { outbox = it }
        val lease = PigProfileFixture.lease
        val model = FarrowingTaskViewModel(FarrowingVisitDraftStore(database, {}), {}, queue = queue,
            mortalityPhotos = FarrowingMortalityPhotoStore(context))
            .also { models.put("mortality", it); it.bind(lease, "task") }
        val task = FarrowingTask("task", lease.scope.farmId, "batch", "RUNNING", pigs)
        val row = FarrowingTaskProjection.from(task, System.currentTimeMillis(), "Asia/Shanghai").rows.single { it.pig.id == "c" }
        lateinit var reopen: () -> Unit
        compose.setContent {
            var screen by remember { mutableIntStateOf(0) }
            SideEffect { reopen = { screen++ } }
            key(screen) { SentriAppTheme { FarrowingMortalityRecords(row, lease, task.id, model, {}, {}) } }
        }
        compose.waitUntil(5_000) { compose.onNodeWithText("P-101").isDisplayed() }
        compose.onNodeWithTag("farrowing-piglet-select:1").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_mortality_title)).performClick()
        compose.onNodeWithTag("farrowing-mortality").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_mortality_save_count, 1L)).assertIsNotEnabled()
        compose.onNodeWithContentDescription(context.getString(R.string.inspection_count_increase,
            context.getString(R.string.fr_mortality_anonymous))).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_mortality_cause) + ": " +
            context.getString(R.string.fr_mortality_pick)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_dead_crushed)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_mortality_photo_add)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_mortality_photo_camera)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_mortality_photo_library)).assertIsDisplayed()
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        shot("piglet-mortality")
        compose.onNodeWithText(context.getString(R.string.fr_mortality_save_count, 2L)).performClick()
        compose.waitUntil(5_000) { queue.list(lease.scope).size == 1 }
        compose.runOnIdle { reopen() }
        compose.waitUntil(5_000) { compose.onNodeWithText(context.getString(R.string.fr_mortality_pending)).isDisplayed() }
        compose.onNodeWithText("P-101").assertDoesNotExist()
        shot("piglet-mortality-pending")

        SqliteCommandQueue(context, "$dbName-outbox").use { reopened ->
            val entry = reopened.list(lease.scope).single()
            val input = entry.input as FarrowingMortalityInput
            assertEquals(listOf(MortalityIdentity(1, "P-101", "N-101")), input.identified)
            assertEquals(1, input.unidentified)
            assertEquals(PigletMortalityCause.CRUSHED, input.cause)
            assertEquals(CommandStatus.QUEUED, entry.record.status)
            val network = QueueContext(lease.scope, 1, authenticated = true, goodNetwork = true)
            assertNull(reopened.claim(network, System.currentTimeMillis()))
            assertNull(reopened.claimOperations(network, System.currentTimeMillis(), setOf(input.operationName)))
            assertTrue(reopened.list(lease.scope.copy(farmId = "other")).isEmpty())
            fun rejected(candidate: FarrowingMortalityInput) = runCatching {
                reopened.enqueue(lease.scope, UUID.randomUUID().toString(), candidate, emptySet(), System.currentTimeMillis())
            }.isFailure
            assertTrue(rejected(input))
            assertTrue(rejected(input.copy(identified = emptyList(), unidentified = 2)))
            assertTrue(rejected(input.copy(identified = emptyList(), baseline = "changed")))
        }
    }

    @Test fun completedSowOpensLitterAndReviewsFosterAndRegisteredPenWithoutChangingStock() {
        showRoom()
        compose.onNodeWithText("C001").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglets)).performClick()
        compose.onNodeWithTag("farrowing-piglets").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_piglets_recorded, 3L)).assertIsDisplayed()
        compose.onNodeWithText("P-101").performClick()
        val quantity = compose.onNodeWithTag("farrowing-piglet-quantity")
        quantity.performTextInput("3")
        compose.onNodeWithText(context.getString(R.string.fr_piglet_quantity_range, 2)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_piglet_actions, 1L)).assertIsNotEnabled()
        quantity.performTextReplacement("1")
        quantity.performImeAction()
        shot("piglet-selection")
        compose.onNodeWithText(context.getString(R.string.fr_piglet_actions, 2L)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_foster_destination_hint)).assertIsDisplayed()
        shot("piglet-actions")
        compose.onNodeWithText(context.getString(R.string.fr_foster_piglets)).performClick()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_scan)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_batch_wait_reader)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_stop)).performClick()
        compose.onNodeWithTag("farrowing-foster-search").performTextInput("B001")
        compose.onNode(hasText("B001") and hasClickAction() and !hasSetTextAction()).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglets_selected, 2L)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_disposition_save)).assertDoesNotExist()
        shot("piglet-foster-review")
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglet_actions, 2L)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_move_piglets)).performClick()
        compose.onNodeWithTag("pen-map-A1").performClick()
        compose.onNodeWithText(context.getString(R.string.move_review)).performClick()
        compose.onNodeWithText(context.getString(R.string.inspection_scan_transfer_submit)).assertIsNotEnabled()
        shot("piglet-move-review")
        compose.onAllNodes(hasText(context.getString(R.string.fr_back)) and hasAnyAncestor(isDialog())).onLast().performClick()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onAllNodes(hasText(context.getString(R.string.fr_back)) and hasAnyAncestor(isDialog())).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglets_recorded, 3L)).assertIsDisplayed()
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithTag("farrowing-sow").assertIsDisplayed()
    }
    @Test fun sowDispositionStaysPendingAndBlocksConflictingCountsUntilWithdrawn() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("A001").performClick()
        compose.waitUntil(5_000) { model.drafts.value["a"]?.loaded == true }
        compose.onNode(hasContentDescription(context.getString(R.string.fr_actions)) and isEnabled()).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_sow_remove_batch)).performScrollTo().performClick()
        compose.onNodeWithTag("farrowing-disposition-save").assertIsNotEnabled()
        compose.onNodeWithText(context.getString(R.string.fr_disposition_assignment)).performClick()
        compose.onNodeWithTag("farrowing-disposition-save").performClick()
        compose.waitUntil(5_000) {
            compose.onNodeWithText(context.getString(R.string.fr_disposition_pending)).isDisplayed()
        }
        val scope = PigProfileFixture.scope
        val queue = requireNotNull(outbox)
        val saved = queue.list(scope).single()
        val input = saved.input as FarrowingSowDispositionInput
        assertEquals("a", input.pigId)
        assertEquals("batch", input.batchId)
        assertEquals(FarrowingSowDispositionKind.REMOVE_FROM_BATCH, input.kind)
        assertEquals(FarrowingSowDispositionReason.ASSIGNMENT, input.reason)
        assertEquals(input, CommandPayloadCodec.decode(CommandPayloadCodec.VERSION, CommandPayloadCodec.encode(input)))
        assertNull(queue.claim(QueueContext(scope, PigProfileFixture.lease.revision, true, true), System.currentTimeMillis()))
        assertTrue(runCatching {
            queue.enqueue(scope, "conflicting-count", FarrowingVisitInput("task", "a", input.baseline,
                FarrowingVisitDraft(1)), emptySet(), System.currentTimeMillis())
        }.isFailure)
        shot("sow-disposition-pending")
        compose.onNodeWithTag("farrowing-disposition-save").performClick()
        compose.waitUntil(5_000) { queue.list(scope).single().record.status == CommandStatus.CANCELLED }

    }

    @Test fun pigletFosterAndPenMoveStayPendingAndReleaseSelectionsOnWithdrawal() {
        val model = showRoom(enableLocalSave = true)
        compose.onNodeWithText("C001").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglets)).performClick()
        compose.onNodeWithText("P-101").performClick()
        compose.onNodeWithTag("farrowing-piglet-quantity").performTextInput("1")
        compose.onNodeWithTag("farrowing-piglet-quantity").performImeAction()
        compose.onNodeWithText(context.getString(R.string.fr_piglet_actions, 2L)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_foster_piglets)).performClick()
        compose.onNodeWithTag("farrowing-foster-search").performTextInput("B001")
        compose.onNode(hasText("B001") and hasClickAction() and !hasSetTextAction()).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_disposition_save)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglets_reserved, 2L)).assertIsDisplayed()
        val queue = requireNotNull(outbox)
        val scope = PigProfileFixture.scope
        val saved = queue.list(scope).single()
        val input = saved.input as FarrowingPigletDisposition
        assertEquals("c", input.sourcePigId)
        assertEquals("b", (input.destination as FarrowingPigletDestination.Sow).pigId)
        assertEquals(2L, input.total)
        assertEquals(setOf("b", "c"), input.targetPigIds)
        assertNull(queue.claim(QueueContext(scope, PigProfileFixture.lease.revision, true, true), System.currentTimeMillis()))
        val mortality = FarrowingMortalityInput("task", "c", input.baseline, 2, input.identified, 0, PigletMortalityCause.UNKNOWN)
        assertTrue(runCatching { queue.enqueue(scope, "duplicate-piglet", mortality, emptySet(), 1) }.isFailure)
        assertTrue(runCatching { queue.enqueue(scope, "excess-piglets", mortality.copy(identified = emptyList(), unidentified = 2), emptySet(), 1) }.isFailure)
        shot("piglet-foster-pending")
        compose.onNodeWithText(context.getString(R.string.fr_piglets_selected, 2L)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_disposition_withdraw)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglets_recorded, 3L)).assertIsDisplayed()
        assertEquals(CommandStatus.CANCELLED, queue.list(scope).single().record.status)
        compose.onNodeWithText("P-101").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglet_actions, 1L)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_move_piglets)).performClick()
        compose.onNodeWithTag("pen-map-C2").assertIsNotEnabled()
        compose.onNodeWithTag("pen-map-A1").performClick()
        compose.onNodeWithText(context.getString(R.string.move_review)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_disposition_save)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_piglets_reserved, 1L)).assertIsDisplayed()
        val movement = queue.list(scope).single { it.record.status == CommandStatus.QUEUED }.input as FarrowingPigletDisposition
        assertEquals("u7", (movement.destination as FarrowingPigletDestination.Pen).unitId)
        assertEquals("A1", (movement.destination as FarrowingPigletDestination.Pen).code)
        assertNull(queue.claim(QueueContext(scope, PigProfileFixture.lease.revision, true, true), System.currentTimeMillis()))
        kotlinx.coroutines.runBlocking { assertEquals(listOf(movement), model.readDispositions("c").map { it.input }) }
        shot("piglet-move-pending")
    }

    @Test fun sowActionsDoNotOfferPigletProcessingOrIdentityChanges() {
        showRoom(enableLocalSave = true)
        compose.onNodeWithText("C001").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_actions)).performClick()
        compose.onNodeWithTag("farrowing-sow-actions").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_piglet_processing)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.fr_identity_add)).assertDoesNotExist()
    }

    @Test fun tallPenMapStartsAtTheCurrentPenAndWholeRoomReturnsToItsRange() {
        val codes = ('A'..'D').flatMap { lane -> (1..40).map { "$lane$it" } }
        val roster = HomeUnitPenRoster("u7", codes.size, 0,
            codes.mapIndexed { index, code -> HomePenCount(code, index + 1, 1) },
            codes.mapIndexed { index, code -> HomeRegisteredPen(index + 1, code, index + 1) })
        val rows = codes.mapIndexed { index, code ->
            val pig = pigs.first().copy(id = code, earTag = "S-$code", location = TaskPigLocation(code, "u7", "7", code))
            FarrowingRoomRow(pig, if (index % 5 == 0) FarrowingRoomStatus.ACTIVE else FarrowingRoomStatus.AWAITING,
                if (index % 7 == 0) -1 else 3, 0, 0)
        }
        var selected: String? = null
        compose.setContent { SentriAppTheme { FarrowingPenMapSheet(roster, false, rows, rows, "C35", {}, {}, { pen, _ -> selected = pen }) } }
        compose.onNodeWithTag("farrowing-map-pen:C35").assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.pen_map_whole)).performClick()
        compose.onNodeWithTag("farrowing-map-pen:group:registered:111").assertIsDisplayed()
        shot("pen-map-whole")
        compose.onNodeWithTag("farrowing-map-pen:group:registered:111").performClick()
        compose.onNodeWithTag("farrowing-map-pen:C31").assertIsDisplayed().performClick()
        assertEquals("C31", selected)
    }

    @Test fun activeSowFosterChoosesTheOtherSowBeforePiglets() {
        showRoom()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_search)).performClick()
        compose.onNodeWithTag("farrowing-search").performTextInput("B001")
        compose.onNode(hasText("B001") and hasClickAction() and !hasSetTextAction()).performClick()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_actions)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_foster_piglets)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_send_piglets)).performClick()
        compose.onNodeWithTag("farrowing-foster-search").performTextInput("C001")
        compose.onNode(hasText("C001") and hasClickAction() and !hasSetTextAction()).performClick()
        val pen = context.getString(R.string.inspection_pen_code, "C2")
        compose.onNodeWithText(context.getString(R.string.fr_foster_to, "C001 · $pen")).assertIsDisplayed()
        compose.onNodeWithText("P-101").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_foster_review_selection, 1L)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_foster_service_needed)).assertIsDisplayed()
        shot("piglet-active-send-review")
        compose.onAllNodesWithText(context.getString(R.string.fr_back)).onLast().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_foster_review_selection, 1L)).assertIsEnabled()
    }

    @Test fun roomExitKeepsTheLastPenAndRestoresTheLensInANewComposition() {
        val model = showRoom(trackResume = true, extraAwaiting = 10)
        compose.onNodeWithText(context.getString(R.string.fr_awaiting)).performClick()
        compose.onNodeWithText("F10").performScrollTo().performClick()
        compose.onNodeWithText(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithTag("farrowing-task-room").assertDoesNotExist()
        val lease = PigProfileFixture.lease
        val history = model.roomHistory.value
        val room = requireNotNull(history.room(lease, "task", setOf("u7")))
        assertEquals("awaiting", room.lens)
        assertEquals("D10", room.lastPen)
        assertTrue(room.scrollOffset > 0)
        assertEquals(11, room.awaiting)
        assertEquals(1, room.done)
        assertNull(history.room(lease, "task", setOf("u8")))
        assertNull(history.room(lease.copy(revision = lease.revision + 1), "task", setOf("u7")))
        compose.onNodeWithText(context.getString(R.string.fr_title)).performClick()
        compose.waitUntil(10_000) { compose.onAllNodesWithText("A001").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("C001").assertDoesNotExist()
        compose.onNodeWithText("F10").assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_filter)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_overview)).assertIsNotDisplayed()
        shot("room-resumed")
        compose.onNodeWithText(context.getString(R.string.fr_all)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_overview)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_map)).performClick()
        compose.onNodeWithTag("farrowing-map-pen:C2").performClick()
        compose.onNodeWithText("C001").assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_filter)).assertIsDisplayed()
        shot("room-map-landing")
    }

    @Test fun completedTaskFromFreshDetailOpensReadOnlyReceipt() {
        showRoom(completed = true)
        compose.onNodeWithText(context.getString(R.string.fr_task_ended)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_task_unclassified)).assertIsDisplayed()
        compose.onNodeWithTag("farrowing-task-room").assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.fr_map)).assertDoesNotExist()
        shot("task-receipt")
    }

    @Test fun parityRangeKeepsSixPlusAndRestoresAfterReturningToRoom() {
        showRoom(trackResume = true, extraAwaiting = 1, parityFixture = true)
        compose.onNodeWithText(context.getString(R.string.fr_sow_parity, 2)).assertIsDisplayed()
        compose.onNodeWithText("F1").assertIsDisplayed()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_filter)).performClick()
        val thumb = hasAnyAncestor(hasTestTag("farrowing-parity-range")) and
            SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsActions.SetProgress)
        compose.onAllNodes(thumb, useUnmergedTree = true).onFirst()
            .performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.SetProgress) { it(6f) }
        compose.onNodeWithText(context.getString(R.string.fr_show, 1)).assertIsDisplayed()
        shot("parity-filter")
        compose.onNodeWithText(context.getString(R.string.fr_show, 1)).performClick()
        compose.onNodeWithText("C001").assertIsDisplayed()
        compose.onNodeWithText("A001").assertDoesNotExist()
        compose.onNodeWithText("F1").assertDoesNotExist()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_back)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_title)).performClick()
        compose.waitUntil(5_000) { compose.onNodeWithText("C001").isDisplayed() }
        compose.onNodeWithText("A001").assertDoesNotExist()
    }

    @Test fun farrowingSnapshotReadsBothOldAndNewLifecycleFields() {
        val sow = pigs.first().copy(lifecycle = PigLifecycle.DEAD, exitAt = "2026-11-06T12:00:00Z", parity = 0)
        val task = FarrowingTask("task", PigProfileFixture.scope.farmId, "batch", "RUNNING", listOf(sow))
        val codec = ProductionTaskCodecs.farrowing
        val encoded = codec.encode(task)
        assertEquals(task, codec.decode(encoded))
        val legacy = org.json.JSONObject(encoded)
        legacy.getJSONObject("task").getJSONArray("pigs").getJSONObject(0).apply {
            remove("parity")
        }
        assertEquals(task.copy(pigs = listOf(sow.copy(parity = null))), codec.decode(legacy.toString()))
        legacy.getJSONObject("task").getJSONArray("pigs").getJSONObject(0).apply {
            remove("lifecycle")
            remove("exitAt")
        }
        assertEquals(task.copy(pigs = listOf(sow.copy(lifecycle = null, exitAt = null, parity = null))), codec.decode(legacy.toString()))
    }

    @Test fun deadSowWithRecordedPigletsKeepsReadOnlyLitterDoor() {
        showRoom(deadSow = true)
        compose.onNodeWithText(context.getString(R.string.fr_sow_died)).assertIsDisplayed()
        compose.onNodeWithText("C001").performClick()
        compose.onNodeWithText(context.getString(R.string.fr_foster_or_move)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_finish)).assertDoesNotExist()
        shot("sow-died")
        compose.onNodeWithText(context.getString(R.string.fr_piglets)).performClick()
        compose.onNode(hasText(context.getString(R.string.fr_piglets_recorded, 3L)) and
            hasAnyAncestor(hasTestTag("farrowing-piglets"))).assertIsDisplayed()
    }

    @Test fun sowNoteBackKeepsTheLocalDraftAndReturnsToTheSameActions() {
        showRoom()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_search)).performClick()
        compose.onNodeWithTag("farrowing-search").performTextInput("A001")
        compose.onNode(hasText("A001") and hasClickAction() and !hasSetTextAction() and hasAnyAncestor(hasTestTag("farrowing-find"))).performClick()
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_actions)).onLast().performClick()
        compose.onNodeWithTag("farrowing-sow-actions").assertIsDisplayed()
        compose.onNodeWithTag("farrowing-action-NOTE").performClick()
        val draft = compose.onNodeWithTag("farrowing-note-input")
        compose.waitUntil(5_000) { draft.isDisplayed() }
        draft.performTextInput("Check this sow on the next walk")
        compose.onNodeWithTag("farrowing-note-input").assertExists()
        shot("sow-note-draft")
        compose.onAllNodesWithContentDescription(context.getString(R.string.fr_back)).onLast().performClick()
        compose.waitUntil(5_000) { compose.onNodeWithTag("farrowing-sow-actions").isDisplayed() }
        compose.onNodeWithTag("farrowing-action-NOTE").performClick()
        compose.waitUntil(5_000) {
            compose.onNode(hasTestTag("farrowing-note-input") and hasText("Check this sow on the next walk")).isDisplayed()
        }
        compose.onNodeWithTag("farrowing-note-save").assertIsNotEnabled()
    }

    @Test fun mortalityPhotosPreviewDeleteAndUndoKeepsTheForm() {
        val file = java.io.File(context.cacheDir, "mortality-photo-polish.jpg")
        val bitmap = android.graphics.Bitmap.createBitmap(640, 480, android.graphics.Bitmap.Config.ARGB_8888)
        val canvas = android.graphics.Canvas(bitmap)
        canvas.drawColor(android.graphics.Color.rgb(224, 216, 190))
        val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
        paint.color = android.graphics.Color.rgb(128, 146, 113)
        canvas.drawRect(0f, 300f, 640f, 480f, paint)
        paint.color = android.graphics.Color.rgb(209, 169, 151)
        canvas.drawOval(150f, 130f, 490f, 350f, paint)
        file.outputStream().use { bitmap.compress(android.graphics.Bitmap.CompressFormat.JPEG, 90, it) }
        bitmap.recycle()
        val uri = android.net.Uri.fromFile(file)
        compose.setContent { SentriAppTheme {
            var photos by remember { mutableStateOf(listOf(uri)) }
            com.sentri.nativeapp.design.SentriSheet(context.getString(R.string.fr_death),
                context.getString(R.string.fr_back), context.getString(R.string.home_close), {}) {
                FarrowingPhotoField(photos, true, onChange = { photos = it })
            }
        } }
        val photo = compose.onNodeWithContentDescription(context.getString(R.string.fr_mortality_photo))
        photo.assertIsDisplayed()
        shot("death-photos")
        photo.performClick()
        compose.onNodeWithText(context.getString(R.string.fr_mortality_photo_remove)).assertIsDisplayed()
        shot("death-photo-preview")
        compose.onNodeWithText(context.getString(R.string.fr_mortality_photo_remove)).performClick()
        compose.onNodeWithText(context.getString(R.string.fr_photo_deleted)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.fr_undo)).performClick()
        compose.onNodeWithContentDescription(context.getString(R.string.fr_mortality_photo)).assertIsDisplayed()
        file.delete()
    }

    private fun shot(name: String) {
        compose.waitForIdle(); Thread.sleep(200)
        val bitmap = InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()
        val dir = java.io.File(context.getExternalFilesDir(null), "farrowing-room").apply { mkdirs() }
        java.io.File(dir, "$name.png").outputStream().use { bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        bitmap.recycle()
    }
}
