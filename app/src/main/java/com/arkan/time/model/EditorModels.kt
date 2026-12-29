package com.arkan.time.model

import java.util.UUID

data class VideoClip(
    val id: String = UUID.randomUUID().toString(),
    val uri: String,
    val name: String,
    val startMs: Long = 0L,
    val endMs: Long = 5_000L,
    val durationMs: Long = 5_000L,
    val speed: Float = 1.0f,
    val volume: Float = 1.0f,
    val isMuted: Boolean = false,
    val rotation: Int = 0,
    val filterName: String = FilterPresets.ORIGINAL
) {
    val trimmedDurationMs: Long
        get() = (endMs - startMs).coerceAtLeast(100L)

    val effectiveDurationMs: Long
        get() = (trimmedDurationMs / speed.coerceIn(0.25f, 4.0f)).toLong().coerceAtLeast(100L)

    val isImage: Boolean
        get() {
            val lower = (name.ifBlank { uri }).lowercase()
            return lower.endsWith(".jpg") ||
                lower.endsWith(".jpeg") ||
                lower.endsWith(".png") ||
                lower.endsWith(".webp") ||
                lower.endsWith(".gif") ||
                lower.endsWith(".bmp")
        }
}

data class TextOverlay(
    val id: String = UUID.randomUUID().toString(),
    val text: String,
    val startMs: Long = 0L,
    val endMs: Long = 3_000L,
    val fontSize: Float = 24f,
    val colorHex: String = "#FFFFFF",
    val xOffset: Float = 0f,
    val yOffset: Float = 0f
)

data class AudioTrack(
    val id: String = UUID.randomUUID().toString(),
    val uri: String,
    val name: String,
    val startMs: Long = 0L,
    val endMs: Long = 5_000L,
    val volume: Float = 1.0f
) {
    val durationMs: Long
        get() = (endMs - startMs).coerceAtLeast(100L)
}

data class ProjectState(
    val id: String = UUID.randomUUID().toString(),
    val name: String = "مشروع جديد",
    val aspectRatio: String = "9:16",
    val clips: List<VideoClip> = emptyList(),
    val texts: List<TextOverlay> = emptyList(),
    val audioTracks: List<AudioTrack> = emptyList(),
    val currentTimeMs: Long = 0L,
    val totalDurationMs: Long = 0L,
    val selectedClipId: String? = null,
    val updatedAt: Long = System.currentTimeMillis(),
    val srtFilePath: String? = null,
    val srtDisplayName: String? = null
) {
    fun withRecalculatedDuration(): ProjectState {
        val clipEnd = clips.sumOf { it.effectiveDurationMs }
        val textEnd = texts.maxOfOrNull { it.endMs } ?: 0L
        val audioEnd = audioTracks.maxOfOrNull { it.endMs } ?: 0L
        val computed = maxOf(clipEnd, textEnd, audioEnd)
        val clampedTime = currentTimeMs.coerceIn(0L, computed)
        return copy(
            totalDurationMs = computed,
            currentTimeMs = clampedTime,
            updatedAt = System.currentTimeMillis()
        )
    }

    fun selectedClip(): VideoClip? = clips.firstOrNull { it.id == selectedClipId }

    fun clipTimelineBounds(): List<Triple<VideoClip, Long, Long>> {
        var cursor = 0L
        return clips.map { clip ->
            val start = cursor
            val end = cursor + clip.effectiveDurationMs
            cursor = end
            Triple(clip, start, end)
        }
    }

    fun clipAtTime(timeMs: Long): Triple<VideoClip, Long, Long>? {
        if (clips.isEmpty()) return null
        val bounds = clipTimelineBounds()
        return bounds.firstOrNull { timeMs >= it.second && timeMs < it.third } ?: bounds.lastOrNull()
    }
}

object AspectRatioPresets {
    const val PORTRAIT_9_16 = "9:16"
    const val LANDSCAPE_16_9 = "16:9"
    const val SQUARE_1_1 = "1:1"

    data class Spec(
        val ratio: String,
        val labelAr: String,
        val width: Int,
        val height: Int,
        val floatRatio: Float
    )

    val all: List<Spec> = listOf(
        Spec(PORTRAIT_9_16, "9:16 عمودي", 1080, 1920, 9f / 16f),
        Spec(LANDSCAPE_16_9, "16:9 أفقي", 1920, 1080, 16f / 9f),
        Spec(SQUARE_1_1, "1:1 مربع", 1080, 1080, 1f)
    )

    fun specFor(ratio: String): Spec = all.firstOrNull { it.ratio == ratio } ?: all.first()
}

object FilterPresets {
    const val ORIGINAL = "أصلي"
    const val CINEMATIC = "سينمائي"
    const val WARM = "دافئ"
    const val COOL = "بارد"
    const val BW = "أبيض وأسود"
    const val VINTAGE = "عتيق"
    const val VIVID = "زاهي"

    data class FilterSpec(
        val name: String,
        val ffmpegFilter: String,
        val previewTintHex: String,
        val previewTintAlpha: Float
    )

    val all: List<FilterSpec> = listOf(
        FilterSpec(ORIGINAL, "", "#000000", 0f),
        FilterSpec(CINEMATIC, "eq=contrast=1.18:brightness=-0.03:saturation=0.88,colorbalance=rs=-0.04:gs=0.01:bs=0.06", "#0D2B3E", 0.20f),
        FilterSpec(WARM, "eq=saturation=1.15:brightness=0.02,colorbalance=rs=0.08:gs=0.03:bs=-0.07", "#FF8C3B", 0.16f),
        FilterSpec(COOL, "eq=saturation=1.05:contrast=1.05,colorbalance=rs=-0.06:gs=0.01:bs=0.09", "#3B9EFF", 0.16f),
        FilterSpec(BW, "hue=s=0,eq=contrast=1.15", "#808080", 0.42f),
        FilterSpec(VINTAGE, "colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131,eq=contrast=0.95", "#B58B55", 0.24f),
        FilterSpec(VIVID, "eq=saturation=1.45:contrast=1.12:brightness=0.02", "#00E5CC", 0.08f)
    )

    fun specFor(name: String): FilterSpec = all.firstOrNull { it.name == name } ?: all.first()
}

data class SubtitleCue(
    val index: Int,
    val startMs: Long,
    val endMs: Long,
    val text: String
)

fun formatTimeMs(ms: Long): String {
    val safeMs = ms.coerceAtLeast(0L)
    val totalSeconds = safeMs / 1000L
    val minutes = totalSeconds / 60L
    val seconds = totalSeconds % 60L
    return String.format("%02d:%02d", minutes, seconds)
}

fun formatTimeMsWithTenths(ms: Long): String {
    val safeMs = ms.coerceAtLeast(0L)
    val totalSeconds = safeMs / 1000L
    val tenths = (safeMs % 1000L) / 100L
    val minutes = totalSeconds / 60L
    val seconds = totalSeconds % 60L
    return String.format("%02d:%02d.%d", minutes, seconds, tenths)
}
