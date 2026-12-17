package com.example.urbanease.screens.bachelor

import com.example.urbanease.repository.FeedQuery
import org.junit.Assert.assertEquals
import org.junit.Test

class FeedFiltersTest {

    @Test
    fun `furnishing chips send stored values`() {
        val byLabel = FURNISHING_FILTER_OPTIONS.associate { it.label to it.value }
        assertEquals("Fully Furnished", byLabel["Furnished"])
        assertEquals("Semi Furnished", byLabel["Semi-Furnished"])
        assertEquals("Unfurnished", byLabel["Unfurnished"])
    }

    @Test
    fun `filters map to the server query`() {
        val query = PropertyFilters(bhk = 2, bathrooms = 1, maxRent = 25000f, furnishing = "Semi Furnished")
            .toFeedQuery("  Patia ")
        assertEquals(FeedQuery(q = "Patia", rooms = 2, bathrooms = 1, maxRent = 25000L, furnishing = "Semi Furnished"), query)
    }

    @Test
    fun `empty filters send nothing`() {
        assertEquals(FeedQuery(), PropertyFilters().toFeedQuery("   "))
    }
}
