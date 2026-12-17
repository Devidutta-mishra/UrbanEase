package com.example.urbanease.repository

import org.junit.Assert.assertEquals
import org.junit.Test

class StorageImagePathsTest {

    @Test
    fun `paths follow the storage rules layout`() {
        assertEquals("properties/u1/p1/0.jpg", StorageImagePaths.propertyImagePath("u1", "p1", 0))
        assertEquals("avatars/u1/abc.jpg", StorageImagePaths.avatarPath("u1", "abc"))
    }

    @Test
    fun `urls are ordered by selection index, not completion order`() {
        // Uploads finished in the order 2, 0, 1.
        val uploaded = linkedMapOf(2 to "c", 0 to "a", 1 to "b")
        assertEquals(listOf("a", "b", "c"), StorageImagePaths.orderedImageUrls(uploaded, 3))
    }

    @Test(expected = IllegalStateException::class)
    fun `missing index is an error`() {
        StorageImagePaths.orderedImageUrls(mapOf(0 to "a", 2 to "c"), 3)
    }
}
