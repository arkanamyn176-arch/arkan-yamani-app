package com.arkan.time.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection

object ArkanColors {
    val Background = Color(0xFF0B0B0F)
    val Surface = Color(0xFF15151D)
    val SurfaceElevated = Color(0xFF1F1F2B)
    val SurfaceCard = Color(0xFF1A1A24)
    val Border = Color(0xFF2B2B3A)
    val Accent = Color(0xFF00E5CC)
    val AccentDark = Color(0xFF00A89A)
    val AccentContainer = Color(0xFF0D2E2B)
    val Gold = Color(0xFFF5C451)
    val GoldContainer = Color(0xFF332811)
    val AudioPurple = Color(0xFF7C5CFF)
    val AudioContainer = Color(0xFF201A3A)
    val Danger = Color(0xFFFF5263)
    val DangerContainer = Color(0xFF36181E)
    val TextPrimary = Color(0xFFF5F6FA)
    val TextSecondary = Color(0xFF9398AA)
    val TextMuted = Color(0xFF63687A)
}

private val ArkanDarkScheme = darkColorScheme(
    primary = ArkanColors.Accent,
    onPrimary = Color(0xFF041C19),
    primaryContainer = ArkanColors.AccentContainer,
    onPrimaryContainer = ArkanColors.Accent,
    secondary = ArkanColors.Gold,
    onSecondary = Color(0xFF1E1603),
    secondaryContainer = ArkanColors.GoldContainer,
    onSecondaryContainer = ArkanColors.Gold,
    tertiary = ArkanColors.AudioPurple,
    background = ArkanColors.Background,
    onBackground = ArkanColors.TextPrimary,
    surface = ArkanColors.Surface,
    onSurface = ArkanColors.TextPrimary,
    surfaceVariant = ArkanColors.SurfaceElevated,
    onSurfaceVariant = ArkanColors.TextSecondary,
    outline = ArkanColors.Border,
    error = ArkanColors.Danger,
    errorContainer = ArkanColors.DangerContainer,
    onError = Color.White
)

@Composable
fun ArkanTimeTheme(
    content: @Composable () -> Unit
) {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        MaterialTheme(
            colorScheme = ArkanDarkScheme,
            content = content
        )
    }
}

fun parseHexColor(hex: String, fallback: Color = Color.White): Color {
    return try {
        val cleaned = hex.trim().removePrefix("#")
        val value = when (cleaned.length) {
            6 -> 0xFF000000L or cleaned.toLong(16)
            8 -> cleaned.toLong(16)
            else -> return fallback
        }
        Color(value)
    } catch (_: Exception) {
        fallback
    }
}
