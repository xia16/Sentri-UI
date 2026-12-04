package com.sentri.nativeapp.farrowing

import android.content.ActivityNotFoundException
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.border
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.FileProvider
import com.sentri.nativeapp.R
import com.sentri.nativeapp.design.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.IOException
import java.util.UUID

@Composable internal fun MortalityPhotoStrip(photos: List<Uri>, onView: (Uri) -> Unit) {
    if (photos.isEmpty()) return
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        photos.forEach { uri ->
            MortalityPhoto(uri, Modifier.size(80.dp).clip(RoundedCornerShape(12.dp))
                .clickable(role = androidx.compose.ui.semantics.Role.Button) { onView(uri) }, thumbnail = true)
        }
    }
}

@Composable internal fun MortalityPhoto(uri: Uri, modifier: Modifier = Modifier, thumbnail: Boolean = false) {
    val resolver = LocalContext.current.contentResolver
    val photo by produceState<Pair<Boolean, ImageBitmap?>>(false to null, uri, thumbnail) {
        value = false to null
        val bitmap = withContext(Dispatchers.IO) {
            runCatching {
                val remote = if (uri.scheme == "https") readRemoteFarrowingPhoto(uri) else null
                fun open() = remote?.inputStream() ?: resolver.openInputStream(uri)
                val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                open()?.use { BitmapFactory.decodeStream(it, null, bounds) }
                require(bounds.outWidth > 0 && bounds.outHeight > 0)
                val target = if (thumbnail) 240 else 1200
                var sample = 1
                while (maxOf(bounds.outWidth, bounds.outHeight) / sample > target * 2) sample *= 2
                val options = BitmapFactory.Options().apply { inSampleSize = sample }
                open()?.use { BitmapFactory.decodeStream(it, null, options) }?.asImageBitmap()
            }.getOrNull()
        }
        value = true to bitmap
    }
    val image = photo.second
    if (image != null) Image(image, contentDescription = stringResource(R.string.fr_mortality_photo), modifier = modifier,
        contentScale = if (thumbnail) ContentScale.Crop else ContentScale.Fit)
    else Box(modifier, contentAlignment = Alignment.Center) {
        Text(stringResource(if (photo.first) R.string.fr_mortality_photo_missing else R.string.fr_mortality_photo),
            Modifier.padding(6.dp), fontSize = 11.sp, color = SentriTheme.colors.muted)
    }
}

private val farrowingPhotoClient by lazy {
    okhttp3.OkHttpClient.Builder().followRedirects(false).followSslRedirects(false)
        .callTimeout(15, java.util.concurrent.TimeUnit.SECONDS).build()
}

private fun readRemoteFarrowingPhoto(uri: Uri): ByteArray {
    require(uri.scheme == "https" && uri.host != null && uri.userInfo == null)
    val request = okhttp3.Request.Builder().url(uri.toString()).build()
    return farrowingPhotoClient.newCall(request).execute().use { response ->
        check(response.isSuccessful)
        val source = response.body.source()
        check(!source.request(20L * 1024 * 1024 + 1))
        source.readByteArray()
    }
}

internal fun farrowingRemotePhotos(urls: List<String>): List<Uri> = urls.map(Uri::parse)
    .filter { it.scheme == "https" && it.host != null && it.userInfo == null }.distinct()

