package com.sentri.nativeapp.farrowing

import android.content.Context
import android.graphics.BitmapFactory
import android.net.Uri
import com.sentri.nativeapp.pigs.DataScope
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import org.json.JSONArray

/** Copies attachments before a mortality record is published to the SQLite queue. */
class FarrowingMortalityPhotoStore(context: Context,
    private val root: File = File(context.filesDir, "farrowing-mortality-photos")) {
    private val resolver = context.applicationContext.contentResolver

    internal fun prepare(scope: DataScope, input: FarrowingMortalityInput, operationId: String,
        sources: List<Uri>): MortalityPhotoSet =
        prepare(directory(scope, input.taskId, input.pigId), operationId, sources, emptySet())

    internal fun prepareVisit(scope: DataScope, taskId: String, pigId: String, sources: List<Uri>,
        previous: MortalityPhotoSet?): MortalityPhotoSet =
        prepare(directory(scope, taskId, pigId, visit = true), java.util.UUID.randomUUID().toString(),
            sources, visitUris(scope, taskId, pigId, previous).toSet())

    internal fun prepareSowDeath(scope: DataScope, taskId: String, pigId: String, operationId: String,
        sources: List<Uri>): MortalityPhotoSet =
        prepare(directory(scope, taskId, pigId, namespace = "sow-deaths/"), operationId, sources, emptySet())

    private fun prepare(dir: File, operationId: String, sources: List<Uri>, previous: Set<Uri>): MortalityPhotoSet {
        val set = MortalityPhotoSet(operationId, sources.size)
        require(sources.distinct().size == set.count && sources.all { it.scheme == "content" || it in previous })
        check(dir.isDirectory || dir.mkdirs())
        val published = File(dir, set.id)
        if (published.isDirectory) {
            files(published, set).forEach(::validate)
            return set
        }
        val staging = File(dir, "${set.id}.staging")
        staging.deleteRecursively()
        check(staging.mkdir())
        try {
            sources.zip(files(staging, set)).forEach { (uri, target) ->
                val inputStream = resolver.openInputStream(uri) ?: throw IOException("Photo unavailable")
                inputStream.use { source ->
                    target.outputStream().use { output ->
                        val buffer = ByteArray(16 * 1024)
                        var bytes = 0L
                        while (true) {
                            val size = source.read(buffer)
                            if (size < 0) break
                            bytes += size
                            if (bytes > MAX_BYTES) throw IOException("Photo too large")
                            output.write(buffer, 0, size)
                        }
                        output.fd.sync()
                    }
                }
                validate(target)
            }
            if (!staging.renameTo(published)) throw IOException("Photo copy was not published")
        } finally {
            staging.deleteRecursively()
        }
        return set
    }

    internal fun uris(scope: DataScope, input: FarrowingMortalityInput): List<Uri> {
        val set = input.photos ?: return emptyList()
        return files(File(directory(scope, input.taskId, input.pigId), set.id), set).map(Uri::fromFile)
    }

    internal fun visitUris(scope: DataScope, taskId: String, pigId: String, set: MortalityPhotoSet?): List<Uri> =
        set?.let { files(File(directory(scope, taskId, pigId, visit = true), it.id), it).map(Uri::fromFile) }.orEmpty()

    internal fun sowDeathUris(scope: DataScope, input: FarrowingSowDeathInput): List<Uri> =
        input.photos?.let { set ->
            files(File(directory(scope, input.taskId, input.pigId, namespace = "sow-deaths/"), set.id), set).map(Uri::fromFile)
        }.orEmpty()

    internal fun uploadData(uri: Uri): String {
        val file = File(requireNotNull(uri.path))
        try { validate(file) } catch (_: IOException) { throw java.io.FileNotFoundException("Photo unavailable") }
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, bounds)
        val mime = requireNotNull(bounds.outMimeType).also { require(it.startsWith("image/")) }
        return "data:$mime;base64," + android.util.Base64.encodeToString(file.readBytes(), android.util.Base64.NO_WRAP)
    }

    internal fun uploaded(uri: Uri, key: String? = null, url: String? = null): Pair<String, String>? {
        val file = android.util.AtomicFile(File(requireNotNull(uri.path) + ".upload"))
        if (key != null && url != null) {
            val stream = file.startWrite()
            try {
                stream.write(JSONArray(listOf(key, url)).toString().toByteArray(Charsets.UTF_8))
                file.finishWrite(stream)
            } catch (failure: Exception) {
                file.failWrite(stream)
                throw failure
            }
        }
        return try {
            val row = JSONArray(file.readFully().toString(Charsets.UTF_8))
            row.getString(0) to row.getString(1)
        } catch (_: java.io.FileNotFoundException) { null }
    }

    /** Called under the same lock as enqueue; only generated staging/orphan directories are removed. */
    internal fun removeOrphans(scope: DataScope, taskId: String, pigId: String, retained: Set<String>, visit: Boolean = false) {
        directory(scope, taskId, pigId, visit).listFiles().orEmpty().forEach { path ->
            val id = path.name.removeSuffix(".staging")
            if (id.matches(MortalityPhotoSet.ID) && (path.name.endsWith(".staging") || id !in retained)) {
                path.deleteRecursively()
            }
        }
    }

    private fun directory(scope: DataScope, taskId: String, pigId: String, visit: Boolean = false,
        namespace: String = if (visit) "visits/" else ""): File {
        val key = JSONArray(listOf(scope.environment, scope.oauthId, scope.userId, scope.farmId, taskId, pigId))
        val hash = MessageDigest.getInstance("SHA-256").digest(key.toString().toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }
        return File(root, namespace + hash)
    }

    private fun files(directory: File, set: MortalityPhotoSet) =
        (1..set.count).map { File(directory, "$it.image") }

    private fun validate(file: File) {
        if (!file.isFile || file.length() !in 1..MAX_BYTES) throw IOException("Photo unavailable")
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, bounds)
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw IOException("Invalid photo")
    }

    private companion object { const val MAX_BYTES = 20L * 1024 * 1024 }
}
