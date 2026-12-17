package com.example.urbanease.screens.owner.requests

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.EnquiryRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

data class RequestDetailUiState(
    val detail: RequestWithDetails? = null,
    val isLoading: Boolean = false,
    /** The status being applied (e.g. "confirmed"), or null when no update is running. */
    val updatingStatus: String? = null,
    val error: String? = null
)

@HiltViewModel
class RequestDetailViewModel @Inject constructor(
    private val enquiryRepository: EnquiryRepository
) : ViewModel() {

    var uiState by mutableStateOf(RequestDetailUiState())
        private set

    fun loadRequestDetail(requestId: String, clearError: Boolean = true) {
        uiState = uiState.copy(
            isLoading = uiState.detail == null,
            error = if (clearError) null else uiState.error
        )
        viewModelScope.launch {
            enquiryRepository.getEnquiry(requestId)
                .onSuccess { detail ->
                    uiState = uiState.copy(
                        detail = RequestWithDetails(detail.enquiry, detail.bachelor, detail.property),
                        isLoading = false
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        error = uiState.error ?: e.userMessage("Couldn't load this enquiry")
                    )
                }
        }
    }

    /**
     * Owner transitions via `PATCH /enquiries/{id}`: pending -> confirmed/rejected,
     * confirmed -> completed. The server validates; the detail is reloaded afterwards.
     */
    fun updateStatus(status: String) {
        val requestId = uiState.detail?.request?.requestId ?: return
        if (uiState.updatingStatus != null) return
        uiState = uiState.copy(updatingStatus = status, error = null)
        viewModelScope.launch {
            enquiryRepository.updateStatus(requestId, status)
                .onSuccess {
                    uiState = uiState.copy(updatingStatus = null)
                    loadRequestDetail(requestId)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        updatingStatus = null,
                        error = e.userMessage("Couldn't update this enquiry")
                    )
                    // The enquiry may have changed elsewhere (e.g. cancelled); show the current state.
                    loadRequestDetail(requestId, clearError = false)
                }
        }
    }
}