@Composable internal fun FarrowingPhotoField(photos: List<Uri>, enabled: Boolean, visible: Boolean = true,
    onChange: (List<Uri>) -> Unit) {
    val c = SentriTheme.colors
    val context = LocalContext.current
    val captureDir = remember(context) { File(context.cacheDir, "farrowing-mortality-capture/${UUID.randomUUID()}") }
    var capture by remember { mutableStateOf<Pair<Uri, File>?>(null) }
    var menu by remember { mutableStateOf(false) }
    var viewing by remember { mutableStateOf<Uri?>(null) }
    var failed by remember { mutableStateOf(false) }
    var removed by remember { mutableStateOf<Pair<Int, Uri>?>(null) }
    LaunchedEffect(removed) { if (removed != null) { kotlinx.coroutines.delay(5000); removed = null } }
    DisposableEffect(captureDir) { onDispose { captureDir.deleteRecursively() } }
    fun addPhotos(selected: List<Uri>) {
        if (enabled && selected.isNotEmpty()) {
            failed = false
            onChange((photos + selected).distinct().take(MortalityPhotoSet.MAX_PHOTOS))
        }
    }
    val library = rememberLauncherForActivityResult(ActivityResultContracts.GetMultipleContents(), onResult = ::addPhotos)
    val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { captured ->
        capture?.let { (uri, file) ->
            if (captured && file.length() > 0L) addPhotos(listOf(uri))
            else {
                file.delete()
                if (captured) failed = true
            }
        }
        capture = null
    }
    if (!visible) return
    Column(Modifier.fillMaxWidth().then(if (photos.isNotEmpty()) Modifier
        .border(BorderStroke(1.dp, c.line), RoundedCornerShape(18.dp))
        .clip(RoundedCornerShape(18.dp)).background(c.paper) else Modifier)) {
    SentriOptionalAction(stringResource(R.string.fr_mortality_photos), { menu = true },
        value = photos.size.takeIf { it > 0 }?.let { stringResource(R.string.fr_mortality_photo_count, it) },
        enabled = enabled && capture == null && photos.size < MortalityPhotoSet.MAX_PHOTOS, icon = "camera",
        style = SentriOptionalActionStyle.Row, showValue = false)
    if (photos.isNotEmpty()) Box(Modifier.fillMaxWidth().padding(start = 14.dp, end = 14.dp, bottom = 14.dp)) {
        MortalityPhotoStrip(photos, { viewing = it })
    }
    }
    removed?.let { deleted ->
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text(stringResource(R.string.fr_photo_deleted), Modifier.weight(1f), fontSize = 13.sp, color = c.muted)
            androidx.compose.material3.TextButton({
                if (enabled && photos.size < MortalityPhotoSet.MAX_PHOTOS) {
                    onChange(photos.toMutableList().apply { add(deleted.first.coerceAtMost(size), deleted.second) })
                    removed = null
                }
            }, enabled = enabled && photos.size < MortalityPhotoSet.MAX_PHOTOS) { Text(stringResource(R.string.fr_undo)) }
        }
    }
    if (failed) Text(stringResource(R.string.fr_mortality_photo_picker_failed), color = c.red, fontSize = 13.sp)
    if (menu) SentriSheet(stringResource(R.string.fr_mortality_photo_add), stringResource(R.string.fr_back),
        stringResource(R.string.home_close), { menu = false }, centeredTitle = true) {
        SentriPanel {
            Column {
                SentriRow(stringResource(R.string.fr_mortality_photo_camera), null, "camera", {
                    menu = false
                    try {
                        if (!captureDir.isDirectory && !captureDir.mkdirs()) throw IOException("Photo cache unavailable")
                        val file = File.createTempFile("capture-", ".jpg", captureDir)
                        val uri = FileProvider.getUriForFile(context, "${context.packageName}.ImageFileProvider", file)
                        capture = uri to file
                        camera.launch(uri)
                    } catch (_: ActivityNotFoundException) {
                        capture?.second?.delete()
                        capture = null
                        failed = true
                    } catch (_: IOException) { failed = true }
                })
                HorizontalDivider(color = c.rule)
                SentriRow(stringResource(R.string.fr_mortality_photo_library), null, null, {
                    menu = false
                    try { library.launch("image/*") }
                    catch (_: ActivityNotFoundException) { failed = true }
                })
            }
        }
    }
    viewing?.let { uri -> FarrowingPhotoPreview(uri, onDelete = if (enabled) ({
        removed = photos.indexOf(uri).coerceAtLeast(0) to uri
        onChange(photos - uri)
        viewing = null
    }) else null) { viewing = null } }
}

@Composable internal fun FarrowingPhotoPreview(uri: Uri, onDelete: (() -> Unit)? = null, onClose: () -> Unit) {
    SentriSheet(stringResource(R.string.fr_mortality_photo), stringResource(R.string.fr_back),
        stringResource(R.string.home_close), onClose, centeredTitle = true,
        footerContent = { back -> Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SentriButton(stringResource(R.string.fr_back), back, Modifier.weight(1f), primary = false, leadingIcon = "back")
            if (onDelete != null) SentriButton(stringResource(R.string.fr_mortality_photo_remove), onDelete,
                Modifier.weight(1f), primary = false, destructive = true)
        } }) {
        MortalityPhoto(uri, Modifier.fillMaxWidth().height(320.dp))
    }
}
