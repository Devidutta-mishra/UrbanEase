package com.example.urbanease.screens.bachelor

import com.example.urbanease.model.MUser
import com.example.urbanease.model.Property

data class BachelorHomeUiState(
    val properties: List<Property> = emptyList(),
    val nextCursor: String? = null,
    val isLoadingMore: Boolean = false,
    val savedProperties: List<Property> = emptyList(),
    val isSavedLoading: Boolean = false,
    val savedError: String? = null,
    val userProfile: MUser? = null,
    val searchQuery: String = "",
    val filters: PropertyFilters = PropertyFilters(),
    val favoriteIds: Set<String> = emptySet(),
    val isLoading: Boolean = false,
    val error: String? = null
)
