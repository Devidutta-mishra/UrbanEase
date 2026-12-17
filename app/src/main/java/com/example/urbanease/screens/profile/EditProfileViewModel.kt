package com.example.urbanease.screens.profile

import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.ImageTooLargeException
import com.example.urbanease.repository.ImageUploadRepository
import com.example.urbanease.repository.UserRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class EditProfileViewModel @Inject constructor(
    private val userRepository: UserRepository,
    private val imageUploadRepository: ImageUploadRepository
) : ViewModel() {

    var uiState by mutableStateOf(EditProfileUiState())
        private set

    init {
        loadProfile()
    }

    /** `GET /users/me`. */
    fun loadProfile() {
        uiState = uiState.copy(isLoading = true, error = null)
        viewModelScope.launch {
            userRepository.getMe()
                .onSuccess { user ->
                    uiState = uiState.copy(
                        isLoading = false,
                        displayName = user.displayName,
                        phoneNumber = user.phoneNumber,
                        email = user.email,
                        role = user.role,
                        avatarUrl = user.avatarUrl,
                        error = null
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(isLoading = false, error = e.userMessage("Failed to load profile"))
                }
        }
    }

    fun onDisplayNameChange(value: String) {
        uiState = uiState.copy(displayName = value, saved = false, error = null)
    }

    fun onPhoneChange(value: String) {
        uiState = uiState.copy(phoneNumber = value, saved = false, error = null)
    }

    fun onImageSelected(uri: Uri) {
        uiState = uiState.copy(selectedImageUri = uri, saved = false, error = null)
    }

    /**
     * Uploads a new avatar to Storage (`avatars/{uid}/{uuid}.jpg`) if one was picked, then
     * `PATCH /users/me` with the name, phone and the avatar's download URL.
     */
    fun save(onSaved: () -> Unit) {
        if (uiState.displayName.isBlank()) {
            uiState = uiState.copy(error = "Name cannot be empty")
            return
        }
        if (uiState.isSaving) return
        uiState = uiState.copy(isSaving = true, error = null)

        viewModelScope.launch {
            val imageUri = uiState.selectedImageUri
            val avatarUrl = if (imageUri != null) {
                try {
                    imageUploadRepository.uploadAvatar(imageUri)
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Exception) {
                    uiState = uiState.copy(
                        isSaving = false,
                        error = if (e is ImageTooLargeException) e.message else "Failed to upload photo"
                    )
                    return@launch
                }
            } else {
                null
            }

            userRepository.updateMe(
                displayName = uiState.displayName.trim(),
                phoneNumber = uiState.phoneNumber.trim(),
                avatarUrl = avatarUrl
            )
                .onSuccess { user ->
                    uiState = uiState.copy(
                        isSaving = false,
                        saved = true,
                        displayName = user.displayName,
                        phoneNumber = user.phoneNumber,
                        avatarUrl = user.avatarUrl,
                        selectedImageUri = null,
                        error = null
                    )
                    onSaved()
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isSaving = false,
                        error = e.userMessage("Failed to save changes")
                    )
                }
        }
    }
}
