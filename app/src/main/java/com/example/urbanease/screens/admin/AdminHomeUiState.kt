package com.example.urbanease.screens.admin

import com.example.urbanease.model.Property
import com.example.urbanease.repository.AdminStats

data class AdminHomeUiState(
    val properties: List<Property> = emptyList(),
    val stats: AdminStats? = null,
    /** Queue chip: All / Pending / Approved / Rejected. */
    val selectedFilter: String = "All",
    val isLoading: Boolean = false,
    val error: String? = null
)
