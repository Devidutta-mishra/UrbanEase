package com.example.urbanease.screens.admin

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AdminRepository
import com.example.urbanease.repository.AuthRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Admin dashboard: `GET /admin/stats` + `GET /admin/properties?queue=...`.
 * The backend enforces the admin role. Data is not live, so the screen refreshes on entry.
 */
@HiltViewModel
class AdminHomeViewModel @Inject constructor(
    private val adminRepository: AdminRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    var uiState by mutableStateOf(AdminHomeUiState())
        private set

    private var loadJob: Job? = null

    fun refresh() {
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            uiState = uiState.copy(isLoading = true, error = null)
            val statsCall = async { adminRepository.getStats() }
            val propertiesCall = async { adminRepository.getProperties(queueFor(uiState.selectedFilter)) }
            val stats = statsCall.await()
            val properties = propertiesCall.await()

            val error = (stats.exceptionOrNull() ?: properties.exceptionOrNull())
                ?.userMessage("Couldn't load the dashboard")
            uiState = uiState.copy(
                stats = stats.getOrNull() ?: uiState.stats,
                properties = properties.getOrNull()?.items ?: uiState.properties,
                isLoading = false,
                error = error
            )
        }
    }

    fun onFilterSelected(filter: String) {
        if (filter == uiState.selectedFilter) return
        uiState = uiState.copy(selectedFilter = filter, properties = emptyList())
        refresh()
    }

    fun logout() {
        authRepository.logout()
    }

    private fun queueFor(filter: String): String = when (filter) {
        "Pending" -> "pending"
        "Approved" -> "approved"
        "Rejected" -> "rejected"
        else -> "all"
    }
}
