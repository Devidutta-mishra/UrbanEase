package com.example.urbanease.screens.admin

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.model.MUser
import com.example.urbanease.model.Property
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AdminRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

data class AdminDetailUiState(
    val property: Property? = null,
    val owner: MUser? = null,
    val isLoading: Boolean = false,
    val isModerating: Boolean = false,
    val error: String? = null
)

/**
 * One listing for moderation: `GET /admin/properties/{id}` and
 * `POST /admin/properties/{id}/moderation`. After an action the screen shows the property
 * exactly as the server stored it.
 */
@HiltViewModel
class AdminDetailViewModel @Inject constructor(
    private val adminRepository: AdminRepository
) : ViewModel() {

    var uiState by mutableStateOf(AdminDetailUiState())
        private set

    fun load(propertyId: String, clearError: Boolean = true) {
        uiState = uiState.copy(
            isLoading = uiState.property == null,
            error = if (clearError) null else uiState.error
        )
        viewModelScope.launch {
            adminRepository.getProperty(propertyId)
                .onSuccess { detail ->
                    uiState = uiState.copy(property = detail.property, owner = detail.owner, isLoading = false)
                }
                .onFailure { e ->
                    uiState = uiState.copy(isLoading = false, error = uiState.error ?: e.userMessage("Couldn't load this listing"))
                }
        }
    }

    fun approveProperty(propertyId: String) = moderate(propertyId, AdminRepository.ACTION_APPROVE)

    fun rejectProperty(propertyId: String, reason: String) =
        moderate(propertyId, AdminRepository.ACTION_REJECT, comment = reason)

    fun requestPropertyChanges(propertyId: String, comment: String, fields: List<String>) =
        moderate(propertyId, AdminRepository.ACTION_REQUEST_CHANGES, comment = comment, fields = fields)

    fun archiveProperty(propertyId: String) = moderate(propertyId, AdminRepository.ACTION_ARCHIVE)

    fun hideProperty(propertyId: String) = moderate(propertyId, AdminRepository.ACTION_HIDE)

    fun unhideProperty(propertyId: String) = moderate(propertyId, AdminRepository.ACTION_UNHIDE)

    private fun moderate(
        propertyId: String,
        action: String,
        comment: String? = null,
        fields: List<String>? = null
    ) {
        if (uiState.isModerating) return
        uiState = uiState.copy(isModerating = true, error = null)
        viewModelScope.launch {
            adminRepository.moderate(propertyId, action, comment, fields)
                .onSuccess { updated ->
                    uiState = uiState.copy(property = updated, isModerating = false)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isModerating = false,
                        error = e.userMessage("Moderation failed. Please try again.")
                    )
                    // Show the current server state (it may have changed in the meantime).
                    load(propertyId, clearError = false)
                }
        }
    }
}
