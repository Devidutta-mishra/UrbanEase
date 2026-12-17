package com.example.urbanease.screens.bachelor

import com.example.urbanease.repository.FeedQuery

data class PropertyFilters(
    val bhk: Int? = null,
    val bathrooms: Int? = null,
    val maxRent: Float? = null,
    /** Stored furnishing value (e.g. "Fully Furnished"), not the chip label. */
    val furnishing: String? = null
)

/** A furnishing filter chip: [label] is shown, [value] is what listings store and the API matches. */
data class FurnishingOption(val label: String, val value: String)

val FURNISHING_FILTER_OPTIONS = listOf(
    FurnishingOption(label = "Furnished", value = "Fully Furnished"),
    FurnishingOption(label = "Semi-Furnished", value = "Semi Furnished"),
    FurnishingOption(label = "Unfurnished", value = "Unfurnished")
)

/** Maps the UI filter state to the server-side `GET /properties` query. */
fun PropertyFilters.toFeedQuery(searchQuery: String): FeedQuery = FeedQuery(
    q = searchQuery.trim().takeIf { it.isNotEmpty() },
    rooms = bhk,
    bathrooms = bathrooms,
    maxRent = maxRent?.toLong(),
    furnishing = furnishing?.takeIf { it.isNotBlank() }
)
