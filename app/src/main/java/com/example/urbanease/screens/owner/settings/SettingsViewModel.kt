package com.example.urbanease.screens.owner.settings

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AuthRepository
import com.example.urbanease.repository.UserRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class SettingsViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val userRepository: UserRepository
) : ViewModel() {

    var uiState by mutableStateOf(SettingsUiState())
        private set

    init {
        loadUserProfile()
    }

    /** `GET /users/me`. */
    fun loadUserProfile() {
        uiState = uiState.copy(isLoading = true, error = null)
        viewModelScope.launch {
            userRepository.getMe()
                .onSuccess { user ->
                    uiState = uiState.copy(user = user, isLoading = false, error = null)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        error = e.userMessage("Failed to load user profile")
                    )
                }
        }
    }

    fun logout() {
        authRepository.logout()
    }
}
