package com.arkan.time.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.arkan.time.model.TimelineClip
import com.arkan.time.model.TrackType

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
    val tools = listOf(
        "تعديل", "الصوت", "النص", "المؤثرات", "التراكب",
        "الشروحات", "الفلاتر", "ضبط", "ملصقات", "نسبة العرض إلى الارتفاع", "الخلفية"
    )

    Scaffold(
        topBar = {
            TopAppBar(
                navigationIcon = { IconButton(onClick = onClose) { Icon(Icons.Default.Close, "إغلاق") } },
                title = { Text(qualityLabel) },
                actions = { Button(onClick = onOpenExport) { Text("تصدير") } }
            )
        }
    ) { pad ->
        Column(Modifier.fillMaxSize().padding(pad)) {
            Surface(modifier = Modifier.fillMaxWidth().weight(1f)) {
                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.SpaceBetween) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = onUndo, enabled = canUndo) { Text("تراجع") }
                        OutlinedButton(onClick = onRedo, enabled = canRedo) { Text("إعادة") }
                        Button(onClick = onTogglePlay) { Text(if (isPlaying) "إيقاف" else "تشغيل") }
                    }
                    Text("المؤشر الزمني: ${playheadMs / 1000}s / ${playheadMs % 1000}ms")
                }
            }

            Column(Modifier.fillMaxWidth().padding(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                TrackType.entries.forEach { track ->
                    val trackClips = clips.filter { it.trackType == track }
                    Row(
                        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(track.name, modifier = Modifier.width(72.dp), style = MaterialTheme.typography.labelSmall)
                        trackClips.forEach { clip ->
                            Surface(tonalElevation = 2.dp) {
                                Row(Modifier.padding(horizontal = 8.dp, vertical = 4.dp)) {
                                    Text(clip.label, style = MaterialTheme.typography.bodySmall)
                                    IconButton(onClick = { onToggleMuteClip(clip.id) }, modifier = Modifier.size(20.dp)) {
                                        Icon(
                                            if (clip.muted) Icons.Default.VolumeOff else Icons.Default.VolumeUp,
                                            contentDescription = "كتم"
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                tools.forEach { label ->
                    AssistChip(onClick = { onToolbarAction(label) }, label = { Text(label) })
                }
            }
        }
    }
}
