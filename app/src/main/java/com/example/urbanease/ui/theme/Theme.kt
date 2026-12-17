package com.example.urbanease.ui.theme

import android.app.Activity
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

// The app is designed as a light, beige-based UI; both schemes share it so
// screens look the same regardless of the device theme.
private val LightColorScheme = lightColorScheme(
    primary = BrandGreen,
    onPrimary = androidx.compose.ui.graphics.Color.White,
    primaryContainer = PrimaryTealTint,
    onPrimaryContainer = PrimaryTealDark,
    secondary = PrimaryTealDark,
    tertiary = androidx.compose.ui.graphics.Color(0xFFB9772F),
    background = BeigeBackground,
    onBackground = InkDark,
    surface = androidx.compose.ui.graphics.Color.White,
    onSurface = InkDark,
    surfaceVariant = BeigeSurfaceSoft,
    onSurfaceVariant = InkMuted,
    outline = BeigeBorder,
    outlineVariant = BeigeBorder
)
private val DarkColorScheme = LightColorScheme

@Composable
fun UrbanEaseTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    // Dynamic color is available on Android 12+
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    val colorScheme = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }

        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }
    
    // The app's surfaces are always light (white / off-white), so force dark
    // status-bar and navigation-bar icons. Otherwise, under edge-to-edge the
    // system uses the device theme and the icons turn white on a light
    // background, making them invisible.
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            val controller = WindowCompat.getInsetsController(window, view)
            controller.isAppearanceLightStatusBars = true
            controller.isAppearanceLightNavigationBars = true
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}