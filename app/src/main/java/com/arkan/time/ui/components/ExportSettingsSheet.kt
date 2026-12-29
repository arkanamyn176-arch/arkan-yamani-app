package com.arkan.time.ui.components

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.arkan.time.model.ExportConfig
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ExportSettingsSheet(
    durationSec: Float,
    isExporting: Boolean,
    progress: Float,
    onDismiss: () -> Unit,
    onStartExport: (ExportConfig) -> Unit
) {
    val resolutions = listOf("480p", "720p", "1080p", "4K")
    val fpsList = listOf(24, 25, 30, 50, 60)
    var resIdx by remember { mutableIntStateOf(2) }
    var fpsIdx by remember { mutableIntStateOf(2) }
    var bitrate by remember { mutableFloatStateOf(18f) }

    val estMb = ((bitrate * 1000f / 8f) * durationSec / 1024f).coerceAtLeast(1f)

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("تصدير - 1080P / محلي", style = MaterialTheme.typography.titleMedium)
            Text("الدقة: ${resolutions[resIdx]}")
            Slider(resIdx.toFloat(), { resIdx = it.roundToInt().coerceIn(0, resolutions.lastIndex) }, valueRange = 0f..3f, steps = 2)
            Text("FPS: ${fpsList[fpsIdx]}")
            Slider(fpsIdx.toFloat(), { fpsIdx = it.roundToInt().coerceIn(0, fpsList.lastIndex) }, valueRange = 0f..4f, steps = 3)
            Text("البت ريت: ${bitrate.roundToInt()} Mbps")
            Slider(bitrate, { bitrate = it }, valueRange = 5f..100f)
            Text("الحجم التقديري: ~${"%.1f".format(estMb)} MB • Movies/ArkanTime و /sdcard/DesignProjects/ArkanTime/")
            if (isExporting) {
                LinearProgressIndicator(progress = { progress.coerceIn(0f, 1f) }, modifier = Modifier.fillMaxWidth())
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(onClick = onDismiss, enabled = !isExporting, modifier = Modifier.weight(1f)) { Text("إلغاء") }
                Button(
                    onClick = { onStartExport(ExportConfig(resolutions[resIdx], fpsList[fpsIdx], bitrate.roundToInt())) },
                    enabled = !isExporting,
                    modifier = Modifier.weight(1f)
                ) { Text("تصدير") }
            }
        }
    }
}
