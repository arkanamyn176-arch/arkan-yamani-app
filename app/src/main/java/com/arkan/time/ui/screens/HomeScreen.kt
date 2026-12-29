package com.arkan.time.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.arkan.time.model.ProjectItem

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    projects: List<ProjectItem>,
    onOpenSettings: () -> Unit,
    onOpenInfo: () -> Unit,
    onOpenAbout: () -> Unit,
    onNewVideo: () -> Unit,
    onPhotoEdit: () -> Unit,
    onQuickTool: (String) -> Unit,
    onOpenAllTools: () -> Unit,
    onOpenProject: (ProjectItem) -> Unit,
    onRenameProject: (ProjectItem, String) -> Unit,
    onDuplicateProject: (ProjectItem) -> Unit,
    onDeleteProject: (ProjectItem) -> Unit
) {
    val quickTools = listOf(
        "AutoCut" to "AutoCut",
        "Beauty" to "التنميق",
        "Captions" to "الشرح التلقائي",
        "PhotoEditor" to "محرر الصور",
        "Covers" to "أداة إنشاء الأغلفة",
        "Desktop" to "أداة تعديل لسطح المكتب",
        "RemoveBg" to "إزالة الخلفية",
        "AllTools" to "كل الأدوات"
    )

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("أركان تايم") },
                actions = {
                    IconButton(onClick = onOpenSettings) { Icon(Icons.Default.Settings, null) }
                    IconButton(onClick = onOpenInfo) { Icon(Icons.Default.Notifications, null) }
                    IconButton(onClick = onOpenAbout) { Icon(Icons.Default.AccountCircle, null) }
                }
            )
        }
    ) { pad ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(pad).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                    Card(onClick = onNewVideo, modifier = Modifier.weight(1f)) {
                        Column(Modifier.padding(16.dp)) {
                            Text("فيديو جديد", style = MaterialTheme.typography.titleMedium)
                        }
                    }
                    Card(onClick = onPhotoEdit, modifier = Modifier.weight(1f)) {
                        Column(Modifier.padding(16.dp)) {
                            Text("تعديل الصورة", style = MaterialTheme.typography.titleMedium)
                            Text("قوالب مجانية", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    quickTools.chunked(4).forEach { row ->
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            row.forEach { (key, label) ->
                                OutlinedCard(
                                    onClick = { if (key == "AllTools") onOpenAllTools() else onQuickTool(key) },
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text(label, modifier = Modifier.padding(8.dp), style = MaterialTheme.typography.labelSmall)
                                }
                            }
                        }
                    }
                }
            }
            items(projects, key = { it.id }) { proj ->
                var menuOpen by remember { mutableStateOf(false) }
                Card(onClick = { onOpenProject(proj) }, modifier = Modifier.fillMaxWidth()) {
                    Row(Modifier.fillMaxWidth().padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                        Column(Modifier.weight(1f)) {
                            Text("${proj.code} • ${proj.title}", style = MaterialTheme.typography.titleSmall)
                            Text("${proj.dateLabel} • ${proj.durationLabel} • ${proj.sizeLabel}", style = MaterialTheme.typography.bodySmall)
                        }
                        Box {
                            IconButton(onClick = { menuOpen = true }) { Icon(Icons.Default.MoreVert, null) }
                            DropdownMenu(expanded = menuOpen, onDismissRequest = { menuOpen = false }) {
                                DropdownMenuItem(text = { Text("إعادة تسمية") }, onClick = {
                                    menuOpen = false
                                    onRenameProject(proj, "${proj.title} (معدل)")
                                })
                                DropdownMenuItem(text = { Text("نسخ") }, onClick = {
                                    menuOpen = false
                                    onDuplicateProject(proj)
                                })
                                DropdownMenuItem(text = { Text("حذف") }, onClick = {
                                    menuOpen = false
                                    onDeleteProject(proj)
                                })
                            }
                        }
                    }
                }
            }
        }
    }
}
