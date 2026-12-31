package com.arkan.time.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AspectRatio
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.FolderOpen
import androidx.compose.material.icons.rounded.MovieCreation
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.VideoLibrary
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.arkan.time.engine.FfmpegExporter
import com.arkan.time.model.AspectRatioPresets
import com.arkan.time.model.ProjectState
import com.arkan.time.model.formatTimeMs
import com.arkan.time.ui.theme.ArkanColors
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun HomeScreen(
    projects: List<ProjectState>,
    defaultAspectRatio: String,
    storageBytes: Long,
    onCreateNewProject: (aspectRatio: String, launchPicker: Boolean) -> Unit,
    onOpenProject: (String) -> Unit,
    onDeleteProject: (String) -> Unit,
    onRenameProject: (String, String) -> Unit,
    onChangeDefaultAspectRatio: (String) -> Unit
) {
    var showSettings by remember { mutableStateOf(false) }
    var projectToDelete by remember { mutableStateOf<ProjectState?>(null) }
    var projectToRename by remember { mutableStateOf<ProjectState?>(null) }
    var renameText by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ArkanColors.Background)
            .statusBarsPadding()
    ) {
        // Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(
                        Brush.linearGradient(
                            listOf(ArkanColors.Accent, Color(0xFF00A3FF))
                        )
                    ),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.MovieCreation,
                    contentDescription = null,
                    tint = Color(0xFF041C19),
                    modifier = Modifier.size(24.dp)
                )
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "أركان تايم",
                    color = ArkanColors.TextPrimary,
                    fontSize = 21.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "استوديو مونتاج الفيديو الاحترافي",
                    color = ArkanColors.TextSecondary,
                    fontSize = 12.sp
                )
            }
            IconButton(
                onClick = { showSettings = true },
                modifier = Modifier
                    .size(42.dp)
                    .clip(CircleShape)
                    .background(ArkanColors.SurfaceElevated)
            ) {
                Icon(
                    imageVector = Icons.Rounded.Settings,
                    contentDescription = "الإعدادات",
                    tint = ArkanColors.TextPrimary
                )
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 18.dp, vertical = 6.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // New Project Hero Card
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(126.dp)
                        .clip(RoundedCornerShape(22.dp))
                        .background(
                            Brush.linearGradient(
                                listOf(Color(0xFF00E5CC), Color(0xFF0099B8), Color(0xFF0D4E63))
                            )
                        )
                        .clickable { onCreateNewProject(defaultAspectRatio, true) }
                        .padding(20.dp)
                ) {
                    Column(
                        modifier = Modifier.align(Alignment.CenterStart),
                        verticalArrangement = Arrangement.Center
                    ) {
                        Box(
                            modifier = Modifier
                                .size(44.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(Color.Black.copy(alpha = 0.22f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Add,
                                contentDescription = "مشروع جديد",
                                tint = Color.White,
                                modifier = Modifier.size(28.dp)
                            )
                        }
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = "مشروع جديد",
                            color = Color.White,
                            fontSize = 22.sp,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = "اختر فيديو أو صورة وابدأ المونتاج فوراً ($defaultAspectRatio)",
                            color = Color.White.copy(alpha = 0.88f),
                            fontSize = 12.sp
                        )
                    }
                    Icon(
                        imageVector = Icons.Rounded.AutoAwesome,
                        contentDescription = null,
                        tint = Color.White.copy(alpha = 0.35f),
                        modifier = Modifier
                            .size(56.dp)
                            .align(Alignment.TopEnd)
                    )
                }
            }

            // Quick Actions Row
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    QuickActionTile(
                        title = "استيراد وسائط",
                        subtitle = "فيديو أو صورة",
                        icon = Icons.Rounded.VideoLibrary,
                        accent = ArkanColors.Accent,
                        modifier = Modifier.weight(1f),
                        onClick = { onCreateNewProject(defaultAspectRatio, true) }
                    )
                    QuickActionTile(
                        title = "مشروع فارغ",
                        subtitle = "لوحة $defaultAspectRatio جاهزة",
                        icon = Icons.Rounded.AspectRatio,
                        accent = ArkanColors.Gold,
                        modifier = Modifier.weight(1f),
                        onClick = { onCreateNewProject(defaultAspectRatio, false) }
                    )
                }
            }

            // Drafts Section Header
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp, bottom = 2.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "المسودات المحفوظة",
                        color = ArkanColors.TextPrimary,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.weight(1f)
                    )
                    Surface(
                        color = ArkanColors.SurfaceElevated,
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text(
                            text = "${projects.size}",
                            color = ArkanColors.Accent,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp)
                        )
                    }
                }
            }

            if (projects.isEmpty()) {
                item {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(18.dp))
                            .background(ArkanColors.Surface)
                            .border(1.dp, ArkanColors.Border, RoundedCornerShape(18.dp))
                            .padding(vertical = 36.dp, horizontal = 20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.FolderOpen,
                            contentDescription = null,
                            tint = ArkanColors.TextMuted,
                            modifier = Modifier.size(44.dp)
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = "لا توجد مسودات بعد",
                            color = ArkanColors.TextPrimary,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "اضغط على «مشروع جديد» لإنشاء أول فيديو لك في أركان تايم.",
                            color = ArkanColors.TextSecondary,
                            fontSize = 12.sp
                        )
                    }
                }
            } else {
                items(projects, key = { it.id }) { project ->
                    DraftCard(
                        project = project,
                        onOpen = { onOpenProject(project.id) },
                        onRename = {
                            renameText = project.name
                            projectToRename = project
                        },
                        onDelete = { projectToDelete = project }
                    )
                }
            }

            item { Spacer(modifier = Modifier.height(24.dp)) }
        }
    }

    if (showSettings) {
        SettingsDialog(
            defaultAspectRatio = defaultAspectRatio,
            storageBytes = storageBytes,
            onChangeDefaultAspectRatio = onChangeDefaultAspectRatio,
            onDismiss = { showSettings = false }
        )
    }

    projectToDelete?.let { target ->
        AlertDialog(
            onDismissRequest = { projectToDelete = null },
            containerColor = ArkanColors.SurfaceElevated,
            titleContentColor = ArkanColors.TextPrimary,
            textContentColor = ArkanColors.TextSecondary,
            title = { Text("حذف المسودة") },
            text = { Text("هل تريد حذف «${target.name}» نهائياً من المسودات؟") },
            confirmButton = {
                Button(
                    onClick = {
                        onDeleteProject(target.id)
                        projectToDelete = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = ArkanColors.Danger)
                ) {
                    Text("حذف", color = Color.White)
                }
            },
            dismissButton = {
                TextButton(onClick = { projectToDelete = null }) {
                    Text("إلغاء", color = ArkanColors.TextSecondary)
                }
            }
        )
    }

    projectToRename?.let { target ->
        AlertDialog(
            onDismissRequest = { projectToRename = null },
            containerColor = ArkanColors.SurfaceElevated,
            titleContentColor = ArkanColors.TextPrimary,
            title = { Text("إعادة تسمية المشروع") },
            text = {
                OutlinedTextField(
                    value = renameText,
                    onValueChange = { renameText = it },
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
                        val cleaned = renameText.trim()
                        if (cleaned.isNotEmpty()) {
                            onRenameProject(target.id, cleaned)
                        }
                        projectToRename = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = ArkanColors.Accent)
                ) {
                    Text("حفظ", color = Color(0xFF041C19), fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { projectToRename = null }) {
                    Text("إلغاء", color = ArkanColors.TextSecondary)
                }
            }
        )
    }
}

