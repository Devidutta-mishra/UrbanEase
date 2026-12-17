package com.example.urbanease.screens.admin.users

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.model.MUser
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AdminRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import javax.inject.Inject

data class AdminUsersUiState(
    val users: List<MUser> = emptyList(),
    val isLoading: Boolean = false,
    val searchQuery: String = "",
    val roleFilter: String = "All",
    val error: String? = null
)

/** `GET /admin/users?role=&q=` (server excludes admins and sorts by name). */
@HiltViewModel
class AdminUsersViewModel @Inject constructor(
    private val adminRepository: AdminRepository
) : ViewModel() {

    var uiState by mutableStateOf(AdminUsersUiState(isLoading = true))
        private set

    private var loadJob: Job? = null

    /** Filtering happens on the server; kept as a property so the screen is unchanged. */
    val filteredUsers: List<MUser>
        get() = uiState.users

    fun refresh() {
        load(debounce = false)
    }

    fun onSearchQueryChanged(query: String) {
        uiState = uiState.copy(searchQuery = query)
        load(debounce = true)
    }

    fun onRoleFilterChanged(filter: String) {
        if (filter == uiState.roleFilter) return
        uiState = uiState.copy(roleFilter = filter)
        load(debounce = false)
    }

    private fun load(debounce: Boolean) {
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            if (debounce) delay(SEARCH_DEBOUNCE_MS)
            uiState = uiState.copy(isLoading = uiState.users.isEmpty(), error = null)
            val role = when (uiState.roleFilter) {
                "Owners" -> "owner"
                "Bachelors" -> "bachelor"
                else -> null
            }
            val query = uiState.searchQuery.trim().takeIf { it.isNotEmpty() }

            val users = mutableListOf<MUser>()
            var cursor: String? = null
            var error: Throwable? = null
            for (pageIndex in 0 until MAX_PAGES) {
                val page = adminRepository.getUsers(role, query, cursor, limit = PAGE_SIZE)
                    .getOrElse { error = it; null } ?: break
                users += page.items
                cursor = page.nextCursor ?: break
            }

            uiState = uiState.copy(
                users = if (error == null) users else uiState.users,
                isLoading = false,
                error = error?.userMessage("Couldn't load users")
            )
        }
    }

    /** `PATCH /admin/users/{uid}`; the row is replaced with the server's user, then the list refreshes. */
    fun setSuspended(userId: String, suspended: Boolean) {
        viewModelScope.launch {
            adminRepository.setSuspended(userId, suspended)
                .onSuccess { updated ->
                    uiState = uiState.copy(
                        users = uiState.users.map { if (it.userId == updated.userId) updated else it }
                    )
                    refresh()
                }
                .onFailure { e ->
                    uiState = uiState.copy(error = e.userMessage("Couldn't update this account"))
                }
        }
    }

    private companion object {
        const val SEARCH_DEBOUNCE_MS = 300L
        const val PAGE_SIZE = 50
        const val MAX_PAGES = 5
    }
}
