package com.arkan.time.ui

import android.graphics.BitmapFactory
import android.net.Uri
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Redo
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.automirrored.rounded.RotateRight
import androidx.compose.material.icons.automirrored.rounded.VolumeOff
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AspectRatio
import androidx.compose.material.icons.rounded.AudioFile
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.ClosedCaption
import androidx.compose.material.icons.rounded.ContentCut
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.FilterVintage
import androidx.compose.material.icons.rounded.Fullscreen
import androidx.compose.material.icons.rounded.FullscreenExit
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material.icons.rounded.TextFields
import androidx.compose.material.icons.rounded.VideoLibrary
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.ui.PlayerView
import com.arkan.time.engine.FfmpegExporter
import com.arkan.time.engine.ProjectStorage
import com.arkan.time.engine.VideoPlayerManager
import com.arkan.time.model.AspectRatioPresets
import com.arkan.time.model.FilterPresets
import com.arkan.time.model.ProjectState
import com.arkan.time.model.SubtitleCue
import com.arkan.time.model.TextOverlay
import com.arkan.time.model.VideoClip
import com.arkan.time.model.formatTimeMs
import com.arkan.time.ui.theme.ArkanColors
import com.arkan.time.ui.theme.parseHexColor
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.util.UUID
import kotlin.math.roundToInt

private enum class EditorPanel {
    NONE,
    SPEED,
    AUDIO,
    TEXT,
    FILTERS,
    RATIO,
    SRT
}

