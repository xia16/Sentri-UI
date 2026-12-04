package com.sentri.nativeapp

import android.graphics.Bitmap
import android.graphics.Color
import androidx.core.content.FileProvider
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.offline.SqliteCommandQueue
import com.sentri.nativeapp.farrowing.*
import com.sentri.nativeapp.pigs.SqliteSnapshotCache
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout
import org.junit.Assert.*
import org.junit.Test
import java.io.File
import java.io.IOException
import java.util.UUID

class FarrowingVisitDraftStoreTest {
    @Test fun visitDeathPhotosFollowTheDraftIntoTheOfflineLog() = runBlocking {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "farrowing-visit-photos-${UUID.randomUUID()}"
        val source = File(context.cacheDir, "farrowing-mortality-capture/$name").apply { mkdirs() }
        val target = File(context.cacheDir, "$name-private")
        val lease = PigProfileFixture.lease
        val pig = "sow"
        val task = "task"
        val deaths = FarrowingDeaths(stillborn = 1)
        val file = File(source, "capture.png")
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.ImageFileProvider", file)
        try {
            SqliteSnapshotCache(context, name).use { cache ->
                SqliteCommandQueue(context, "$name-outbox").use { queue ->
                    val store = FarrowingVisitDraftStore(cache, {})
                    val photos = FarrowingMortalityPhotoStore(context, target)
                    suspend fun reopen(): FarrowingTaskViewModel {
                        val model = FarrowingTaskViewModel(store, {}, queue = queue, mortalityPhotos = photos)
                        withContext(Dispatchers.Main) { model.bind(lease, task); model.openPig(pig) }
                        withTimeout(5_000) { model.drafts.first { it[pig]?.loaded == true } }
                        return model
                    }
                    val editor = reopen()
                    file.writeText("not an image")
                    assertTrue(runCatching {
                        withContext(Dispatchers.Main) { editor.editVisitDeaths(pig, "baseline", deaths, listOf(uri)) }
                    }.exceptionOrNull() is IOException)
                    assertNull(store.read(lease, task, pig))
                    val bitmap = Bitmap.createBitmap(8, 8, Bitmap.Config.ARGB_8888)
                    bitmap.eraseColor(Color.GREEN)
                    file.outputStream().use { assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
                    bitmap.recycle()
                    val expected = file.readBytes()
                    withContext(Dispatchers.Main) { editor.editVisitDeaths(pig, "baseline", deaths, listOf(uri)) }
                    val draft = requireNotNull(store.read(lease, task, pig))
                    assertEquals(deaths, draft.draft.deaths)
                    assertEquals(1, draft.photos?.count)
                    assertTrue(queue.list(lease.scope).isEmpty())
                    assertTrue(file.delete())

                    val recovered = reopen()
                    val savedUri = recovered.visitPhotos(pig, draft.photos).single()
                    assertArrayEquals(expected, File(requireNotNull(savedUri.path)).readBytes())
                    withContext(Dispatchers.Main) {
                        recovered.editVisitDeaths(pig, "baseline", deaths.copy(stillborn = 2), listOf(savedUri))
                        recovered.saveVisit(pig, "baseline")
                    }
                    val state = withTimeout(5_000) { recovered.drafts.first { it[pig]?.pending?.size == 1 } }
                    val saved = queue.list(lease.scope).single().input as FarrowingVisitInput
                    assertEquals(draft.photos, saved.photos)
                    assertEquals(2, saved.counts.deaths.stillborn)
                    assertEquals(saved, state.getValue(pig).pending.single().input)
                    val logged = reopen().drafts.value.getValue(pig).visits.single().input
                    assertNull(recovered.drafts.value.getValue(pig).value?.photos)
                    assertArrayEquals(expected, File(requireNotNull(recovered.visitPhotos(pig, logged.photos).single().path)).readBytes())
                    val foreign = photos.visitUris(lease.scope.copy(farmId = "other"), task, pig, logged.photos).single()
                    assertFalse(File(requireNotNull(foreign.path)).exists())

                    val queued = queue.list(lease.scope).single()
                    // A stop before cancellation must leave the visit counted once.
                    store.save(lease, task, pig, logged.counts, logged.baseline, photos = logged.photos,
                        restoredFrom = queued.record.operationId)
                    val beforeCancel = reopen().drafts.value.getValue(pig)
                    assertNull(beforeCancel.value)
                    assertEquals(1, beforeCancel.pending.size)
                    queue.cancel(lease.scope, queued.record.id, 123)
                    val afterCancel = reopen().drafts.value.getValue(pig)
                    assertTrue(afterCancel.pending.isEmpty())
                    assertEquals(logged.counts, afterCancel.value?.draft)
                    assertEquals(logged.photos, afterCancel.value?.photos)
                    assertEquals(queued.record.operationId, afterCancel.value?.restoredFrom)
                }
            }
        } finally {
            source.deleteRecursively()
            target.deleteRecursively()
            context.deleteDatabase(name)
            context.deleteDatabase("$name-outbox")
        }
    }

    @Test fun mortalityKeepsPrivatePhotosAfterTheSourceIsRemoved() = runBlocking {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "farrowing-photo-${UUID.randomUUID()}"
        val source = File(context.cacheDir, "farrowing-mortality-capture/$name").apply { mkdirs() }
        val target = File(context.cacheDir, "$name-private")
        val lease = PigProfileFixture.lease
        val input = FarrowingMortalityInput("task", "sow", "baseline", 2, emptyList(), 1, PigletMortalityCause.CRUSHED)
        val operation = UUID.randomUUID().toString()
        val file = File(source, "photo.png")
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.ImageFileProvider", file)
        try {
            SqliteSnapshotCache(context, name).use { cache ->
                SqliteCommandQueue(context, "$name-outbox").use { queue ->
                    val photos = FarrowingMortalityPhotoStore(context, target)
                    val model = FarrowingTaskViewModel(FarrowingVisitDraftStore(cache, {}), {}, queue = queue,
                        mortalityPhotos = photos).also { it.bind(lease, "task") }
                    file.writeText("not an image")
                    val failed = try {
                        model.saveMortality(lease, input, operation, listOf(uri))
                        false
                    } catch (_: IOException) { true }
                    assertTrue(failed)
                    assertTrue(queue.list(lease.scope).isEmpty())

                    val bitmap = Bitmap.createBitmap(8, 8, Bitmap.Config.ARGB_8888)
                    bitmap.eraseColor(Color.GREEN)
                    file.outputStream().use { assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it)) }
                    bitmap.recycle()
                    val expected = file.readBytes()
                    val saved = model.saveMortality(lease, input, operation, listOf(uri))
                    assertEquals(MortalityPhotoSet(operation, 1), saved.input.photos)
                    assertArrayEquals(expected, File(requireNotNull(saved.photoUris.single().path)).readBytes())
                    assertArrayEquals(expected, model.saveMortality(lease, input, operation, listOf(uri))
                        .photoUris.single().path?.let { File(it).readBytes() })
                    assertEquals(1, queue.list(lease.scope).size)

                    val orphanId = UUID.randomUUID().toString()
                    val orphan = input.copy(photos = photos.prepare(lease.scope, input, orphanId, listOf(uri)))
                    assertTrue(file.delete())
                    val stored = model.readMortality(lease, "task", "sow").single()
                    assertEquals(saved, stored)
                    assertFalse(File(requireNotNull(photos.uris(lease.scope, orphan).single().path)).exists())
                    assertFalse(File(requireNotNull(photos.uris(lease.scope.copy(farmId = "other"), saved.input).single().path)).exists())
                }
                SqliteCommandQueue(context, "$name-outbox").use { queue ->
                    val reopened = FarrowingTaskViewModel(FarrowingVisitDraftStore(cache, {}), {}, queue = queue,
                        mortalityPhotos = FarrowingMortalityPhotoStore(context, target)).also { it.bind(lease, "task") }
                    val recovered = reopened.readMortality(lease, "task", "sow").single()
                    assertEquals(MortalityPhotoSet(operation, 1), recovered.input.photos)
                    assertTrue(File(requireNotNull(recovered.photoUris.single().path)).isFile)
                }
            }
        } finally {
            source.deleteRecursively()
            target.deleteRecursively()
            context.deleteDatabase(name)
            context.deleteDatabase("$name-outbox")
        }
    }

    @Test fun visitSurvivesReopenAndClearDoesNotAffectAnotherSowOrFarm() = runBlocking {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "farrowing-draft-${UUID.randomUUID()}"
        var cache = SqliteSnapshotCache(context, name)
        val lease = PigProfileFixture.lease
        val draft = FarrowingVisitDraft(3, FarrowingDeaths(stillborn = 1, crushed = 1))
        try {
            var store = FarrowingVisitDraftStore(cache, {}, { 123 })
            store.save(lease, "task", "sow", draft, "revision-1", FarrowingFinishDraft(1, 0, true, "12,"))
            store.save(lease, "task", "another", FarrowingVisitDraft(2), null)
            cache.close()
            cache = SqliteSnapshotCache(context, name)
            store = FarrowingVisitDraftStore(cache, {})
            assertEquals(StoredFarrowingVisit(draft, "revision-1", 123, FarrowingFinishDraft(1, 0, true, "12,")), store.read(lease, "task", "sow"))
            val legacy = org.json.JSONObject().put("format", 1).put("task", "task").put("pig", "legacy")
                .put("baseline", org.json.JSONObject.NULL).put("draft", org.json.JSONObject().put("bornAlive", 2)
                    .put("deaths", org.json.JSONObject().apply { FarrowingDeathCause.entries.forEach { put(it.name, 0) } }))
            cache.write(lease.scope, "local_farrowing_visit_draft", org.json.JSONArray().put("task").put("legacy").toString(),
                com.sentri.nativeapp.pigs.StoredSnapshot(legacy.toString(), 42))
            assertEquals(StoredFarrowingVisit(FarrowingVisitDraft(2), null, 42), store.read(lease, "task", "legacy"))
            assertNull(store.read(lease, "another-task", "sow"))
            assertNull(store.read(lease.copy(scope = lease.scope.copy(farmId = "another-farm")), "task", "sow"))
            store.save(lease, "task", "sow", null, "revision-1")
            assertNull(store.read(lease, "task", "sow"))
            assertEquals(2, store.read(lease, "task", "another")?.draft?.bornAlive)
        } finally { cache.close(); context.deleteDatabase(name) }
    }
}
