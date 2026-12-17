package com.example.urbanease.screens.admin.users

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

data class EnquiryRow(
    val propertyTitle: String,
    val propertyLocation: String,
    val appliedAt: Long
)

data class AdminUserDetailUiState(
    val user: MUser? = null,
    val properties: List<Property> = emptyList(),
    val enquiries: List<EnquiryRow> = emptyList(),
    val isLoading: Boolean = true,
    val isUpdating: Boolean = false,
    val error: String? = null
)

/** `GET /admin/users/{uid}` (with listings and enquiries) and `PATCH /admin/users/{uid}`. */
@HiltViewModel
class AdminUserDetailViewModel @Inject constructor(
    private val adminRepository: AdminRepository
) : ViewModel() {

    var uiState by mutableStateOf(AdminUserDetailUiState())
        private set

    fun load(userId: String) {
        uiState = uiState.copy(isLoading = uiState.user == null)
        viewModelScope.launch {
            adminRepository.getUser(userId)
                .onSuccess { detail ->
                    uiState = uiState.copy(
                        user = detail.user,
                        properties = detail.properties,
                        enquiries = detail.enquiries
                            .sortedByDescending { it.enquiry.appliedAt }
                            .map { row ->
                                EnquiryRow(
                                    propertyTitle = row.property?.title ?: "Unknown property",
                                    propertyLocation = row.property?.location.orEmpty(),
                                    appliedAt = row.enquiry.appliedAt
                                )
                            },
                        isLoading = false,
                        error = null
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(isLoading = false, error = e.userMessage("Couldn't load this user"))
                }
        }
    }

    fun setSuspended(suspended: Boolean) {
        val user = uiState.user ?: return
        if (uiState.isUpdating) return
        uiState = uiState.copy(isUpdating = true, error = null)
        viewModelScope.launch {
            adminRepository.setSuspended(user.userId, suspended)
                .onSuccess { updated ->
                    uiState = uiState.copy(user = updated, isUpdating = false)
                    load(updated.userId)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isUpdating = false,
                        error = e.userMessage("Couldn't update this account")
                    )
                }
        }
    }
}
