package com.arkan.time.model

data class ProjectItem(
    val id: String,
    val code: String,
    val title: String,
    val dateLabel: String,
    val durationLabel: String,
    val sizeLabel: String,
    val aspectRatio: String = "9:16",
    val clipCount: Int = 0,
    val textCount: Int = 0,
    val thumbnailUri: String? = null
)

enum class TrackType { VIDEO, AUDIO, TEXT, OVERLAY }

data class TimelineClip(
    val id: String,
    val label: String,
    val trackType: TrackType,
    val startMs: Long,
    val durationMs: Long,
    val muted: Boolean = false
)

data class ExportConfig(
    val resolution: String = "1080p",
    val fps: Int = 30,
    val bitrateMbps: Int = 18
)
