package com.example.urbanease.navigation

import androidx.navigation.NavController

/** Single place that maps a backend role to its home screen. Unknown roles go to Login. */
object RoleRouting {
    const val ROLE_ADMIN = "admin"
    const val ROLE_OWNER = "owner"
    const val ROLE_BACHELOR = "bachelor"

    fun destinationFor(role: String?): String = when (role?.trim()?.lowercase()) {
        ROLE_BACHELOR -> UrbanScreens.BachelorScreen.name
        ROLE_OWNER -> UrbanScreens.OwnerScreen.name
        ROLE_ADMIN -> UrbanScreens.AdminScreen.name
        else -> UrbanScreens.LoginScreen.name
    }

    fun isKnownRole(role: String?): Boolean =
        destinationFor(role) != UrbanScreens.LoginScreen.name
}

/** Navigates to the role's home and removes [popUpToRoute] (Splash/Login) from the back stack. */
fun NavController.navigateToRoleHome(role: String?, popUpToRoute: String) {
    navigate(RoleRouting.destinationFor(role)) {
        popUpTo(popUpToRoute) { inclusive = true }
    }
}
