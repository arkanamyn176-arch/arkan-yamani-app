package com.arkan.time.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun AllToolsScreen(
    onSelectTool: (String) -> Unit,
    onNewProject: () -> Unit
) {
    val sections = listOf(
        "الإجراءات السريعة" to listOf("Camera", "Teleprompter", "Captions", "Retouch", "Record", "Collage", "Frame Capture", "Desktop Edit"),
        "الأدوات المدعومة بالذكاء الاصطناعي" to listOf("إزالة الخلفية (محلي/تجريبي)", "AutoCut (محلي/تجريبي)"),
        "تعديل الصور" to listOf("قص الصور", "فلاتر الصور"),
        "الأدوات التسويقية" to listOf("أغلفة", "قوالب")
    )
    Scaffold(
        bottomBar = {
            Button(onClick = onNewProject, modifier = Modifier.fillMaxWidth().padding(16.dp)) {
                Text("+ مشروع جديد")
            }
        }
    ) { pad ->
        LazyColumn(Modifier.fillMaxSize().padding(pad).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            sections.forEach { (title, list) ->
                item {
                    Text(title, style = MaterialTheme.typography.titleMedium)
                    list.chunked(2).forEach { pair ->
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth().padding(top = 6.dp)) {
                            pair.forEach { item ->
                                OutlinedCard(onClick = { onSelectTool(item) }, modifier = Modifier.weight(1f)) {
                                    Text(item, modifier = Modifier.padding(12.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
