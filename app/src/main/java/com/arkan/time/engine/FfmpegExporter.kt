package com.arkan.time.engine

import android.content.Context
import com.arkan.time.model.AspectRatioPresets
import com.arkan.time.model.FilterPresets
import com.arkan.time.model.ProjectState
import com.arkan.time.model.SubtitleCue
import com.arkan.time.model.VideoClip
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.max

/**
 * Builds complete FFmpeg export commands for Arkan Time projects and manages
 * saving export scripts/outputs under /sdcard/DesignProjects/ArkanTime/.
 */
object FfmpegExporter {

    const val DEFAULT_OUTPUT_DIR = "/sdcard/DesignProjects/ArkanTime"

    data class ExportResult(
        val success: Boolean,
        val outputPath: String,
        val scriptPath: String?,
        val command: String,
        val executedNativeFfmpeg: Boolean,
        val message: String
    )

    fun resolveOutputDirectory(context: Context): File {
        val preferred = File(DEFAULT_OUTPUT_DIR)
        return try {
            if (!preferred.exists()) {
                preferred.mkdirs()
            }
            if (preferred.exists() && preferred.canWrite()) {
                preferred
            } else {
                val fallback = File(context.getExternalFilesDir(null) ?: context.filesDir, "DesignProjects/ArkanTime")
                fallback.mkdirs()
                fallback
            }
        } catch (_: Exception) {
            val fallback = File(context.getExternalFilesDir(null) ?: context.filesDir, "DesignProjects/ArkanTime")
            fallback.mkdirs()
            fallback
        }
    }

    fun suggestedOutputFilePath(project: ProjectState): String {
        val safeName = sanitizeFileName(project.name)
        val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
        return "$DEFAULT_OUTPUT_DIR/${safeName}_$stamp.mp4"
    }

