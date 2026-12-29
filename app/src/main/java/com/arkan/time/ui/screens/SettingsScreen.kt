package com.arkan.time.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun SettingsScreen(
    languageCode: String,
    defaultEndingEnabled: Boolean,
    cacheSizeLabel: String,
    versionName: String,
    onToggleLanguage: (String) -> Unit,
    onToggleDefaultEnding: (Boolean) -> Unit,
    onClearCache: () -> Unit,
    onOpenNotices: () -> Unit
) {
    Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("الإعدادات", style = MaterialTheme.typography.titleLarge)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(languageCode == "ar", { onToggleLanguage("ar") }, label = { Text("العربية") })
            FilterChip(languageCode == "en", { onToggleLanguage("en") }, label = { Text("English") })
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("النهاية الافتراضية")
            Switch(checked = defaultEndingEnabled, onCheckedChange = onToggleDefaultEnding)
        }
        Text("حجم الكاش: $cacheSizeLabel")
        OutlinedButton(onClick = onClearCache) { Text("مسح الكاش") }
        OutlinedButton(onClick = onOpenNotices) { Text("إشعارات المصادر المفتوحة") }
        Text("الإصدار: $versionName", style = MaterialTheme.typography.bodySmall)
    }
}
