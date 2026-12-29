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
        "الإجراءات السريعة" to listOf("الكاميرا", "الملقن", "الشروحات", "التنميق", "التسجيل", "المجمعة", "التقاط إطار", "تعديل سطح المكتب"),
        "الأدوات المدعومة بالذكاء الاصطناعي (محلي/تجريبي)" to listOf("إزالة الخلفية", "AutoCut", "تحسين الصوت"),
        "تعديل الصور" to listOf("قص الصور", "فلاتر الصور", "إطارات"),
        "الأدوات التسويقية" to listOf("أغلفة", "قوالب نصية")
    )

    Scaffold(
        bottomBar = {
            Button(
                onClick = onNewProject,
                modifier = Modifier.fillMaxWidth().padding(16.dp)
            ) { Text("+ مشروع جديد") }
        }
    ) { pad ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(pad).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            sections.forEach { (title, items) ->
                item {
                    Text(title, style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(6.dp))
                    items.chunked(2).forEach { pair ->
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            pair.forEach { tool ->
                                OutlinedCard(onClick = { onSelectTool(tool) }, modifier = Modifier.weight(1f)) {
                                    Text(tool, modifier = Modifier.padding(12.dp))
                                }
                            }
                        }
                        Spacer(Modifier.height(6.dp))
                    }
                }
            }
        }
    }
}
