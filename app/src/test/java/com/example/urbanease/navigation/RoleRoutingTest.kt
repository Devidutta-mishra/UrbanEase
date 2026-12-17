package com.example.urbanease.navigation

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RoleRoutingTest {

    @Test
    fun `known roles route to their home`() {
        assertEquals(UrbanScreens.BachelorScreen.name, RoleRouting.destinationFor("bachelor"))
        assertEquals(UrbanScreens.OwnerScreen.name, RoleRouting.destinationFor("owner"))
        assertEquals(UrbanScreens.AdminScreen.name, RoleRouting.destinationFor("admin"))
        assertEquals(UrbanScreens.OwnerScreen.name, RoleRouting.destinationFor(" Owner "))
    }

    @Test
    fun `unknown or missing roles route to login`() {
        assertEquals(UrbanScreens.LoginScreen.name, RoleRouting.destinationFor(null))
        assertEquals(UrbanScreens.LoginScreen.name, RoleRouting.destinationFor(""))
        assertEquals(UrbanScreens.LoginScreen.name, RoleRouting.destinationFor("superuser"))
        assertFalse(RoleRouting.isKnownRole("unknown"))
        assertTrue(RoleRouting.isKnownRole("admin"))
    }
}