@Composable
fun EditorScreen(
    project: ProjectState,
    storage: ProjectStorage,
    onProjectChange: (ProjectState) -> Unit,
    onBack: () -> Unit,
    onPickMedia: () -> Unit,
    onPickAudio: () -> Unit,
    onPickSrt: () -> Unit
) {
    val context = LocalContext.current
    val playerManager = remember { VideoPlayerManager(context) }

    val isPlaying by playerManager.isPlaying.collectAsState()
    val playbackError by playerManager.playbackError.collectAsState()

    DisposableEffect(Unit) {
        onDispose {
            playerManager.release()
        }
    }

    var activePanel by remember { mutableStateOf(EditorPanel.NONE) }
    var isFullscreen by remember { mutableStateOf(false) }
    var showExportDialog by remember { mutableStateOf(false) }
    var showRenameDialog by remember { mutableStateOf(false) }
    var renameDraft by remember(project.name) { mutableStateOf(project.name) }
    var statusToast by remember { mutableStateOf<String?>(null) }

    var selectedTextId by remember { mutableStateOf<String?>(null) }
    var selectedAudioId by remember { mutableStateOf<String?>(null) }

    // Undo / Redo snapshot stacks
    val undoStack = remember { mutableStateListOf<ProjectState>() }
    val redoStack = remember { mutableStateListOf<ProjectState>() }

    fun commitEdit(next: ProjectState, recordUndo: Boolean = true) {
        if (recordUndo) {
            undoStack.add(project)
            if (undoStack.size > 30) undoStack.removeAt(0)
            redoStack.clear()
        }
        onProjectChange(next.withRecalculatedDuration())
    }

    fun performUndo() {
        if (undoStack.isNotEmpty()) {
            redoStack.add(project)
            val prev = undoStack.removeAt(undoStack.lastIndex)
            onProjectChange(prev)
            statusToast = "تم التراجع"
        }
    }

    fun performRedo() {
        if (redoStack.isNotEmpty()) {
            undoStack.add(project)
            val next = redoStack.removeAt(redoStack.lastIndex)
            onProjectChange(next)
            statusToast = "تمت الإعادة"
        }
    }

    // Clear short toast automatically
    LaunchedEffect(statusToast) {
        if (statusToast != null) {
            delay(2000)
            statusToast = null
        }
    }

    // Parse SRT cues whenever srtFilePath changes
    val srtCues = remember(project.srtFilePath) {
        val path = project.srtFilePath ?: return@remember emptyList<SubtitleCue>()
        val text = storage.readFileText(path) ?: return@remember emptyList<SubtitleCue>()
        FfmpegExporter.parseSrtContent(text)
    }

    // Determine active clip at playhead
    val activeClipTuple = remember(project.clips, project.currentTimeMs) {
        project.clipAtTime(project.currentTimeMs)
    }
    val activeClip = activeClipTuple?.first
    val activeClipOffsetMs = activeClipTuple?.second ?: 0L

    // Sync active clip into ExoPlayer
    LaunchedEffect(
        activeClip?.id,
        activeClip?.uri,
        activeClip?.startMs,
        activeClip?.endMs,
        activeClip?.speed,
        activeClip?.volume,
        activeClip?.isMuted
    ) {
        if (activeClip != null) {
            val localPos = activeClip.startMs + ((project.currentTimeMs - activeClipOffsetMs) * activeClip.speed).toLong()
            playerManager.loadClip(activeClip, localPos)
        } else {
            playerManager.loadClip(null)
        }
    }

    // Sync first audio track preview
    LaunchedEffect(project.audioTracks, project.currentTimeMs, isPlaying) {
        playerManager.syncAudioTrack(project.audioTracks.firstOrNull(), project.currentTimeMs, isPlaying)
    }

    // Smooth timeline playback ticker
    LaunchedEffect(isPlaying, project.totalDurationMs, project.clips) {
        if (!isPlaying) return@LaunchedEffect
        val tickMs = 50L
        while (isPlaying) {
            delay(tickMs)
            val nextTime = project.currentTimeMs + tickMs
            if (nextTime >= project.totalDurationMs) {
                playerManager.pause()
                onProjectChange(project.copy(currentTimeMs = 0L))
                break
            } else {
                onProjectChange(project.copy(currentTimeMs = nextTime))
            }
        }
    }

    // Image bitmap preview when active clip is a still image
    var imageBitmap by remember { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(activeClip?.id, activeClip?.uri) {
        if (activeClip != null && activeClip.isImage) {
            imageBitmap = withContext(Dispatchers.IO) {
                try {
                    context.contentResolver.openInputStream(Uri.parse(activeClip.uri))?.use { stream ->
                        BitmapFactory.decodeStream(stream)?.asImageBitmap()
                    }
                } catch (_: Exception) {
                    null
                }
            }
        } else {
            imageBitmap = null
        }
    }

    val selectedClip = project.selectedClip() ?: activeClip
    val selectedText = project.texts.firstOrNull { it.id == selectedTextId }
    val selectedAudio = project.audioTracks.firstOrNull { it.id == selectedAudioId }
    val activeFilterSpec = remember(activeClip?.filterName) {
        FilterPresets.specFor(activeClip?.filterName ?: FilterPresets.ORIGINAL)
    }
    val ratioSpec = remember(project.aspectRatio) { AspectRatioPresets.specFor(project.aspectRatio) }
    val activeSrtCue = remember(srtCues, project.currentTimeMs) {
        srtCues.firstOrNull { project.currentTimeMs in it.startMs..it.endMs }
    }

    fun seekToProjectTime(timeMs: Long) {
        val clamped = timeMs.coerceIn(0L, project.totalDurationMs)
        onProjectChange(project.copy(currentTimeMs = clamped))
        val targetTuple = project.clipAtTime(clamped)
        if (targetTuple != null) {
            val (clip, clipStart, _) = targetTuple
            val localPos = clip.startMs + ((clamped - clipStart) * clip.speed).toLong()
            playerManager.loadClip(clip, localPos)
        }
    }

    fun splitAtPlayhead() {
        val tuple = project.clipAtTime(project.currentTimeMs)
        if (tuple == null) {
            statusToast = "أضف مقطعاً أولاً للقص"
            return
        }
        val (clip, clipStartMs, clipEndMs) = tuple
        val marginMs = 150L
        if (project.currentTimeMs <= clipStartMs + marginMs || project.currentTimeMs >= clipEndMs - marginMs) {
            statusToast = "حرّك المؤشر داخل المقطع للقص عنده"
            return
        }
        val sourceSplitMs = (clip.startMs + ((project.currentTimeMs - clipStartMs) * clip.speed).toLong())
            .coerceIn(clip.startMs + 100L, clip.endMs - 100L)

        val firstPart = clip.copy(
            id = UUID.randomUUID().toString(),
            endMs = sourceSplitMs
        )
        val secondPart = clip.copy(
            id = UUID.randomUUID().toString(),
            name = "${clip.name} (2)",
            startMs = sourceSplitMs
        )
        val idx = project.clips.indexOfFirst { it.id == clip.id }
        if (idx >= 0) {
            val updated = project.clips.toMutableList().apply {
                removeAt(idx)
                add(idx, firstPart)
                add(idx + 1, secondPart)
            }
            commitEdit(project.copy(clips = updated, selectedClipId = secondPart.id))
            statusToast = "تم قص المقطع عند المؤشر"
        }
    }

    fun deleteSelected() {
        when {
            selectedTextId != null -> {
                val updatedTexts = project.texts.filterNot { it.id == selectedTextId }
                selectedTextId = null
                commitEdit(project.copy(texts = updatedTexts))
                statusToast = "تم حذف النص"
            }
            selectedAudioId != null -> {
                val updatedAudio = project.audioTracks.filterNot { it.id == selectedAudioId }
                selectedAudioId = null
                commitEdit(project.copy(audioTracks = updatedAudio))
                statusToast = "تم حذف المسار الصوتي"
            }
            selectedClip != null -> {
                val updatedClips = project.clips.filterNot { it.id == selectedClip.id }
                commitEdit(project.copy(clips = updatedClips, selectedClipId = updatedClips.firstOrNull()?.id))
                statusToast = "تم حذف المقطع"
            }
            else -> {
                statusToast = "اختر مقطعاً أو نصاً أو صوتاً للحذف"
            }
        }
    }

    fun rotateSelectedClip() {
        val target = selectedClip
        if (target == null) {
            statusToast = "اختر مقطعاً للتدوير"
            return
        }
        val nextRot = (target.rotation + 90) % 360
        val updatedClips = project.clips.map { if (it.id == target.id) it.copy(rotation = nextRot) else it }
        commitEdit(project.copy(clips = updatedClips, selectedClipId = target.id))
        statusToast = "تدوير ${nextRot}°"
    }

    fun updateSelectedClip(transform: (VideoClip) -> VideoClip) {
        val target = selectedClip ?: return
        val updatedClips = project.clips.map { if (it.id == target.id) transform(it) else it }
        commitEdit(project.copy(clips = updatedClips, selectedClipId = target.id))
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ArkanColors.Background)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        // 1) Top Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(56.dp)
                .padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = {
                playerManager.pause()
                onBack()
            }) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                    contentDescription = "رجوع",
                    tint = ArkanColors.TextPrimary
                )
            }

            Column(
                modifier = Modifier
                    .weight(1f)
                    .clickable {
                        renameDraft = project.name
                        showRenameDialog = true
                    }
                    .padding(horizontal = 6.dp)
            ) {
                Text(
                    text = project.name,
                    color = ArkanColors.TextPrimary,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = "${ratioSpec.width}x${ratioSpec.height}",
                    color = ArkanColors.TextMuted,
                    fontSize = 10.sp
                )
            }

            // Aspect ratio quick selector pill
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(10.dp))
                    .background(ArkanColors.SurfaceElevated)
                    .border(1.dp, ArkanColors.Border, RoundedCornerShape(10.dp))
                    .clickable {
                        activePanel = if (activePanel == EditorPanel.RATIO) EditorPanel.NONE else EditorPanel.RATIO
                    }
                    .padding(horizontal = 10.dp, vertical = 6.dp)
            ) {
                Text(
                    text = project.aspectRatio,
                    color = ArkanColors.Accent,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold
                )
            }

            Spacer(modifier = Modifier.width(8.dp))

            // Export button ("تصدير")
            Button(
                onClick = {
                    playerManager.pause()
                    showExportDialog = true
                },
                colors = ButtonDefaults.buttonColors(containerColor = ArkanColors.Accent),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.height(36.dp)
            ) {
                Text(
                    text = "تصدير",
                    color = Color(0xFF041C19),
                    fontSize = 13.sp,
                    fontWeight = FontWeight.ExtraBold
                )
            }
        }

        // 2) Center Video Preview Stage
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(if (isFullscreen) 1f else 0.56f)
                .background(Color(0xFF060608))
                .padding(horizontal = 14.dp, vertical = 8.dp),
            contentAlignment = Alignment.Center
        ) {
            Box(
                modifier = Modifier
                    .fillMaxHeight()
                    .aspectRatio(ratioSpec.floatRatio, matchHeightConstraintsFirst = true)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color(0xFF101018))
                    .border(1.dp, ArkanColors.Border, RoundedCornerShape(14.dp)),
                contentAlignment = Alignment.Center
            ) {
                when {
                    activeClip == null -> {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center,
                            modifier = Modifier
                                .fillMaxSize()
                                .clickable(onClick = onPickMedia)
                                .padding(16.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(56.dp)
                                    .clip(CircleShape)
                                    .background(ArkanColors.AccentContainer),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.VideoLibrary,
                                    contentDescription = null,
                                    tint = ArkanColors.Accent,
                                    modifier = Modifier.size(28.dp)
                                )
                            }
                            Spacer(modifier = Modifier.height(10.dp))
                            Text(
                                text = "أضف فيديو أو صورة للبدء",
                                color = ArkanColors.TextPrimary,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.SemiBold,
                                textAlign = TextAlign.Center
                            )
                            Text(
                                text = "يدعم 9:16 و 16:9 و 1:1",
                                color = ArkanColors.TextMuted,
                                fontSize = 11.sp
                            )
                        }
                    }

                    activeClip.isImage -> {
                        val bmp = imageBitmap
                        if (bmp != null) {
                            Image(
                                bitmap = bmp,
                                contentDescription = activeClip.name,
                                contentScale = ContentScale.Fit,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .graphicsLayer {
                                        rotationZ = activeClip.rotation.toFloat()
                                    }
                            )
                        } else {
                            Text(
                                text = activeClip.name,
                                color = ArkanColors.TextSecondary,
                                fontSize = 12.sp
                            )
                        }
                    }

                    else -> {
                        AndroidView(
                            factory = { ctx ->
                                PlayerView(ctx).apply {
                                    useController = false
                                    player = playerManager.exoPlayer
                                }
                            },
                            update = { view ->
                                if (view.player !== playerManager.exoPlayer) {
                                    view.player = playerManager.exoPlayer
                                }
                            },
                            modifier = Modifier
                                .fillMaxSize()
                                .graphicsLayer {
                                    rotationZ = activeClip.rotation.toFloat()
                                }
                        )
                    }
                }

                // Live visual tint preview for selected color filter preset
                if (activeClip != null && activeFilterSpec.previewTintAlpha > 0f) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                parseHexColor(activeFilterSpec.previewTintHex)
                                    .copy(alpha = activeFilterSpec.previewTintAlpha)
                            )
                    )
                }

                // Interactive draggable Text Overlays
                project.texts.filter { project.currentTimeMs in it.startMs..it.endMs }.forEach { overlay ->
                    val isSelected = overlay.id == selectedTextId
                    Box(
                        modifier = Modifier
                            .offset {
                                IntOffset(
                                    overlay.xOffset.roundToInt(),
                                    overlay.yOffset.roundToInt()
                                )
                            }
                            .pointerInput(overlay.id) {
                                detectDragGestures(
                                    onDragStart = {
                                        selectedTextId = overlay.id
                                        selectedAudioId = null
                                    },
                                    onDrag = { change, dragAmount ->
                                        change.consume()
                                        val updated = project.texts.map { item ->
                                            if (item.id == overlay.id) {
                                                item.copy(
                                                    xOffset = item.xOffset + dragAmount.x,
                                                    yOffset = item.yOffset + dragAmount.y
                                                )
                                            } else item
                                        }
                                        onProjectChange(project.copy(texts = updated))
                                    }
                                )
                            }
                            .clickable {
                                selectedTextId = overlay.id
                                selectedAudioId = null
                                activePanel = EditorPanel.TEXT
                            }
                            .then(
                                if (isSelected) {
                                    Modifier
                                        .border(1.5.dp, ArkanColors.Gold, RoundedCornerShape(8.dp))
                                        .padding(horizontal = 8.dp, vertical = 4.dp)
                                } else {
                                    Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                }
                            )
                    ) {
                        Text(
                            text = overlay.text,
                            color = parseHexColor(overlay.colorHex, Color.White),
                            fontSize = overlay.fontSize.sp,
                            fontWeight = FontWeight.Bold,
                            textAlign = TextAlign.Center
                        )
                    }
                }

                // Active SRT Subtitle cue preview
                activeSrtCue?.let { cue ->
                    Box(
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .padding(horizontal = 12.dp, vertical = 14.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .background(Color.Black.copy(alpha = 0.72f))
                            .padding(horizontal = 10.dp, vertical = 5.dp)
                    ) {
                        Text(
                            text = cue.text,
                            color = Color.White,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                            textAlign = TextAlign.Center
                        )
                    }
                }

                // Error hint overlay if playback fails
                playbackError?.let { msg ->
                    Box(
                        modifier = Modifier
                            .align(Alignment.TopCenter)
                            .padding(8.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .background(ArkanColors.DangerContainer.copy(alpha = 0.92f))
                            .padding(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Text(text = msg, color = Color.White, fontSize = 10.sp)
                    }
                }
            }

            // Toast badge
            statusToast?.let { msg ->
                Box(
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .padding(top = 6.dp)
                        .clip(CircleShape)
                        .background(ArkanColors.SurfaceElevated.copy(alpha = 0.95f))
                        .border(1.dp, ArkanColors.Accent.copy(alpha = 0.5f), CircleShape)
                        .padding(horizontal = 14.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = msg,
                        color = ArkanColors.Accent,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }

        // 3) Playback Controls Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
                .background(ArkanColors.Surface)
                .border(width = 0.5.dp, color = ArkanColors.Border)
                .padding(horizontal = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Current time / Total time
            Text(
                text = "${formatTimeMs(project.currentTimeMs)} / ${formatTimeMs(project.totalDurationMs)}",
                color = ArkanColors.TextPrimary,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.weight(1f)
            )

            // Play / Pause
            IconButton(
                onClick = {
                    if (project.clips.isEmpty()) {
                        statusToast = "أضف مقطعاً أولاً للتشغيل"
                    } else {
                        playerManager.togglePlayPause()
                    }
                },
                modifier = Modifier
                    .size(38.dp)
                    .clip(CircleShape)
                    .background(ArkanColors.Accent)
            ) {
                Icon(
                    imageVector = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                    contentDescription = if (isPlaying) "إيقاف مؤقت" else "تشغيل",
                    tint = Color(0xFF041C19),
                    modifier = Modifier.size(22.dp)
                )
            }

            Spacer(modifier = Modifier.weight(0.5f))

            // Undo
            IconButton(onClick = { performUndo() }, enabled = undoStack.isNotEmpty()) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.Undo,
                    contentDescription = "تراجع",
                    tint = if (undoStack.isNotEmpty()) ArkanColors.TextPrimary else ArkanColors.TextMuted,
                    modifier = Modifier.size(20.dp)
                )
            }
            // Redo
            IconButton(onClick = { performRedo() }, enabled = redoStack.isNotEmpty()) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.Redo,
                    contentDescription = "إعادة",
                    tint = if (redoStack.isNotEmpty()) ArkanColors.TextPrimary else ArkanColors.TextMuted,
                    modifier = Modifier.size(20.dp)
                )
            }
            // Fullscreen preview toggle
            IconButton(onClick = { isFullscreen = !isFullscreen }) {
                Icon(
                    imageVector = if (isFullscreen) Icons.Rounded.FullscreenExit else Icons.Rounded.Fullscreen,
                    contentDescription = "ملء الشاشة",
                    tint = ArkanColors.TextPrimary,
                    modifier = Modifier.size(22.dp)
                )
            }
        }

        // 4) Multi-Track Timeline (hidden in fullscreen preview mode)
        AnimatedVisibility(visible = !isFullscreen) {
            TimelineView(
                project = project,
                selectedTextId = selectedTextId,
                selectedAudioId = selectedAudioId,
                isPlaying = isPlaying,
                onSeek = { timeMs -> seekToProjectTime(timeMs) },
                onSelectClip = { clipId ->
                    selectedTextId = null
                    selectedAudioId = null
                    onProjectChange(project.copy(selectedClipId = clipId))
                },
                onSelectText = { textId ->
                    selectedTextId = textId
                    selectedAudioId = null
                    activePanel = EditorPanel.TEXT
                },
                onSelectAudio = { audioId ->
                    selectedAudioId = audioId
                    selectedTextId = null
                    activePanel = EditorPanel.AUDIO
                },
                onAddClip = onPickMedia,
                onAddAudio = onPickAudio,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(162.dp)
            )
        }

        // 5) Contextual Tool Panel
        AnimatedVisibility(visible = activePanel != EditorPanel.NONE && !isFullscreen) {
            Surface(
                color = ArkanColors.SurfaceElevated,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(width = 0.5.dp, color = ArkanColors.Border)
            ) {
                when (activePanel) {
                    EditorPanel.SPEED -> SpeedPanel(
                        clip = selectedClip,
                        onSpeedChange = { speed ->
                            updateSelectedClip { it.copy(speed = speed) }
                            playerManager.setSpeed(speed)
                        },
                        onClose = { activePanel = EditorPanel.NONE }
                    )

                    EditorPanel.AUDIO -> AudioPanel(
                        clip = selectedClip,
                        selectedAudio = selectedAudio,
                        onToggleMute = { muted ->
                            updateSelectedClip { it.copy(isMuted = muted) }
                            playerManager.setVolume(selectedClip?.volume ?: 1f, muted)
                        },
                        onVolumeChange = { vol ->
                            updateSelectedClip { it.copy(volume = vol, isMuted = vol <= 0.01f) }
                            playerManager.setVolume(vol, vol <= 0.01f)
                        },
                        onPickAudio = onPickAudio,
                        onAudioTrackVolumeChange = { id, vol ->
                            val updated = project.audioTracks.map { if (it.id == id) it.copy(volume = vol) else it }
                            commitEdit(project.copy(audioTracks = updated))
                        },
                        onRemoveAudioTrack = { id ->
                            val updated = project.audioTracks.filterNot { it.id == id }
                            selectedAudioId = null
                            commitEdit(project.copy(audioTracks = updated))
                        },
                        onClose = { activePanel = EditorPanel.NONE }
                    )

                    EditorPanel.TEXT -> TextOverlayPanel(
                        currentTimeMs = project.currentTimeMs,
                        selectedText = selectedText,
                        onAddText = { text, size, colorHex, durMs ->
                            val overlay = TextOverlay(
                                text = text,
                                startMs = project.currentTimeMs,
                                endMs = project.currentTimeMs + durMs,
                                fontSize = size,
                                colorHex = colorHex
                            )
                            selectedTextId = overlay.id
                            commitEdit(project.copy(texts = project.texts + overlay))
                            statusToast = "تمت إضافة النص"
                        },
                        onUpdateText = { updatedOverlay ->
                            val updated = project.texts.map { if (it.id == updatedOverlay.id) updatedOverlay else it }
                            commitEdit(project.copy(texts = updated))
                        },
                        onDeleteText = { id ->
                            selectedTextId = null
                            commitEdit(project.copy(texts = project.texts.filterNot { it.id == id }))
                        },
                        onClose = { activePanel = EditorPanel.NONE }
                    )

                    EditorPanel.FILTERS -> FiltersPanel(
                        selectedFilterName = selectedClip?.filterName ?: FilterPresets.ORIGINAL,
                        hasClip = selectedClip != null,
                        onSelectFilter = { filterName ->
                            updateSelectedClip { it.copy(filterName = filterName) }
                            statusToast = "فلتر: $filterName"
                        },
                        onClose = { activePanel = EditorPanel.NONE }
                    )

                    EditorPanel.RATIO -> RatioPanel(
                        currentRatio = project.aspectRatio,
                        onSelectRatio = { ratio ->
                            commitEdit(project.copy(aspectRatio = ratio))
                            statusToast = "نسبة الأبعاد: $ratio"
                        },
                        onClose = { activePanel = EditorPanel.NONE }
                    )

                    EditorPanel.SRT -> SrtPanel(
                        srtDisplayName = project.srtDisplayName,
                        cueCount = srtCues.size,
                        onImportSrt = onPickSrt,
                        onClearSrt = {
                            commitEdit(project.copy(srtFilePath = null, srtDisplayName = null))
                            statusToast = "تم إزالة ملف الترجمة"
                        },
                        onClose = { activePanel = EditorPanel.NONE }
                    )

                    EditorPanel.NONE -> Unit
                }
            }
        }

        // 6) Bottom CapCut-Style Horizontal Toolbar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(68.dp)
                .background(ArkanColors.Surface)
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            ToolbarItem(
                label = "قص",
                icon = Icons.Rounded.ContentCut,
                isActive = false,
                onClick = { splitAtPlayhead() }
            )
            ToolbarItem(
                label = "حذف",
                icon = Icons.Rounded.DeleteOutline,
                isActive = false,
                tintOverride = ArkanColors.Danger,
                onClick = { deleteSelected() }
            )
            ToolbarItem(
                label = "سرعة",
                icon = Icons.Rounded.Speed,
                isActive = activePanel == EditorPanel.SPEED,
                onClick = { activePanel = if (activePanel == EditorPanel.SPEED) EditorPanel.NONE else EditorPanel.SPEED }
            )
            ToolbarItem(
                label = "صوت",
                icon = if (selectedClip?.isMuted == true) Icons.AutoMirrored.Rounded.VolumeOff else Icons.AutoMirrored.Rounded.VolumeUp,
                isActive = activePanel == EditorPanel.AUDIO,
                onClick = { activePanel = if (activePanel == EditorPanel.AUDIO) EditorPanel.NONE else EditorPanel.AUDIO }
            )
            ToolbarItem(
                label = "نص",
                icon = Icons.Rounded.TextFields,
                isActive = activePanel == EditorPanel.TEXT,
                onClick = { activePanel = if (activePanel == EditorPanel.TEXT) EditorPanel.NONE else EditorPanel.TEXT }
            )
            ToolbarItem(
                label = "فلاتر",
                icon = Icons.Rounded.FilterVintage,
                isActive = activePanel == EditorPanel.FILTERS,
                onClick = { activePanel = if (activePanel == EditorPanel.FILTERS) EditorPanel.NONE else EditorPanel.FILTERS }
            )
            ToolbarItem(
                label = "نسبة الأبعاد",
                icon = Icons.Rounded.AspectRatio,
                isActive = activePanel == EditorPanel.RATIO,
                onClick = { activePanel = if (activePanel == EditorPanel.RATIO) EditorPanel.NONE else EditorPanel.RATIO }
            )
            ToolbarItem(
                label = "ترجمة SRT",
                icon = Icons.Rounded.ClosedCaption,
                isActive = activePanel == EditorPanel.SRT,
                onClick = { activePanel = if (activePanel == EditorPanel.SRT) EditorPanel.NONE else EditorPanel.SRT }
            )
            ToolbarItem(
                label = "تدوير",
                icon = Icons.AutoMirrored.Rounded.RotateRight,
                isActive = false,
                onClick = { rotateSelectedClip() }
            )
        }
    }

    if (showExportDialog) {
        ExportDialog(
            project = project,
            onDismiss = { showExportDialog = false }
        )
    }

    if (showRenameDialog) {
        AlertDialog(
            onDismissRequest = { showRenameDialog = false },
            containerColor = ArkanColors.SurfaceElevated,
            titleContentColor = ArkanColors.TextPrimary,
            title = { Text("تعديل اسم المشروع") },
            text = {
                OutlinedTextField(
                    value = renameDraft,
                    onValueChange = { renameDraft = it },
                    singleLine = true,
                    label = { Text("اسم المشروع") },
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = ArkanColors.Accent,
                        focusedLabelColor = ArkanColors.Accent,
                        focusedTextColor = ArkanColors.TextPrimary,
                        unfocusedTextColor = ArkanColors.TextPrimary
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        val cleaned = renameDraft.trim()
                        if (cleaned.isNotEmpty()) {
                            commitEdit(project.copy(name = cleaned))
                        }
                        showRenameDialog = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = ArkanColors.Accent)
                ) {
                    Text("حفظ", color = Color(0xFF041C19), fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showRenameDialog = false }) {
                    Text("إلغاء", color = ArkanColors.TextSecondary)
                }
            }
        )
    }
}

