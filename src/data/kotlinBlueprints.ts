export interface KotlinArtifact {
  id: string;
  path: string;
  title: string;
  layer: 'core' | 'adapters' | 'modules' | 'data' | 'ui' | 'tests' | 'config';
  descriptionAr: string;
  descriptionEn: string;
  code: string;
}

export const KOTLIN_BLUEPRINTS: KotlinArtifact[] = [
  {
    id: 'root_adapter',
    path: 'core/root/src/main/kotlin/com/arkan/root/core/RootAdapter.kt',
    title: 'RootAdapter.kt',
    layer: 'core',
    descriptionAr: 'العقد المعماري الموحد الذي يفصل محرك الروت عن أنظمة Magisk و KernelSU و KernelSU Next.',
    descriptionEn: 'Unified adapter interface decoupling RootEngine from backend-specific implementations.',
    code: `package com.arkan.root.core

import kotlinx.coroutines.flow.Flow

enum class RootBackendType { MAGISK, KERNELSU, KERNELSU_NEXT, NONE }

data class RootCapabilities(
    val superuserGrant: Boolean,
    val systemlessModules: Boolean,
    val builtInZygisk: Boolean,
    val kernelHooks: Boolean,
    val appProfiles: Boolean,
    val denyListIsolation: Boolean
)

data class ShellResult(
    val exitCode: Int,
    val stdout: List<String>,
    val stderr: List<String>,
    val durationMs: Long
)

interface RootAdapter {
    val backendType: RootBackendType
    suspend fun detect(): Boolean
    suspend fun getVersion(): String
    suspend fun getCapabilities(): RootCapabilities
    suspend fun executePrivileged(
        command: String,
        timeoutMs: Long = 10_000L
    ): Result<ShellResult>
    suspend fun listInstalledModules(): Result<List<RootModuleManifest>>
    fun observeRootRequests(): Flow<RootAccessEvent>
}
`,
  },
  {
    id: 'root_engine',
    path: 'core/root/src/main/kotlin/com/arkan/root/core/RootEngine.kt',
    title: 'RootEngine.kt',
    layer: 'core',
    descriptionAr: 'المحرك المركزي لاكتشاف بيئة الروت تلقائياً وإدارة العمليات الحساسة وسجل التدقيق.',
    descriptionEn: 'Independent central engine for auto-detection, capability gating, and audited shell execution.',
    code: `package com.arkan.root.core

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class RootEngine @Inject constructor(
    private val adapters: List<@JvmSuppressWildcards RootAdapter>,
    private val auditLogger: AuditLogger,
    private val backupManager: BackupManager
) {
    private val _activeBackend = MutableStateFlow(RootBackendType.NONE)
    val activeBackend: StateFlow<RootBackendType> = _activeBackend.asStateFlow()

    private val _capabilities = MutableStateFlow<RootCapabilities?>(null)
    val capabilities: StateFlow<RootCapabilities?> = _capabilities.asStateFlow()

    private var currentAdapter: RootAdapter? = null

    suspend fun initialize(): RootBackendType {
        val detected = adapters.firstOrNull { adapter ->
            runCatching { adapter.detect() }.getOrDefault(false)
        }
        currentAdapter = detected
        _activeBackend.value = detected?.backendType ?: RootBackendType.NONE
        _capabilities.value = detected?.getCapabilities()
        auditLogger.log(
            level = LogLevel.INFO,
            source = "RootEngine",
            message = "Initialized backend: \${_activeBackend.value}"
        )
        return _activeBackend.value
    }

    suspend fun runSafeOperation(
        operationName: String,
        command: String,
        risk: RiskLevel,
        userConfirmed: Boolean
    ): Result<ShellResult> {
        val adapter = currentAdapter
            ?: return Result.failure(IllegalStateException("No active root backend detected"))

        if (risk == RiskLevel.HIGH && !userConfirmed) {
            return Result.failure(SecurityException("Explicit user approval required for high-risk op"))
        }

        if (risk != RiskLevel.LOW) {
            backupManager.createAutoSnapshot("pre_\${operationName}")
        }

        val result = adapter.executePrivileged(command)
        auditLogger.log(
            level = if (result.isSuccess) LogLevel.AUDIT else LogLevel.ERROR,
            source = adapter.backendType.name,
            message = "[\$operationName] exit=\${result.getOrNull()?.exitCode ?: -1}"
        )
        return result
    }
}
`,
  },
  {
    id: 'magisk_adapter',
    path: 'feature/adapters/src/main/kotlin/com/arkan/root/adapters/MagiskAdapter.kt',
    title: 'MagiskAdapter.kt',
    layer: 'adapters',
    descriptionAr: 'طبقة تكامل مستقلة للتعامل مع magiskd وفحص قدرات Zygisk و DenyList.',
    descriptionEn: 'Dedicated adapter implementing detection and module queries for Magisk.',
    code: `package com.arkan.root.adapters

import com.arkan.root.core.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.withContext

class MagiskAdapter : RootAdapter {
    override val backendType = RootBackendType.MAGISK

    override suspend fun detect(): Boolean = withContext(Dispatchers.IO) {
        val out = ProcessBuilder("which", "magisk").start()
        out.waitFor() == 0
    }

    override suspend fun getVersion(): String {
        val res = executePrivileged("magisk -v").getOrNull()
        return res?.stdout?.firstOrNull()?.trim().orEmpty().ifEmpty { "Unknown" }
    }

    override suspend fun getCapabilities(): RootCapabilities {
        val zygiskEnabled = executePrivileged("magisk --sqlite 'SELECT value FROM settings WHERE key=\"zygisk\"'")
            .getOrNull()?.stdout?.any { it.contains("1") } == true
        return RootCapabilities(
            superuserGrant = true,
            systemlessModules = true,
            builtInZygisk = zygiskEnabled,
            kernelHooks = false,
            appProfiles = false,
            denyListIsolation = true
        )
    }

    override suspend fun executePrivileged(command: String, timeoutMs: Long): Result<ShellResult> =
        ShellExecutor.runWithSu(command, timeoutMs)

    override suspend fun listInstalledModules(): Result<List<RootModuleManifest>> =
        ModuleParser.parseDirectory("/data/adb/modules")

    override fun observeRootRequests() = emptyFlow<RootAccessEvent>()
}
`,
  },
  {
    id: 'kernelsu_adapter',
    path: 'feature/adapters/src/main/kotlin/com/arkan/root/adapters/KernelSUAdapter.kt',
    title: 'KernelSUAdapter.kt',
    layer: 'adapters',
    descriptionAr: 'محوّل KernelSU و KernelSU Next للتعامل مع ksud وعزل App Profiles في النواة.',
    descriptionEn: 'Adapter for KernelSU / KernelSU Next with ksud detection and kernel App Profiles.',
    code: `package com.arkan.root.adapters

import com.arkan.root.core.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.withContext

class KernelSUAdapter(
    override val backendType: RootBackendType = RootBackendType.KERNELSU
) : RootAdapter {

    override suspend fun detect(): Boolean = withContext(Dispatchers.IO) {
        val res = runCatching {
            ProcessBuilder("/data/adb/ksud", "-V").start().waitFor()
        }.getOrDefault(-1)
        res == 0
    }

    override suspend fun getVersion(): String {
        val res = executePrivileged("/data/adb/ksud -V").getOrNull()
        return res?.stdout?.firstOrNull()?.trim().orEmpty().ifEmpty { "Unknown" }
    }

    override suspend fun getCapabilities(): RootCapabilities = RootCapabilities(
        superuserGrant = true,
        systemlessModules = true,
        builtInZygisk = false, // Requires Zygisk Next / ReZygisk module
        kernelHooks = true,
        appProfiles = true,
        denyListIsolation = true
    )

    override suspend fun executePrivileged(command: String, timeoutMs: Long): Result<ShellResult> =
        ShellExecutor.runWithSu(command, timeoutMs)

    override suspend fun listInstalledModules(): Result<List<RootModuleManifest>> =
        ModuleParser.parseDirectory("/data/adb/modules")

    override fun observeRootRequests() = emptyFlow<RootAccessEvent>()
}
`,
  },
  {
    id: 'conflict_detector',
    path: 'feature/modules/src/main/kotlin/com/arkan/root/modules/ModuleConflictDetector.kt',
    title: 'ModuleConflictDetector.kt',
    layer: 'modules',
    descriptionAr: 'كاشف تعارضات الوحدات الذي يفحص المسارات والخصائص المتصادمة قبل التفعيل.',
    descriptionEn: 'Deterministic conflict detector checking overlapping overlay paths and system properties.',
    code: `package com.arkan.root.modules

data class ModuleConflict(
    val severity: Severity,
    val target: String,
    val moduleIds: List<String>,
    val reason: String
)

enum class Severity { HIGH, MEDIUM }

class ModuleConflictDetector {
    fun analyze(modules: List<InstalledModule>): List<ModuleConflict> {
        val enabled = modules.filter { it.enabled }
        val conflicts = mutableListOf<ModuleConflict>()

        val pathMap = mutableMapOf<String, MutableList<InstalledModule>>()
        enabled.forEach { mod ->
            mod.overlayPaths.forEach { path ->
                pathMap.getOrPut(path) { mutableListOf() }.add(mod)
            }
        }
        pathMap.filterValues { it.size > 1 }.forEach { (path, owners) ->
            conflicts += ModuleConflict(
                severity = Severity.HIGH,
                target = path,
                moduleIds = owners.map { it.id },
                reason = "Overlapping overlay path modified by \${owners.joinToString { it.name }}"
            )
        }

        val propMap = mutableMapOf<String, MutableList<Pair<String, String>>>()
        enabled.forEach { mod ->
            mod.systemProps.forEach { (k, v) ->
                propMap.getOrPut(k) { mutableListOf() }.add(mod.id to v)
            }
        }
        propMap.forEach { (key, values) ->
            if (values.map { it.second }.distinct().size > 1) {
                conflicts += ModuleConflict(
                    severity = Severity.MEDIUM,
                    target = key,
                    moduleIds = values.map { it.first },
                    reason = "Diverging values for property \$key"
                )
            }
        }
        return conflicts
    }
}
`,
  },
  {
    id: 'arkan_database',
    path: 'core/database/src/main/kotlin/com/arkan/root/db/ArkanDatabase.kt',
    title: 'ArkanDatabase.kt',
    layer: 'data',
    descriptionAr: 'قاعدة بيانات Room محلية لحفظ الصلاحيات وسجل التدقيق ونقاط الاستعادة دون خادم خارجي.',
    descriptionEn: 'Local Room SQLite database storing policies, audit logs, and restore points offline.',
    code: `package com.arkan.root.db

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "audit_logs")
data class AuditLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val timestampEpochMs: Long,
    val level: String,
    val source: String,
    val message: String,
    val detail: String? = null
)

@Entity(tableName = "backup_snapshots")
data class BackupSnapshotEntity(
    @PrimaryKey val id: String,
    val label: String,
    val createdAtMs: Long,
    val checksumSha256: String,
    val payloadJson: String,
    val autoCreated: Boolean
)

@Dao
interface ArkanAuditDao {
    @Query("SELECT * FROM audit_logs ORDER BY timestampEpochMs DESC LIMIT 500")
    fun observeRecentLogs(): Flow<List<AuditLogEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertLog(entry: AuditLogEntity)

    @Query("DELETE FROM audit_logs")
    suspend fun clearAll()
}

@Database(
    entities = [AuditLogEntity::class, BackupSnapshotEntity::class],
    version = 1,
    exportSchema = true
)
abstract class ArkanDatabase : RoomDatabase() {
    abstract fun auditDao(): ArkanAuditDao
}
`,
  },
  {
    id: 'compose_theme',
    path: 'app/src/main/kotlin/com/arkan/root/ui/theme/ArkanTheme.kt',
    title: 'ArkanTheme.kt',
    layer: 'ui',
    descriptionAr: 'نظام تصميم Jetpack Compose الأسود الفاخر مع تأثيرات الزجاج والضباب وتخصيص الألوان.',
    descriptionEn: 'Luxury obsidian Jetpack Compose Material 3 theme with customizable accent colors.',
    code: `package com.arkan.root.ui.theme

import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object ArkanPalette {
    val ObsidianCanvas = Color(0xFF060608)
    val SurfaceDark = Color(0xFF0C0C10)
    val GlassPanel = Color(0xCC111117)
    val HairlineBorder = Color(0x14FFFFFF)
    val CrimsonAccent = Color(0xFFDC2626)
    val TextPrimary = Color(0xFFF5F5F7)
    val TextMuted = Color(0xFFA1A1AA)
}

@Composable
fun ArkanTheme(
    accent: Color = ArkanPalette.CrimsonAccent,
    content: @Composable () -> Unit
) {
    val scheme = darkColorScheme(
        primary = accent,
        background = ArkanPalette.ObsidianCanvas,
        surface = ArkanPalette.SurfaceDark,
        onBackground = ArkanPalette.TextPrimary,
        onSurface = ArkanPalette.TextPrimary
    )
    MaterialTheme(
        colorScheme = scheme,
        content = content
    )
}
`,
  },
  {
    id: 'unit_test',
    path: 'feature/modules/src/test/kotlin/com/arkan/root/ModuleConflictDetectorTest.kt',
    title: 'ModuleConflictDetectorTest.kt',
    layer: 'tests',
    descriptionAr: 'اختبارات وحدة فعلية للتحقق من اكتشاف تعارضات المسارات والخصائص.',
    descriptionEn: 'JUnit test suite verifying path collisions and system property conflict detection.',
    code: `package com.arkan.root

import com.arkan.root.modules.*
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ModuleConflictDetectorTest {
    private val detector = ModuleConflictDetector()

    @Test
    fun detectsOverlappingHostsPath() {
        val m1 = InstalledModule("hosts_a", "Hosts A", true, listOf("/system/etc/hosts"), emptyMap())
        val m2 = InstalledModule("hosts_b", "Hosts B", true, listOf("/system/etc/hosts"), emptyMap())

        val result = detector.analyze(listOf(m1, m2))

        assertEquals(1, result.size)
        assertEquals(Severity.HIGH, result.first().severity)
        assertEquals("/system/etc/hosts", result.first().target)
    }

    @Test
    fun ignoresDisabledModules() {
        val m1 = InstalledModule("hosts_a", "Hosts A", true, listOf("/system/etc/hosts"), emptyMap())
        val m2 = InstalledModule("hosts_b", "Hosts B", false, listOf("/system/etc/hosts"), emptyMap())

        val result = detector.analyze(listOf(m1, m2))
        assertTrue(result.isEmpty())
    }
}
`,
  },
  {
    id: 'gradle_config',
    path: 'app/build.gradle.kts',
    title: 'build.gradle.kts',
    layer: 'config',
    descriptionAr: 'إعدادات البناء الأصلية لتطبيق Android بدعم ARM64 و Jetpack Compose و Room.',
    descriptionEn: 'Native Android Gradle build configuration targeting ARM64, Jetpack Compose, and Room.',
    code: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.devtools.ksp")
    id("com.google.dagger.hilt.android")
}

android {
    namespace = "com.arkan.root"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.arkan.root"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        ndk {
            abiFilters += listOf("arm64-v8a")
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.15"
    }
}

dependencies {
    implementation(project(":core:root"))
    implementation(project(":core:database"))
    implementation(project(":feature:adapters"))
    implementation(project(":feature:modules"))

    implementation(platform("androidx.compose:compose-bom:2025.02.00"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")
    implementation("com.google.dagger:hilt-android:2.52")
    ksp("com.google.dagger:hilt-compiler:2.52")

    testImplementation("junit:junit:4.13.2")
}
`,
  },
];
