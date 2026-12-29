package com.arkan.time

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.arkan.time.engine.ProjectStorage
import com.arkan.time.model.AudioTrack
import com.arkan.time.model.ProjectState
import com.arkan.time.model.VideoClip
import com.arkan.time.ui.EditorScreen
import com.arkan.time.ui.HomeScreen
import com.arkan.time.ui.theme.ArkanColors
import com.arkan.time.ui.theme.ArkanTimeTheme
import java.util.UUID

class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            ArkanTimeTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = ArkanColors.Background
                ) {
                    ArkanTimeApp()
                }
            }
        }
    }
}

private object Routes {
    const val HOME = "home"
    const val EDITOR = "editor/{projectId}"
    fun editorRoute(projectId: String) = "editor/$projectId"
}

@Composable
private fun ArkanTimeApp() {
    val context = LocalContext.current
    val navController = rememberNavController()
    val storage = remember { ProjectStorage(context) }

    var projects by remember { mutableStateOf(storage.listProjects()) }
    var storageBytes by remember { mutableLongStateOf(storage.totalStorageBytes()) }
    var defaultAspectRatio by remember { mutableStateOf("9:16") }
    var currentProject by remember { mutableStateOf<ProjectState?>(null) }
    var openPickerAfterNavProjectId by remember { mutableStateOf<String?>(null) }

    fun refreshProjects() {
        projects = storage.listProjects()
        storageBytes = storage.totalStorageBytes()
    }

    fun saveAndUpdateCurrent(updated: ProjectState) {
        currentProject = updated
        storage.saveProject(updated)
        refreshProjects()
    }

    // Request runtime media permissions politely once on launch
    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { }

    LaunchedEffect(Unit) {
        val needed = buildList {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                add(Manifest.permission.READ_MEDIA_VIDEO)
                add(Manifest.permission.READ_MEDIA_IMAGES)
                add(Manifest.permission.READ_MEDIA_AUDIO)
            } else {
                add(Manifest.permission.READ_EXTERNAL_STORAGE)
                if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.Q) {
                    add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
                }
            }
        }.filter {
            ContextCompat.checkSelfPermission(context, it) != PackageManager.PERMISSION_GRANTED
        }
        if (needed.isNotEmpty()) {
            permissionLauncher.launch(needed.toTypedArray())
        }
    }

    fun persistUriPermission(uri: Uri) {
        try {
            context.contentResolver.takePersistableUriPermission(
                uri,
                Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        } catch (_: Exception) {
            // Some document providers don't support persistable grants
        }
    }

    // Video / Image picker using OpenMultipleDocuments so we get persistable read grants
    val mediaPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenMultipleDocuments()
    ) { uris ->
        val project = currentProject ?: return@rememberLauncherForActivityResult
        if (uris.isEmpty()) return@rememberLauncherForActivityResult

        val newClips = uris.mapIndexed { idx, uri ->
            persistUriPermission(uri)
            val isImg = storage.isImageUri(uri)
            val displayName = storage.queryDisplayName(uri) ?: if (isImg) "صورة ${idx + 1}" else "فيديو ${idx + 1}"
            val durationMs = if (isImg) 5_000L else storage.queryMediaDurationMs(uri, 5_000L)
            VideoClip(
                id = UUID.randomUUID().toString(),
                uri = uri.toString(),
                name = displayName,
                startMs = 0L,
                endMs = durationMs,
                durationMs = durationMs
            )
        }

        val updated = project.copy(
            clips = project.clips + newClips,
            selectedClipId = newClips.lastOrNull()?.id ?: project.selectedClipId
        ).withRecalculatedDuration()
        saveAndUpdateCurrent(updated)
    }

    // Audio picker
    val audioPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        val project = currentProject ?: return@rememberLauncherForActivityResult
        if (uri == null) return@rememberLauncherForActivityResult
        persistUriPermission(uri)

        val displayName = storage.queryDisplayName(uri) ?: "مسار صوتي"
        val durationMs = storage.queryMediaDurationMs(uri, 10_000L)
        val startAt = project.currentTimeMs.coerceAtLeast(0L)
        val track = AudioTrack(
            id = UUID.randomUUID().toString(),
            uri = uri.toString(),
            name = displayName,
            startMs = startAt,
            endMs = startAt + durationMs,
            volume = 1.0f
        )
        val updated = project.copy(audioTracks = project.audioTracks + track).withRecalculatedDuration()
        saveAndUpdateCurrent(updated)
    }

    // SRT subtitle picker
    val srtPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        val project = currentProject ?: return@rememberLauncherForActivityResult
        if (uri == null) return@rememberLauncherForActivityResult
        val imported = storage.importSrtFile(uri, project.id) ?: return@rememberLauncherForActivityResult
        val updated = project.copy(
            srtFilePath = imported.first,
            srtDisplayName = imported.second
        ).withRecalculatedDuration()
        saveAndUpdateCurrent(updated)
    }

    NavHost(
        navController = navController,
        startDestination = Routes.HOME
    ) {
        composable(Routes.HOME) {
            HomeScreen(
                projects = projects,
                defaultAspectRatio = defaultAspectRatio,
                storageBytes = storageBytes,
                onCreateNewProject = { aspectRatio, launchPicker ->
                    val nextNum = projects.size + 1
                    val fresh = ProjectState(
                        id = UUID.randomUUID().toString(),
                        name = "مشروع $nextNum",
                        aspectRatio = aspectRatio
                    )
                    storage.saveProject(fresh)
                    currentProject = fresh
                    refreshProjects()
                    if (launchPicker) {
                        openPickerAfterNavProjectId = fresh.id
                    }
                    navController.navigate(Routes.editorRoute(fresh.id))
                },
                onOpenProject = { projectId ->
                    val loaded = storage.loadProject(projectId)
                    if (loaded != null) {
                        currentProject = loaded
                        navController.navigate(Routes.editorRoute(loaded.id))
                    }
                },
                onDeleteProject = { projectId ->
                    storage.deleteProject(projectId)
                    if (currentProject?.id == projectId) currentProject = null
                    refreshProjects()
                },
                onRenameProject = { projectId, newName ->
                    val loaded = storage.loadProject(projectId) ?: return@HomeScreen
                    storage.saveProject(loaded.copy(name = newName))
                    if (currentProject?.id == projectId) {
                        currentProject = currentProject?.copy(name = newName)
                    }
                    refreshProjects()
                },
                onChangeDefaultAspectRatio = { defaultAspectRatio = it }
            )
        }

        composable(
            route = Routes.EDITOR,
            arguments = listOf(navArgument("projectId") { type = NavType.StringType })
        ) { backStackEntry ->
            val projectId = backStackEntry.arguments?.getString("projectId") ?: return@composable
            val activeProject = currentProject?.takeIf { it.id == projectId }
                ?: storage.loadProject(projectId)?.also { currentProject = it }
                ?: ProjectState(id = projectId, aspectRatio = defaultAspectRatio).also {
                    currentProject = it
                    storage.saveProject(it)
                }

            LaunchedEffect(projectId, openPickerAfterNavProjectId) {
                if (openPickerAfterNavProjectId == projectId) {
                    openPickerAfterNavProjectId = null
                    mediaPickerLauncher.launch(arrayOf("video/*", "image/*"))
                }
            }

            EditorScreen(
                project = activeProject,
                storage = storage,
                onProjectChange = { updated ->
                    currentProject = updated
                    storage.saveProject(updated)
                },
                onBack = {
                    currentProject?.let { storage.saveProject(it) }
                    refreshProjects()
                    navController.popBackStack()
                },
                onPickMedia = {
                    mediaPickerLauncher.launch(arrayOf("video/*", "image/*"))
                },
                onPickAudio = {
                    audioPickerLauncher.launch(arrayOf("audio/*"))
                },
                onPickSrt = {
                    srtPickerLauncher.launch(arrayOf("application/x-subrip", "text/plain", "*/*"))
                }
            )
        }
    }
}
