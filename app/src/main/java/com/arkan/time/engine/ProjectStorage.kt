package com.arkan.time.engine

import android.content.Context
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.provider.OpenableColumns
import com.arkan.time.model.ProjectState
import com.google.gson.Gson
import com.google.gson.GsonBuilder
import java.io.File
import java.io.FileOutputStream

/**
 * Persists Arkan Time projects as JSON files inside app-specific internal storage
 * so drafts survive app restarts and process death with no data loss.
 */
class ProjectStorage(private val context: Context) {

    private val gson: Gson = GsonBuilder().setPrettyPrinting().create()

    private val projectsDir: File
        get() = File(context.filesDir, "projects").apply {
            if (!exists()) mkdirs()
        }

    private val srtDir: File
        get() = File(context.filesDir, "subtitles").apply {
            if (!exists()) mkdirs()
        }

    fun saveProject(project: ProjectState): Boolean {
        return try {
            val file = File(projectsDir, "${project.id}.json")
            val updated = project.copy(updatedAt = System.currentTimeMillis())
            file.writeText(gson.toJson(updated), Charsets.UTF_8)
            true
        } catch (_: Exception) {
            false
        }
    }

    fun loadProject(projectId: String): ProjectState? {
        return try {
            val file = File(projectsDir, "$projectId.json")
            if (!file.exists()) return null
            val json = file.readText(Charsets.UTF_8)
            gson.fromJson(json, ProjectState::class.java)?.withRecalculatedDuration()
        } catch (_: Exception) {
            null
        }
    }

    fun listProjects(): List<ProjectState> {
        return try {
            projectsDir.listFiles { f -> f.isFile && f.extension.equals("json", ignoreCase = true) }
                ?.mapNotNull { file ->
                    try {
                        gson.fromJson(file.readText(Charsets.UTF_8), ProjectState::class.java)
                    } catch (_: Exception) {
                        null
                    }
                }
                ?.sortedByDescending { it.updatedAt }
                ?: emptyList()
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun deleteProject(projectId: String): Boolean {
        return try {
            val file = File(projectsDir, "$projectId.json")
            if (file.exists()) file.delete() else false
        } catch (_: Exception) {
            false
        }
    }

    fun totalStorageBytes(): Long {
        return try {
            projectsDir.walkTopDown().filter { it.isFile }.sumOf { it.length() } +
                srtDir.walkTopDown().filter { it.isFile }.sumOf { it.length() }
        } catch (_: Exception) {
            0L
        }
    }

    /**
     * Copies an imported .srt URI into app-specific storage so FFmpeg has a stable local path.
     */
    fun importSrtFile(uri: Uri, projectId: String): Pair<String, String>? {
        return try {
            val displayName = queryDisplayName(uri) ?: "subtitles.srt"
            val destFile = File(srtDir, "${projectId}_${displayName.replace(Regex("[^a-zA-Z0-9._-]"), "_")}")
            context.contentResolver.openInputStream(uri)?.use { input ->
                FileOutputStream(destFile).use { output ->
                    input.copyTo(output)
                }
            } ?: return null
            destFile.absolutePath to displayName
        } catch (_: Exception) {
            null
        }
    }

    fun readFileText(path: String): String? {
        return try {
            val file = File(path)
            if (file.exists()) file.readText(Charsets.UTF_8) else null
        } catch (_: Exception) {
            null
        }
    }

    fun queryDisplayName(uri: Uri): String? {
        return try {
            context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) cursor.getString(idx) else null
                } else {
                    null
                }
            }
        } catch (_: Exception) {
            uri.lastPathSegment
        }
    }

    fun queryMediaDurationMs(uri: Uri, defaultMs: Long = 5_000L): Long {
        val retriever = MediaMetadataRetriever()
        return try {
            retriever.setDataSource(context, uri)
            val raw = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
            raw?.toLongOrNull()?.coerceAtLeast(500L) ?: defaultMs
        } catch (_: Exception) {
            defaultMs
        } finally {
            try {
                retriever.release()
            } catch (_: Exception) {
            }
        }
    }

    fun isImageUri(uri: Uri): Boolean {
        val mime = try {
            context.contentResolver.getType(uri)
        } catch (_: Exception) {
            null
        }
        if (mime?.startsWith("image/") == true) return true
        val name = (queryDisplayName(uri) ?: uri.toString()).lowercase()
        return name.endsWith(".jpg") ||
            name.endsWith(".jpeg") ||
            name.endsWith(".png") ||
            name.endsWith(".webp") ||
            name.endsWith(".gif") ||
            name.endsWith(".bmp")
    }
}
