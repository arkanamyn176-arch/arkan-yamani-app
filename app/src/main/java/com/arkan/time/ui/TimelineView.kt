package com.arkan.time.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.VolumeOff
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.Image
import androidx.compose.material.icons.rounded.TextFields
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.arkan.time.model.FilterPresets
import com.arkan.time.model.ProjectState
import com.arkan.time.model.formatTimeMs
import com.arkan.time.ui.theme.ArkanColors
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Multi-track horizontal scrollable timeline with a fixed center white playhead,
 * time ruler, video clip blocks, audio strip, text overlay strip, and add-clip (+) button.
 */
@Composable
fun TimelineView(
    project: ProjectState,
    selectedTextId: String?,
    selectedAudioId: String?,
    isPlaying: Boolean,
    onSeek: (Long) -> Unit,
    onSelectClip: (String) -> Unit,
    onSelectText: (String) -> Unit,
    onSelectAudio: (String) -> Unit,
    onAddClip: () -> Unit,
    onAddAudio: () -> Unit,
    modifier: Modifier = Modifier
) {
    val density = LocalDensity.current
    val scrollState = rememberScrollState()
    val dpPerSecond = 62f
    val pxPerMs = with(density) { (dpPerSecond / 1000f).dp.toPx() }
    val minDurationMs = max(project.totalDurationMs, 6_000L)
    var ignoreScrollEvent by remember { mutableStateOf(false) }

    // Keep scroll synchronized when playback or external seek updates currentTimeMs
    LaunchedEffect(project.currentTimeMs, pxPerMs, isPlaying) {
        val targetPx = (project.currentTimeMs * pxPerMs).roundToInt().coerceIn(0, scrollState.maxValue)
        if (!scrollState.isScrollInProgress && abs(scrollState.value - targetPx) > 3) {
            ignoreScrollEvent = true
            scrollState.scrollTo(targetPx)
            ignoreScrollEvent = false
        }
    }

    // Update currentTimeMs when user drags/scrubs timeline
    LaunchedEffect(scrollState.value, scrollState.isScrollInProgress) {
        if (scrollState.isScrollInProgress && !ignoreScrollEvent && pxPerMs > 0f) {
            val newTime = (scrollState.value / pxPerMs).toLong().coerceIn(0L, project.totalDurationMs)
            onSeek(newTime)
        }
    }

    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        BoxWithConstraints(
            modifier = modifier
                .fillMaxWidth()
                .background(Color(0xFF0E0E14))
        ) {
            val halfViewportDp = maxWidth / 2
            val contentWidthDp = ((minDurationMs / 1000f) * dpPerSecond).dp

            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .horizontalScroll(scrollState)
            ) {
                Spacer(modifier = Modifier.width(halfViewportDp))

                Column(
                    modifier = Modifier
                        .width(contentWidthDp + 84.dp)
                        .fillMaxHeight()
                        .padding(vertical = 6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    // 1) Time Ruler
                    TimeRuler(
                        totalDurationMs = minDurationMs,
                        dpPerSecond = dpPerSecond,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(22.dp)
                    )

                    // 2) Video Clips Track + Add (+) button
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(54.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        if (project.clips.isEmpty()) {
                            Box(
                                modifier = Modifier
                                    .width(180.dp)
                                    .fillMaxHeight()
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(ArkanColors.SurfaceElevated)
                                    .border(
                                        1.dp,
                                        ArkanColors.Accent.copy(alpha = 0.35f),
                                        RoundedCornerShape(10.dp)
                                    )
                                    .clickable(onClick = onAddClip),
                                contentAlignment = Alignment.Center
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Rounded.Add,
                                        contentDescription = null,
                                        tint = ArkanColors.Accent,
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = "إضافة مقطع",
                                        color = ArkanColors.TextSecondary,
                                        fontSize = 11.sp
                                    )
                                }
                            }
                        } else {
                            project.clips.forEach { clip ->
                                val widthDp = max(46f, (clip.effectiveDurationMs / 1000f) * dpPerSecond).dp
                                val isSelected = clip.id == project.selectedClipId
                                Box(
                                    modifier = Modifier
                                        .width(widthDp)
                                        .fillMaxHeight()
                                        .padding(end = 2.dp)
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(
                                            if (clip.isImage) {
                                                Brush.horizontalGradient(
                                                    listOf(Color(0xFF1D4D4F), Color(0xFF183642))
                                                )
                                            } else {
                                                Brush.horizontalGradient(
                                                    listOf(Color(0xFF213548), Color(0xFF1B2738))
                                                )
                                            }
                                        )
                                        .border(
                                            width = if (isSelected) 2.dp else 1.dp,
                                            color = if (isSelected) ArkanColors.Accent else Color(0xFF334155),
                                            shape = RoundedCornerShape(8.dp)
                                        )
                                        .clickable { onSelectClip(clip.id) }
                                ) {
                                    // Subtle filmstrip separator lines
                                    Canvas(modifier = Modifier.fillMaxSize()) {
                                        val step = 28.dp.toPx()
                                        var x = step
                                        while (x < size.width) {
                                            drawLine(
                                                color = Color.White.copy(alpha = 0.08f),
                                                start = Offset(x, 0f),
                                                end = Offset(x, size.height),
                                                strokeWidth = 1f
                                            )
                                            x += step
                                        }
                                    }

                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .padding(horizontal = 6.dp, vertical = 4.dp),
                                        verticalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(3.dp)
                                        ) {
                                            if (clip.isImage) {
                                                Icon(
                                                    imageVector = Icons.Rounded.Image,
                                                    contentDescription = null,
                                                    tint = ArkanColors.Accent,
                                                    modifier = Modifier.size(11.dp)
                                                )
                                            }
                                            Text(
                                                text = clip.name,
                                                color = ArkanColors.TextPrimary,
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Medium,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }

                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                                        ) {
                                            Text(
                                                text = formatTimeMs(clip.effectiveDurationMs),
                                                color = ArkanColors.TextSecondary,
                                                fontSize = 9.sp
                                            )
                                            if (abs(clip.speed - 1.0f) > 0.04f) {
                                                MiniBadge(
                                                    text = "${String.format("%.1f", clip.speed)}x",
                                                    bg = ArkanColors.Accent.copy(alpha = 0.22f),
                                                    fg = ArkanColors.Accent
                                                )
                                            }
                                            if (clip.isMuted) {
                                                Icon(
                                                    imageVector = Icons.AutoMirrored.Rounded.VolumeOff,
                                                    contentDescription = "صامت",
                                                    tint = ArkanColors.Danger,
                                                    modifier = Modifier.size(11.dp)
                                                )
                                            }
                                            if (clip.filterName != FilterPresets.ORIGINAL) {
                                                MiniBadge(
                                                    text = clip.filterName,
                                                    bg = ArkanColors.Gold.copy(alpha = 0.2f),
                                                    fg = ArkanColors.Gold
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        Spacer(modifier = Modifier.width(6.dp))

                        // Add Clip (+) Button
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(ArkanColors.SurfaceElevated)
                                .border(1.dp, ArkanColors.Accent.copy(alpha = 0.6f), RoundedCornerShape(10.dp))
                                .clickable(onClick = onAddClip),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Add,
                                contentDescription = "إضافة فيديو أو صورة",
                                tint = ArkanColors.Accent,
                                modifier = Modifier.size(22.dp)
                            )
                        }
                    }

                    // 3) Audio Track Strip
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(30.dp)
                    ) {
                        if (project.audioTracks.isEmpty()) {
                            Box(
                                modifier = Modifier
                                    .width(136.dp)
                                    .fillMaxHeight()
                                    .clip(RoundedCornerShape(7.dp))
                                    .background(ArkanColors.AudioContainer.copy(alpha = 0.55f))
                                    .border(1.dp, ArkanColors.AudioPurple.copy(alpha = 0.3f), RoundedCornerShape(7.dp))
                                    .clickable(onClick = onAddAudio)
                                    .padding(horizontal = 8.dp),
                                contentAlignment = Alignment.CenterStart
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Rounded.GraphicEq,
                                        contentDescription = null,
                                        tint = ArkanColors.AudioPurple,
                                        modifier = Modifier.size(13.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = "+ إضافة صوت",
                                        color = ArkanColors.TextSecondary,
                                        fontSize = 10.sp
                                    )
                                }
                            }
                        } else {
                            project.audioTracks.forEach { track ->
                                val offsetDp = ((track.startMs / 1000f) * dpPerSecond).dp
                                val widthDp = max(54f, (track.durationMs / 1000f) * dpPerSecond).dp
                                val isSelected = track.id == selectedAudioId
                                Box(
                                    modifier = Modifier
                                        .offset(x = offsetDp)
                                        .width(widthDp)
                                        .fillMaxHeight()
                                        .clip(RoundedCornerShape(7.dp))
                                        .background(ArkanColors.AudioContainer)
                                        .border(
                                            if (isSelected) 1.5.dp else 1.dp,
                                            if (isSelected) Color.White else ArkanColors.AudioPurple,
                                            RoundedCornerShape(7.dp)
                                        )
                                        .clickable { onSelectAudio(track.id) }
                                ) {
                                    // Waveform bars decoration
                                    Canvas(modifier = Modifier.fillMaxSize()) {
                                        val barW = 2.dp.toPx()
                                        val gap = 4.dp.toPx()
                                        var x = gap
                                        var i = 0
                                        while (x < size.width - gap) {
                                            val hRatio = listOf(0.28f, 0.55f, 0.8f, 0.42f, 0.68f, 0.35f)[i % 6]
                                            val barH = size.height * hRatio
                                            drawLine(
                                                color = ArkanColors.AudioPurple.copy(alpha = 0.45f),
                                                start = Offset(x, (size.height - barH) / 2f),
                                                end = Offset(x, (size.height + barH) / 2f),
                                                strokeWidth = barW
                                            )
                                            x += barW + gap
                                            i++
                                        }
                                    }
                                    Row(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .padding(horizontal = 6.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(
                                            imageVector = Icons.Rounded.GraphicEq,
                                            contentDescription = null,
                                            tint = Color.White,
                                            modifier = Modifier.size(12.dp)
                                        )
                                        Spacer(modifier = Modifier.width(4.dp))
                                        Text(
                                            text = track.name,
                                            color = Color.White,
                                            fontSize = 10.sp,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // 4) Text Overlay Strip
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(26.dp)
                    ) {
                        if (project.texts.isEmpty()) {
                            Box(
                                modifier = Modifier
                                    .width(120.dp)
                                    .fillMaxHeight()
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(ArkanColors.GoldContainer.copy(alpha = 0.45f))
                                    .border(1.dp, ArkanColors.Gold.copy(alpha = 0.25f), RoundedCornerShape(6.dp))
                                    .padding(horizontal = 8.dp),
                                contentAlignment = Alignment.CenterStart
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Rounded.TextFields,
                                        contentDescription = null,
                                        tint = ArkanColors.Gold,
                                        modifier = Modifier.size(12.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = "طبقة النصوص",
                                        color = ArkanColors.TextMuted,
                                        fontSize = 9.sp
                                    )
                                }
                            }
                        } else {
                            project.texts.forEach { overlay ->
                                val offsetDp = ((overlay.startMs / 1000f) * dpPerSecond).dp
                                val widthDp = max(48f, ((overlay.endMs - overlay.startMs) / 1000f) * dpPerSecond).dp
                                val isSelected = overlay.id == selectedTextId
                                Box(
                                    modifier = Modifier
                                        .offset(x = offsetDp)
                                        .width(widthDp)
                                        .fillMaxHeight()
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(ArkanColors.GoldContainer)
                                        .border(
                                            if (isSelected) 1.5.dp else 1.dp,
                                            if (isSelected) Color.White else ArkanColors.Gold,
                                            RoundedCornerShape(6.dp)
                                        )
                                        .clickable { onSelectText(overlay.id) }
                                        .padding(horizontal = 6.dp),
                                    contentAlignment = Alignment.CenterStart
                                ) {
                                    Text(
                                        text = overlay.text,
                                        color = ArkanColors.Gold,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Medium,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.width(halfViewportDp))
            }

            // Fixed Center White Playhead
            Box(
                modifier = Modifier
                    .align(Alignment.Center)
                    .fillMaxHeight()
                    .width(12.dp),
                contentAlignment = Alignment.TopCenter
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val centerX = size.width / 2f
                    // Top diamond/cap
                    val cap = Path().apply {
                        moveTo(centerX - 5.dp.toPx(), 0f)
                        lineTo(centerX + 5.dp.toPx(), 0f)
                        lineTo(centerX, 8.dp.toPx())
                        close()
                    }
                    drawPath(cap, color = Color.White)
                    // Vertical white line
                    drawLine(
                        color = Color.White,
                        start = Offset(centerX, 6.dp.toPx()),
                        end = Offset(centerX, size.height),
                        strokeWidth = 2.dp.toPx()
                    )
                }
            }

            // Tiny corner current-time pill
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(end = 10.dp, top = 4.dp)
                    .clip(CircleShape)
                    .background(Color.Black.copy(alpha = 0.65f))
                    .padding(horizontal = 8.dp, vertical = 2.dp)
            ) {
                Text(
                    text = formatTimeMs(project.currentTimeMs),
                    color = ArkanColors.Accent,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}

@Composable
private fun TimeRuler(
    totalDurationMs: Long,
    dpPerSecond: Float,
    modifier: Modifier = Modifier
) {
    val totalSeconds = ((totalDurationMs / 1000L) + 1).toInt()
    Box(modifier = modifier) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val secPx = dpPerSecond.dp.toPx()
            for (half in 0..(totalSeconds * 2)) {
                val x = half * (secPx / 2f)
                val isMajor = half % 2 == 0
                drawLine(
                    color = if (isMajor) ArkanColors.TextSecondary.copy(alpha = 0.6f) else ArkanColors.TextMuted.copy(alpha = 0.3f),
                    start = Offset(x, if (isMajor) size.height * 0.45f else size.height * 0.7f),
                    end = Offset(x, size.height),
                    strokeWidth = if (isMajor) 1.5f else 1f
                )
            }
        }
        for (sec in 0..totalSeconds step 2) {
            val xOffset: Dp = (sec * dpPerSecond).dp
            Text(
                text = formatTimeMs(sec * 1000L),
                color = ArkanColors.TextMuted,
                fontSize = 9.sp,
                modifier = Modifier.offset(x = xOffset + 2.dp, y = (-1).dp)
            )
        }
    }
}

@Composable
private fun MiniBadge(
    text: String,
    bg: Color,
    fg: Color
) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(4.dp))
            .background(bg)
            .padding(horizontal = 4.dp, vertical = 1.dp)
    ) {
        Text(
            text = text,
            color = fg,
            fontSize = 8.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1
        )
    }
}