@Composable
private fun ToolbarItem(
    label: String,
    icon: ImageVector,
    isActive: Boolean,
    tintOverride: Color? = null,
    onClick: () -> Unit
) {
    val contentColor = when {
        isActive -> ArkanColors.Accent
        tintOverride != null -> tintOverride
        else -> ArkanColors.TextPrimary
    }

    Column(
        modifier = Modifier
            .clip(RoundedCornerShape(12.dp))
            .background(if (isActive) ArkanColors.AccentContainer else Color.Transparent)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = contentColor,
            modifier = Modifier.size(22.dp)
        )
        Spacer(modifier = Modifier.height(3.dp))
        Text(
            text = label,
            color = contentColor,
            fontSize = 10.sp,
            fontWeight = if (isActive) FontWeight.Bold else FontWeight.Medium,
            maxLines = 1
        )
    }
}

@Composable
private fun PanelHeader(title: String, onClose: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = title,
            color = ArkanColors.TextPrimary,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.weight(1f)
        )
        IconButton(onClick = onClose, modifier = Modifier.size(28.dp)) {
            Icon(
                imageVector = Icons.Rounded.Close,
                contentDescription = "إغلاق",
                tint = ArkanColors.TextSecondary,
                modifier = Modifier.size(18.dp)
            )
        }
    }
}