    /**
     * Builds the full FFmpeg command supporting:
     * - 9:16 (1080x1920), 16:9 (1920x1080), 1:1 (1080x1080) scaling & padding
     * - Clip trimming, speed changes (setpts + chained atempo), rotation
     * - Basic color filter presets
     * - Clip muting/volume and extra AudioTrack mixing
     * - Optional .srt subtitle burn-in
     */
    fun buildCommand(
        project: ProjectState,
        outputPath: String = suggestedOutputFilePath(project),
        srtPath: String? = project.srtFilePath,
        fps: Int = 30
    ): String {
        val spec = AspectRatioPresets.specFor(project.aspectRatio)
        val width = spec.width
        val height = spec.height

        if (project.clips.isEmpty()) {
            return "ffmpeg -y -f lavfi -i color=c=black:s=${width}x${height}:r=$fps:d=5 " +
                "-c:v libx264 -pix_fmt yuv420p \"$outputPath\""
        }

        val inputArgs = mutableListOf<String>()
        val filterParts = mutableListOf<String>()
        val concatInputs = mutableListOf<String>()

        project.clips.forEachIndexed { index, clip ->
            val startSec = formatSec(clip.startMs)
            val endSec = formatSec(max(clip.endMs, clip.startMs + 100L))
            val effectiveSec = formatSec(clip.effectiveDurationMs)

            if (clip.isImage) {
                inputArgs += "-loop 1 -t $effectiveSec -i \"${escapeDoubleQuotes(clip.uri)}\""
            } else {
                inputArgs += "-i \"${escapeDoubleQuotes(clip.uri)}\""
            }

            // Video chain
            val vSteps = mutableListOf<String>()
            if (!clip.isImage) {
                vSteps += "trim=start=$startSec:end=$endSec"
                vSteps += "setpts=(PTS-STARTPTS)/${formatFloat(clip.speed.coerceIn(0.25f, 4.0f))}"
            } else {
                vSteps += "setpts=PTS-STARTPTS"
            }

            rotationFilter(clip.rotation)?.let { vSteps += it }

            vSteps += "scale=$width:$height:force_original_aspect_ratio=decrease"
            vSteps += "pad=$width:$height:(ow-iw)/2:(oh-ih)/2:black"
            vSteps += "fps=$fps"
            vSteps += "setsar=1"

            val colorFilter = FilterPresets.specFor(clip.filterName).ffmpegFilter
            if (colorFilter.isNotBlank()) {
                vSteps += colorFilter
            }
            vSteps += "format=yuv420p"

            val vLabel = "v$index"
            filterParts += "[$index:v]${vSteps.joinToString(",")}[$vLabel]"

            // Audio chain
            val aLabel = "a$index"
            if (clip.isImage || clip.isMuted || clip.volume <= 0.001f) {
                filterParts += "anullsrc=channel_layout=stereo:sample_rate=48000:d=$effectiveSec[$aLabel]"
            } else {
                val aSteps = mutableListOf<String>()
                aSteps += "atrim=start=$startSec:end=$endSec"
                aSteps += "asetpts=PTS-STARTPTS"
                aSteps += buildAtempoChain(clip.speed.coerceIn(0.25f, 4.0f))
                aSteps += "volume=${formatFloat(clip.volume.coerceIn(0f, 2f))}"
                aSteps += "aresample=48000"
                filterParts += "[$index:a]${aSteps.joinToString(",")}[$aLabel]"
            }

            concatInputs += "[$vLabel][$aLabel]"
        }

        val clipCount = project.clips.size
        var currentVideoLabel = "vcat"
        var currentAudioLabel = "acat"

        if (clipCount == 1) {
            currentVideoLabel = "v0"
            currentAudioLabel = "a0"
        } else {
            filterParts += "${concatInputs.joinToString("")}concat=n=$clipCount:v=1:a=1[$currentVideoLabel][$currentAudioLabel]"
        }

        // Optional extra audio tracks mixed on top
        if (project.audioTracks.isNotEmpty()) {
            val mixLabels = mutableListOf("[$currentAudioLabel]")
            project.audioTracks.forEachIndexed { idx, track ->
                val inputIndex = clipCount + idx
                inputArgs += "-i \"${escapeDoubleQuotes(track.uri)}\""
                val delayMs = track.startMs.coerceAtLeast(0L)
                val durSec = formatSec(track.durationMs)
                val label = "bg$idx"
                filterParts += "[$inputIndex:a]atrim=0:$durSec,asetpts=PTS-STARTPTS," +
                    "volume=${formatFloat(track.volume.coerceIn(0f, 2f))}," +
                    "adelay=${delayMs}|${delayMs},aresample=48000[$label]"
                mixLabels += "[$label]"
            }
            filterParts += "${mixLabels.joinToString("")}amix=inputs=${mixLabels.size}:duration=first:dropout_transition=2[amixed]"
            currentAudioLabel = "amixed"
        }

        // Optional text overlays via drawtext
        project.texts.forEachIndexed { idx, overlay ->
            val escapedText = overlay.text
                .replace("\\", "\\\\")
                .replace(":", "\\:")
                .replace("'", "\\'")
            val startSec = formatSec(overlay.startMs)
            val endSec = formatSec(max(overlay.endMs, overlay.startMs + 200L))
            val color = overlay.colorHex.ifBlank { "#FFFFFF" }.replace("#", "0x")
            val fontSize = (overlay.fontSize * 2.1f).toInt().coerceIn(24, 140)
            val xExpr = "(w-text_w)/2+(${overlay.xOffset.toInt()})"
            val yExpr = "(h-text_h)/2+(${overlay.yOffset.toInt()})"
            val nextLabel = "vt$idx"
            filterParts += "[$currentVideoLabel]drawtext=text='$escapedText':fontsize=$fontSize:" +
                "fontcolor=$color:x=$xExpr:y=$yExpr:enable='between(t,$startSec,$endSec)'[$nextLabel]"
            currentVideoLabel = nextLabel
        }

        // Optional SRT subtitle burn-in
        if (!srtPath.isNullOrBlank()) {
            val escapedSrt = srtPath
                .replace("\\", "\\\\")
                .replace(":", "\\:")
                .replace("'", "\\'")
            val subLabel = "vsub"
            filterParts += "[$currentVideoLabel]subtitles='$escapedSrt':" +
                "force_style='FontSize=20,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2'[$subLabel]"
            currentVideoLabel = subLabel
        }

        val filterComplex = filterParts.joinToString(";")
        return buildString {
            append("ffmpeg -y ")
            append(inputArgs.joinToString(" "))
            append(" -filter_complex \"")
            append(filterComplex)
            append("\" -map \"[")
            append(currentVideoLabel)
            append("]\" -map \"[")
            append(currentAudioLabel)
            append("]\" -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p ")
            append("-c:a aac -b:a 192k -movflags +faststart \"")
            append(escapeDoubleQuotes(outputPath))
            append("\"")
        }
    }

