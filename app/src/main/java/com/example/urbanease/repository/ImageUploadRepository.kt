package com.example.urbanease.repository

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.storage.FirebaseStorage
import com.google.firebase.storage.StorageMetadata
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.supervisorScope
import kotlinx.coroutines.tasks.await
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

class ImageTooLargeException : IllegalArgumentException("Each photo must be smaller than 10 MB")

/**
 * Uploads images to Firebase Storage and returns download URLs; the URLs are then sent to the
 * backend. Storage rules require an image content type (image/jpeg etc.), < 10 MB, and are create-only, so every
 * upload goes to a fresh path and sets its content type.
 */
@Singleton
class ImageUploadRepository @Inject constructor(
    private val storage: FirebaseStorage,
    private val auth: FirebaseAuth,
    @ApplicationContext private val context: Context
) {
    /** Uploads to `avatars/{uid}/{uuid}.jpg`. */
    suspend fun uploadAvatar(uri: Uri): String {
        val uid = requireUid()
        return upload(StorageImagePaths.avatarPath(uid, UUID.randomUUID().toString()), uri)
    }

    /**
     * Uploads listing photos to `properties/{uid}/{propertyId}/{index}.jpg` in parallel and returns
     * the URLs in **selection order** (index 0 is the cover image).
     *
     * [uploaded] caches index -> URL across attempts: after a partial failure, a retry with the same
     * propertyId only uploads the missing indices (re-uploading would be rejected by the
     * create-only rules). Every upload is awaited before the first failure is rethrown.
     */
    suspend fun uploadPropertyImages(
        propertyId: String,
        uris: List<Uri>,
        uploaded: MutableMap<Int, String>
    ): List<String> {
        if (uris.isEmpty()) return emptyList()
        val uid = requireUid()
        val pending = uris.indices.filter { it !in uploaded }
        val failures = supervisorScope {
            pending.map { index ->
                async {
                    runCatching { upload(StorageImagePaths.propertyImagePath(uid, propertyId, index), uris[index]) }
                        .onSuccess { url -> synchronized(uploaded) { uploaded[index] = url } }
                        .exceptionOrNull()
                }
            }.awaitAll()
        }.filterNotNull()
        failures.firstOrNull()?.let { throw it }
        return StorageImagePaths.orderedImageUrls(uploaded, uris.size)
    }

    private suspend fun upload(path: String, uri: Uri): String {
        val size = sizeOf(uri)
        if (size != null && size >= MAX_IMAGE_BYTES) throw ImageTooLargeException()

        val ref = storage.reference.child(path)
        val metadata = StorageMetadata.Builder()
            .setContentType(contentTypeOf(uri))
            .build()
        try {
            ref.putFile(uri, metadata).await()
        } catch (e: Exception) {
            // The object may already exist from an earlier attempt whose URL fetch failed;
            // the create-only rules reject the re-upload, so reuse the existing object.
            return try {
                ref.downloadUrl.await().toString()
            } catch (ignored: Exception) {
                throw e
            }
        }
        return ref.downloadUrl.await().toString()
    }

    private fun contentTypeOf(uri: Uri): String =
        context.contentResolver.getType(uri)?.takeIf { it.startsWith("image/") } ?: "image/jpeg"

    private fun sizeOf(uri: Uri): Long? = try {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.SIZE), null, null, null)?.use { cursor ->
            val column = cursor.getColumnIndex(OpenableColumns.SIZE)
            if (column >= 0 && cursor.moveToFirst() && !cursor.isNull(column)) cursor.getLong(column) else null
        }
    } catch (e: Exception) {
        null
    }

    private fun requireUid(): String =
        auth.currentUser?.uid ?: throw IllegalStateException("User not authenticated")

    companion object {
        const val MAX_IMAGE_BYTES = 10L * 1024 * 1024
    }
}

/** Storage layout (must match storage.rules) and ordering helpers; pure Kotlin for unit tests. */
object StorageImagePaths {
    fun avatarPath(uid: String, fileId: String): String = "avatars/$uid/$fileId.jpg"

    fun propertyImagePath(uid: String, propertyId: String, index: Int): String =
        "properties/$uid/$propertyId/$index.jpg"

    /** URLs ordered by selection index (not upload completion); every index in 0 until [count] is required. */
    fun orderedImageUrls(uploaded: Map<Int, String>, count: Int): List<String> =
        (0 until count).map { index ->
            uploaded[index] ?: throw IllegalStateException("Image $index was not uploaded")
        }
}
