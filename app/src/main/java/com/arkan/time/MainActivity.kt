package com.arkan.time

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.*
import com.arkan.time.model.ProjectItem
import com.arkan.time.model.TimelineClip
import com.arkan.time.model.TrackType
import com.arkan.time.ui.components.ExportSettingsSheet
import com.arkan.time.ui.screens.*
import com.arkan.time.ui.theme.ArkanTimeTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            ArkanTimeTheme {
                var screen by remember { mutableStateOf("home") }
                var showExport by remember { mutableStateOf(false) }
                var lang by remember { mutableStateOf("ar") }
                var defaultEnding by remember { mutableStateOf(false) }
                var playheadMs by remember { mutableLongStateOf(0L) }
                var isPlaying by remember { mutableStateOf(false) }

                var projects by remember {
                    mutableStateOf(
                        listOf(
                            ProjectItem("1", "1229-01", "مشروع 1", "2026/12/29", "00:32", "45 MB", clipCount = 1),
                            ProjectItem("2", "1229-02", "مشروع 2", "2026/12/29", "00:00", "0 MB", clipCount = 0)
                        )
                    )
                }

                var clips by remember {
                    mutableStateOf(
                        listOf(
                            TimelineClip("c1", "مقطع 1", TrackType.VIDEO, 0L, 15000L),
                            TimelineClip("c2", "صوت 1", TrackType.AUDIO, 0L, 15000L),
                            TimelineClip("c3", "نص 1", TrackType.TEXT, 1000L, 4000L),
                            TimelineClip("c4", "تراكب 1", TrackType.OVERLAY, 2000L, 5000L)
                        )
                    )
                }

                when (screen) {
                    "home" -> HomeScreen(
                        projects = projects,
                        onOpenSettings = { screen = "settings" },
                        onOpenInfo = { screen = "tools" },
                        onOpenAbout = { screen = "settings" },
                        onNewVideo = { screen = "editor" },
                        onPhotoEdit = { screen = "tools" },
                        onQuickTool = { screen = "editor" },
                        onOpenAllTools = { screen = "tools" },
                        onOpenProject = { screen = "editor" },
                        onRenameProject = { p, title ->
                            projects = projects.map { if (it.id == p.id) it.copy(title = title) else it }
                        },
                        onDuplicateProject = { p ->
                            projects = listOf(p.copy(id = "${p.id}_copy", title = "${p.title} نسخة")) + projects
                        },
                        onDeleteProject = { p ->
                            projects = projects.filterNot { it.id == p.id }
                        }
                    )
                    "tools" -> AllToolsScreen(
                        onSelectTool = { screen = "editor" },
                        onNewProject = { screen = "editor" }
                    )
                    "settings" -> SettingsScreen(
                        languageCode = lang,
                        defaultEndingEnabled = defaultEnding,
                        cacheSizeLabel = "12 MB",
                        versionName = "2.0.0",
                        onToggleLanguage = { lang = it },
                        onToggleDefaultEnding = { defaultEnding = it },
                        onClearCache = {},
                        onOpenNotices = {}
                    )
                    else -> EditorScreen(
                        playheadMs = playheadMs,
                        isPlaying = isPlaying,
                        canUndo = false,
                        canRedo = false,
                        clips = clips,
                        onClose = { screen = "home" },
                        onOpenExport = { showExport = true },
                        onTogglePlay = {
                            isPlaying = !isPlaying
                            if (isPlaying) playheadMs += 1000L
                        },
                        onUndo = {},
                        onRedo = {},
                        onToggleMuteClip = { id ->
                            clips = clips.map { if (it.id == id) it.copy(muted = !it.muted) else it }
                        },
                        onToolbarAction = {}
                    )
                }

                if (showExport) {
                    ExportSettingsSheet(
                        durationSec = 15f,
                        isExporting = false,
                        progress = 0f,
                        onDismiss = { showExport = false },
                        onStartExport = { showExport = false }
                    )
                }
            }
        }
    }
}