    /**
     * Generates a ready-to-run export shell script and attempts native ffmpeg execution
     * only if an `ffmpeg` binary is available on the device PATH.
     */
    suspend fun exportProject(
        context: Context,
        project: ProjectState,
        onProgress: (Float, String) -> Unit
    ): ExportResult = withContext(Dispatchers.IO) {
        val outputDir = resolveOutputDirectory(context)
        val safeName = sanitizeFileName(project.name)
        val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
        val outputPath = File(outputDir, "${safeName}_$stamp.mp4").absolutePath
        val scriptFile = File(outputDir, "${safeName}_$stamp.sh")

        onProgress(0.15f, "جاري تجهيز المسارات والفلاتر...")
        delay(220)

        val command = buildCommand(project, outputPath)
        onProgress(0.45f, "جاري بناء أمر FFmpeg بدقة ${AspectRatioPresets.specFor(project.aspectRatio).width}x${AspectRatioPresets.specFor(project.aspectRatio).height}...")
        delay(240)

        val scriptContent = buildString {
            appendLine("#!/usr/bin/env sh")
            appendLine("# Arkan Time (أركان تايم) FFmpeg Export Script")
            appendLine("# Project: ${project.name}")
            appendLine("# Generated: ${Date()}")
            appendLine("mkdir -p \"${outputDir.absolutePath}\"")
            appendLine(command)
        }

        val scriptSaved = try {
            scriptFile.writeText(scriptContent, Charsets.UTF_8)
            true
        } catch (_: Exception) {
            false
        }

        onProgress(0.75f, "جاري التحقق من محرك FFmpeg المحلي...")
        delay(200)

        val ffmpegBinary = findFfmpegBinary()
        if (ffmpegBinary != null && scriptSaved) {
            onProgress(0.85f, "جاري تنفيذ التصدير عبر FFmpeg...")
            val execOk = try {
                val proc = ProcessBuilder("sh", scriptFile.absolutePath)
                    .redirectErrorStream(true)
                    .start()
                proc.waitFor() == 0
            } catch (_: Exception) {
                false
            }
            onProgress(1.0f, if (execOk) "اكتمل التصدير بنجاح!" else "تعذّر التنفيذ المباشر — تم حفظ السكربت.")
            return@withContext ExportResult(
                success = true,
                outputPath = outputPath,
                scriptPath = scriptFile.absolutePath,
                command = command,
                executedNativeFfmpeg = execOk,
                message = if (execOk) {
                    "تم تصدير الفيديو إلى:\n$outputPath"
                } else {
                    "تم حفظ سكربت التصدير الجاهز في:\n${scriptFile.absolutePath}\nيمكنك تشغيله عبر FFmpeg أو Termux."
                }
            )
        }

        onProgress(1.0f, "تم تجهيز أمر FFmpeg وحفظ سكربت التصدير!")
        ExportResult(
            success = scriptSaved,
            outputPath = outputPath,
            scriptPath = if (scriptSaved) scriptFile.absolutePath else null,
            command = command,
            executedNativeFfmpeg = false,
            message = if (scriptSaved) {
                "تم تجهيز وحفظ سكربت التصدير الجاهز في:\n${scriptFile.absolutePath}\nلتنفيذ الترميز النهائي، شغّل الأمر عبر FFmpeg (مثل Termux)."
            } else {
                "تم توليد أمر FFmpeg بنجاح. انسخ الأمر لتنفيذه، وتأكد من منح إذن التخزين للوصول إلى $DEFAULT_OUTPUT_DIR."
            }
        )
    }

