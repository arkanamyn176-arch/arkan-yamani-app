package com.arkan.time.ui.screens

import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.arkan.time.model.TimelineClip
import com.arkan.time.model.TrackType
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EditorScreen(
    qualityLabel: String = "1080P",
    playheadMs: Long,
    isPlaying: Boolean,
    canUndo: Boolean,
    canRedo: Boolean,
    clips: List<TimelineClip>,
    onClose: () -> Unit,
    onOpenExport: () -> Unit,
    onTogglePlay: () -> Unit,
    onUndo: () -> Unit,
    onRedo: () -> Unit,
    onToggleMuteClip: (String) -> Unit,
    onToolbarAction: (String) -> Unit
) {
    var overlayX by remember { mutableFloatStateOf(24f) }
    var overlayY by remember { mutableFloatStateOf(24f) }
    var fullscreen by remember { mutableStateOf(false) }

    val toolbar = listOf(
        "تعديل", "الصوت", "النص", "المؤثرات", "التراكب",
        "الشروحات", "الفلاتر", "ضبط", "ملصقات", "نسبة العرض إلى الارتفاع", "الخلفية"
    )

    Scaffold(
        topBar = {
            if (!fullscreen) {
                TopAppBar(
                    navigationIcon = { IconButton(onClick = onClose) { Icon(Icons.Default.Close, null) } },
                    title = { Text(qualityLabel) },
                    actions = { Button(onClick = onOpenExport) { Text("تصدير") } }
                )
            }
        }
    ) { pad ->
        Column(Modifier.fillMaxSize().padding(pad)) {
            Surface(modifier = Modifier.fillMaxWidth().weight(1f)) {
                Box(Modifier.fillMaxSize().padding(12.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = onUndo, enabled = canUndo) { Text("تراجع") }
                        OutlinedButton(onClick = onRedo, enabled = canRedo) { Text("إعادة") }
                        Button(onClick = onTogglePlay) { Text(if (isPlaying) "إيقاف" else "تشغيل") }
                        IconButton(onClick = { fullscreen = !fullscreen }) { Icon(Icons.Default.Fullscreen, null) }
                    }
                    Surface(
                        modifier = Modifier
                            .offset { IntOffset(overlayX.roundToInt(), overlayY.roundToInt()) }
                            .pointerInput(Unit) {
                                detectDragGestures { change, drag ->
                                    change.consume()
                                    overlayX += drag.x
                                    overlayY += drag.y
                                }
                            }
                    ) {
                        Text("نص/تراكب", modifier = Modifier.padding(8.dp))
                    }
                    Text("${playheadMs / 1000}s", modifier = Modifier.align(androidx.compose.ui.Alignment.BottomStart))
                }
            }
            Column(Modifier.fillMaxWidth().padding(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                TrackType.entries.forEach { track ->
                    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(track.name, modifier = Modifier.width(72.dp), style = MaterialTheme.typography.labelSmall)
                        clips.filter { it.trackType == track }.forEach { clip ->
                            Surface(tonalElevation = 2.dp) {
                                Row(Modifier.padding(horizontal = 8.dp, vertical = 4.dp)) {
                                    Text(clip.label, style = MaterialTheme.typography.bodySmall)
                                    IconButton(onClick = { onToggleMuteClip(clip.id) }, modifier = Modifier.size(20.dp)) {
                                        Icon(if (clip.muted) Icons.Default.VolumeOff else Icons.Default.VolumeUp, null)
                                    }
                                }
                            }
                        }
                    }
                }
            }
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                toolbar.forEach { label -> AssistChip(onClick = { onToolbarAction(label) }, label = { Text(label) }) }
            }
        }
    }
}