@Composable
private fun QuickActionTile(
    title: String,
    subtitle: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    accent: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(ArkanColors.SurfaceCard)
            .border(1.dp, ArkanColors.Border, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .size(38.dp)
                .clip(RoundedCornerShape(11.dp))
                .background(accent.copy(alpha = 0.14f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = accent,
                modifier = Modifier.size(20.dp)
            )
        }
        Spacer(modifier = Modifier.width(10.dp))
        Column {
            Text(
                text = title,
                color = ArkanColors.TextPrimary,
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = subtitle,
                color = ArkanColors.TextSecondary,
                fontSize = 11.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun DraftCard(
    project: ProjectState,
    onOpen: () -> Unit,
    onRename: () -> Unit,
    onDelete: () -> Unit
) {
    val dateLabel = remember(project.updatedAt) {
        SimpleDateFormat("yyyy/MM/dd • HH:mm", Locale.US).format(Date(project.updatedAt))
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(ArkanColors.SurfaceCard)
            .border(1.dp, ArkanColors.Border, RoundedCornerShape(16.dp))
            .clickable(onClick = onOpen)
            .padding(12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        // Aspect Ratio Mini Thumbnail
        Box(
            modifier = Modifier
                .size(width = 58.dp, height = 66.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(
                    Brush.verticalGradient(
                        listOf(Color(0xFF1F2B38), Color(0xFF12151E))
                    )
                )
                .border(1.dp, ArkanColors.Accent.copy(alpha = 0.35f), RoundedCornerShape(12.dp)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = Icons.Rounded.PlayArrow,
                contentDescription = null,
                tint = ArkanColors.Accent,
                modifier = Modifier.size(22.dp)
            )
            Text(
                text = project.aspectRatio,
                color = ArkanColors.TextPrimary,
                fontSize = 9.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 4.dp)
            )
        }

        Spacer(modifier = Modifier.width(12.dp))

        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = project.name,
                color = ArkanColors.TextPrimary,
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "${project.clips.size} مقطع  •  ${formatTimeMs(project.totalDurationMs)}  •  ${project.texts.size} نص",
                color = ArkanColors.Accent,
                fontSize = 11.sp,
                fontWeight = FontWeight.Medium
            )
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = dateLabel,
                color = ArkanColors.TextMuted,
                fontSize = 11.sp
            )
        }

        IconButton(onClick = onRename, modifier = Modifier.size(34.dp)) {
            Icon(
                imageVector = Icons.Rounded.Edit,
                contentDescription = "إعادة تسمية",
                tint = ArkanColors.TextSecondary,
                modifier = Modifier.size(18.dp)
            )
        }
        IconButton(onClick = onDelete, modifier = Modifier.size(34.dp)) {
            Icon(
                imageVector = Icons.Rounded.DeleteOutline,
                contentDescription = "حذف",
                tint = ArkanColors.Danger.copy(alpha = 0.85f),
                modifier = Modifier.size(18.dp)
            )
        }
    }
}

@Composable
private fun SettingsDialog(
    defaultAspectRatio: String,
    storageBytes: Long,
    onChangeDefaultAspectRatio: (String) -> Unit,
    onDismiss: () -> Unit
) {
    val storageKb = (storageBytes / 1024.0)
    val storageLabel = if (storageKb >= 1024) {
        String.format(Locale.US, "%.2f MB", storageKb / 1024.0)
    } else {
        String.format(Locale.US, "%.1f KB", storageKb)
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = ArkanColors.SurfaceElevated,
        titleContentColor = ArkanColors.TextPrimary,
        textContentColor = ArkanColors.TextSecondary,
        title = { Text("إعدادات أركان تايم", fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(
                    text = "نسبة الأبعاد الافتراضية للمشاريع الجديدة",
                    color = ArkanColors.TextPrimary,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    AspectRatioPresets.all.forEach { preset ->
                        val selected = preset.ratio == defaultAspectRatio
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (selected) ArkanColors.AccentContainer else ArkanColors.Surface)
                                .border(
                                    1.dp,
                                    if (selected) ArkanColors.Accent else ArkanColors.Border,
                                    RoundedCornerShape(10.dp)
                                )
                                .clickable { onChangeDefaultAspectRatio(preset.ratio) }
                                .padding(vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = preset.ratio,
                                color = if (selected) ArkanColors.Accent else ArkanColors.TextSecondary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }

                Surface(
                    color = ArkanColors.Surface,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(
                            text = "مسار التصدير الافتراضي",
                            color = ArkanColors.TextSecondary,
                            fontSize = 11.sp
                        )
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = "${FfmpegExporter.DEFAULT_OUTPUT_DIR}/",
                            color = ArkanColors.Accent,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text("حجم المسودات المحلية", fontSize = 12.sp)
                    Text(storageLabel, color = ArkanColors.TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text("الإصدار", fontSize = 12.sp)
                    Text("1.0.0 (com.arkan.time)", color = ArkanColors.TextPrimary, fontSize = 12.sp)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = onDismiss,
                colors = ButtonDefaults.buttonColors(containerColor = ArkanColors.Accent)
            ) {
                Text("تم", color = Color(0xFF041C19), fontWeight = FontWeight.Bold)
            }
        }
    )
}