    private fun findFfmpegBinary(): String? {
        val candidates = listOf(
            "/system/bin/ffmpeg",
            "/usr/bin/ffmpeg",
            "/data/data/com.termux/files/usr/bin/ffmpeg"
        )
        return candidates.firstOrNull { File(it).canExecute() }
    }

    private fun rotationFilter(rotation: Int): String? = when (((rotation % 360) + 360) % 360) {
        90 -> "transpose=1"
        180 -> "hflip,vflip"
        270 -> "transpose=2"
        else -> null
    }

    /**
     * FFmpeg's atempo only accepts [0.5, 2.0], so speeds like 4.0x are chained as atempo=2.0,atempo=2.0.
     */
    private fun buildAtempoChain(speed: Float): String {
        val filters = mutableListOf<String>()
        var remaining = speed.coerceIn(0.25f, 4.0f)
        while (remaining > 2.0f) {
            filters += "atempo=2.0"
            remaining /= 2.0f
        }
        while (remaining < 0.5f) {
            filters += "atempo=0.5"
            remaining /= 0.5f
        }
        filters += "atempo=${formatFloat(remaining)}"
        return filters.joinToString(",")
    }

    fun parseSrtContent(content: String): List<SubtitleCue> {
        val cues = mutableListOf<SubtitleCue>()
        val normalized = content.replace("\r\n", "\n").replace("\r", "\n").trim()
        if (normalized.isBlank()) return emptyList()

        val blocks = normalized.split(Regex("\n\\s*\n"))
        var fallbackIndex = 1
        for (block in blocks) {
            val lines = block.lines().map { it.trim() }.filter { it.isNotEmpty() }
            if (lines.size < 2) continue

            val timeLineIdx = lines.indexOfFirst { it.contains("-->") }
            if (timeLineIdx == -1) continue

            val index = if (timeLineIdx > 0) lines[0].toIntOrNull() ?: fallbackIndex else fallbackIndex
            val times = lines[timeLineIdx].split("-->").map { it.trim() }
            if (times.size != 2) continue

            val startMs = parseSrtTimestamp(times[0]) ?: continue
            val endMs = parseSrtTimestamp(times[1]) ?: continue
            val text = lines.drop(timeLineIdx + 1).joinToString(" ").trim()
            if (text.isNotEmpty()) {
                cues += SubtitleCue(index, startMs, max(endMs, startMs + 300L), text)
                fallbackIndex++
            }
        }
        return cues
    }

    private fun parseSrtTimestamp(raw: String): Long? {
        val match = Regex("""(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})""").find(raw) ?: return null
        val (h, m, s, msStr) = match.destructured
        val ms = msStr.padEnd(3, '0').take(3).toLongOrNull() ?: 0L
        return (h.toLong() * 3600L + m.toLong() * 60L + s.toLong()) * 1000L + ms
    }

    private fun formatSec(ms: Long): String = String.format(Locale.US, "%.3f", ms.coerceAtLeast(0L) / 1000.0)

    private fun formatFloat(value: Float): String = String.format(Locale.US, "%.2f", value)

    private fun sanitizeFileName(name: String): String {
        val cleaned = name.trim()
            .replace(Regex("""[\\/:*?"<>|\s]+"""), "_")
            .trim('_')
        return cleaned.ifBlank { "ArkanTime_Project" }
    }

    private fun escapeDoubleQuotes(value: String): String = value.replace("\"", "\\\"")

    fun estimateClipListSummary(clips: List<VideoClip>): String {
        val totalMs = clips.sumOf { it.effectiveDurationMs }
        return "${clips.size} مقطع • ${formatSec(totalMs)} ث"
    }
}