@Composable
private fun SpeedPanel(
    clip: VideoClip?,
    onSpeedChange: (Float) -> Unit,
    onClose: () -> Unit
) {
    val presets = listOf(0.5f, 1.0f, 1.5f, 2.0f, 3.0f, 4.0f)
    val currentSpeed = clip?.speed ?: 1.0f

    Column(
        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        PanelHeader("سرعة المقطع (${String.format("%.1f", currentSpeed)}x)", onClose)
        if (clip == null) {
            Text("اختر مقطعاً لتعديل السرعة", color = ArkanColors.TextSecondary, fontSize = 12.sp)
        } else {
            Slider(
                value = currentSpeed.coerceIn(0.5f, 4.0f),
                onValueChange = { onSpeedChange(((it * 10).roundToInt() / 10f)) },
                valueRange = 0.5f..4.0f,
                colors = SliderDefaults.colors(
                    thumbColor = ArkanColors.Accent,
                    activeTrackColor = ArkanColors.Accent
                )
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                presets.forEach { preset ->
                    val selected = kotlin.math.abs(currentSpeed - preset) < 0.06f
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(8.dp))
                            .background(if (selected) ArkanColors.AccentContainer else ArkanColors.Surface)
                            .border(
                                1.dp,
                                if (selected) ArkanColors.Accent else ArkanColors.Border,
                                RoundedCornerShape(8.dp)
                            )
                            .clickable { onSpeedChange(preset) }
                            .padding(vertical = 6.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "${preset}x",
                            color = if (selected) ArkanColors.Accent else ArkanColors.TextSecondary,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AudioPanel(
    clip: VideoClip?,
    selectedAudio: com.arkan.time.model.AudioTrack?,
    onToggleMute: (Boolean) -> Unit,
    onVolumeChange: (Float) -> Unit,
    onPickAudio: () -> Unit,
    onAudioTrackVolumeChange: (String, Float) -> Unit,
    onRemoveAudioTrack: (String) -> Unit,
    onClose: () -> Unit
) {
    Column(
        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        PanelHeader("إعدادات الصوت", onClose)
        if (selectedAudio != null) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = "المسار: ${selectedAudio.name}",
                    color = ArkanColors.AudioPurple,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.weight(1f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                TextButton(onClick = { onRemoveAudioTrack(selectedAudio.id) }) {
                    Text("إزالة", color = ArkanColors.Danger, fontSize = 12.sp)
                }
            }
            Slider(
                value = selectedAudio.volume.coerceIn(0f, 1.5f),
                onValueChange = { onAudioTrackVolumeChange(selectedAudio.id, it) },
                valueRange = 0f..1.5f,
                colors = SliderDefaults.colors(
                    thumbColor = ArkanColors.AudioPurple,
                    activeTrackColor = ArkanColors.AudioPurple
                )
            )
        } else if (clip != null) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = if (clip.isMuted) "كتم صوت المقطع: مفعّل" else "مستوى الصوت: ${(clip.volume * 100).toInt()}%",
                    color = ArkanColors.TextPrimary,
                    fontSize = 12.sp
                )
                Switch(
                    checked = clip.isMuted,
                    onCheckedChange = onToggleMute,
                    colors = SwitchDefaults.colors(checkedTrackColor = ArkanColors.Danger)
                )
            }
            Slider(
                value = if (clip.isMuted) 0f else clip.volume.coerceIn(0f, 1.5f),
                onValueChange = onVolumeChange,
                valueRange = 0f..1.5f,
                colors = SliderDefaults.colors(
                    thumbColor = ArkanColors.Accent,
                    activeTrackColor = ArkanColors.Accent
                )
            )
        }

        OutlinedButton(
            onClick = onPickAudio,
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(10.dp)
        ) {
            Icon(
                imageVector = Icons.Rounded.AudioFile,
                contentDescription = null,
                tint = ArkanColors.AudioPurple,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(6.dp))
            Text("إضافة موسيقى / صوت من الجهاز", color = ArkanColors.TextPrimary, fontSize = 12.sp)
        }
    }
}

@Composable
private fun TextOverlayPanel(
    currentTimeMs: Long,
    selectedText: TextOverlay?,
    onAddText: (String, Float, String, Long) -> Unit,
    onUpdateText: (TextOverlay) -> Unit,
    onDeleteText: (String) -> Unit,
    onClose: () -> Unit
) {
    val palette = listOf("#FFFFFF", "#00E5CC", "#F5C451", "#FF5263", "#7C5CFF", "#000000")
    var draftText by remember(selectedText?.id) { mutableStateOf(selectedText?.text ?: "") }
    var draftSize by remember(selectedText?.id) { mutableFloatStateOf(selectedText?.fontSize ?: 24f) }
    var draftColor by remember(selectedText?.id) { mutableStateOf(selectedText?.colorHex ?: "#FFFFFF") }

    Column(
        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        PanelHeader(if (selectedText != null) "تعديل النص" else "إضافة نص على الفيديو", onClose)
        OutlinedTextField(
            value = draftText,
            onValueChange = { draftText = it },
            singleLine = true,
            placeholder = { Text("اكتب النص هنا...", color = ArkanColors.TextMuted) },
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = ArkanColors.Gold,
                focusedTextColor = ArkanColors.TextPrimary,
                unfocusedTextColor = ArkanColors.TextPrimary
            ),
            modifier = Modifier.fillMaxWidth()
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            palette.forEach { hex ->
                val isSelected = draftColor.equals(hex, ignoreCase = true)
                Box(
                    modifier = Modifier
                        .size(26.dp)
                        .clip(CircleShape)
                        .background(parseHexColor(hex))
                        .border(
                            width = if (isSelected) 2.5.dp else 1.dp,
                            color = if (isSelected) ArkanColors.Accent else ArkanColors.Border,
                            shape = CircleShape
                        )
                        .clickable { draftColor = hex }
                )
            }
            Spacer(modifier = Modifier.weight(1f))
            Text("${draftSize.toInt()}sp", color = ArkanColors.TextSecondary, fontSize = 11.sp)
        }
        Slider(
            value = draftSize.coerceIn(14f, 52f),
            onValueChange = { draftSize = it },
            valueRange = 14f..52f,
            colors = SliderDefaults.colors(thumbColor = ArkanColors.Gold, activeTrackColor = ArkanColors.Gold)
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (selectedText != null) {
                OutlinedButton(
                    onClick = { onDeleteText(selectedText.id) },
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Text("حذف النص", color = ArkanColors.Danger, fontSize = 12.sp)
                }
                Button(
                    onClick = {
                        if (draftText.isNotBlank()) {
                            onUpdateText(selectedText.copy(text = draftText.trim(), fontSize = draftSize, colorHex = draftColor))
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = ArkanColors.Gold),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.weight(1.4f)
                ) {
                    Text("تحديث", color = Color(0xFF1E1603), fontWeight = FontWeight.Bold)
                }
            } else {
                Button(
                    onClick = {
                        val content = draftText.trim().ifBlank { "أركان تايم" }
                        onAddText(content, draftSize, draftColor, 3_000L)
                        draftText = ""
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = ArkanColors.Gold),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, tint = Color(0xFF1E1603), modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "إضافة عند ${formatTimeMs(currentTimeMs)}",
                        color = Color(0xFF1E1603),
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

@Composable
private fun FiltersPanel(
    selectedFilterName: String,
    hasClip: Boolean,
    onSelectFilter: (String) -> Unit,
    onClose: () -> Unit
) {
    Column(
        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        PanelHeader("فلاتر الألوان", onClose)
        if (!hasClip) {
            Text("أضف مقطعاً أولاً لتطبيق الفلاتر", color = ArkanColors.TextSecondary, fontSize = 12.sp)
        } else {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                FilterPresets.all.forEach { spec ->
                    val selected = spec.name == selectedFilterName
                    Column(
                        modifier = Modifier
                            .width(68.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (selected) ArkanColors.AccentContainer else ArkanColors.Surface)
                            .border(
                                if (selected) 1.5.dp else 1.dp,
                                if (selected) ArkanColors.Accent else ArkanColors.Border,
                                RoundedCornerShape(12.dp)
                            )
                            .clickable { onSelectFilter(spec.name) }
                            .padding(vertical = 8.dp, horizontal = 6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Box(
                            modifier = Modifier
                                .size(30.dp)
                                .clip(CircleShape)
                                .background(
                                    if (spec.previewTintAlpha == 0f) Color(0xFF3A3F50)
                                    else parseHexColor(spec.previewTintHex)
                                )
                        )
                        Spacer(modifier = Modifier.height(5.dp))
                        Text(
                            text = spec.name,
                            color = if (selected) ArkanColors.Accent else ArkanColors.TextPrimary,
                            fontSize = 10.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun RatioPanel(
    currentRatio: String,
    onSelectRatio: (String) -> Unit,
    onClose: () -> Unit
) {
    Column(
        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        PanelHeader("نسبة الأبعاد (Canvas)", onClose)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            AspectRatioPresets.all.forEach { preset ->
                val selected = preset.ratio == currentRatio
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (selected) ArkanColors.AccentContainer else ArkanColors.Surface)
                        .border(
                            if (selected) 1.5.dp else 1.dp,
                            if (selected) ArkanColors.Accent else ArkanColors.Border,
                            RoundedCornerShape(12.dp)
                        )
                        .clickable { onSelectRatio(preset.ratio) }
                        .padding(vertical = 10.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = preset.ratio,
                        color = if (selected) ArkanColors.Accent else ArkanColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "${preset.width}×${preset.height}",
                        color = ArkanColors.TextMuted,
                        fontSize = 10.sp
                    )
                }
            }
        }
    }
}

@Composable
private fun SrtPanel(
    srtDisplayName: String?,
    cueCount: Int,
    onImportSrt: () -> Unit,
    onClearSrt: () -> Unit,
    onClose: () -> Unit
) {
    Column(
        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        PanelHeader("الترجمة النصية (SRT)", onClose)
        if (!srtDisplayName.isNullOrBlank()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(ArkanColors.Surface)
                    .padding(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = Icons.Rounded.ClosedCaption,
                    contentDescription = null,
                    tint = ArkanColors.Accent,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = srtDisplayName,
                        color = ArkanColors.TextPrimary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = "$cueCount سطر ترجمة جاهز للدمج عند التصدير",
                        color = ArkanColors.Accent,
                        fontSize = 10.sp
                    )
                }
                TextButton(onClick = onClearSrt) {
                    Text("إزالة", color = ArkanColors.Danger, fontSize = 11.sp)
                }
            }
        } else {
            Text(
                text = "استورد ملف ترجمة .srt لمعاينته فوق الفيديو وحرقه تلقائياً في أمر FFmpeg.",
                color = ArkanColors.TextSecondary,
                fontSize = 12.sp
            )
        }
        Button(
            onClick = onImportSrt,
            colors = ButtonDefaults.buttonColors(containerColor = ArkanColors.Accent),
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(
                text = if (srtDisplayName.isNullOrBlank()) "استيراد ملف SRT" else "استبدال ملف SRT",
                color = Color(0xFF041C19),
                fontWeight = FontWeight.Bold
            )
        }
    }
}
