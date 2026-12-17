package com.example.urbanease.screens.owner.requests

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.model.BookingRequest
import com.example.urbanease.model.MUser
import com.example.urbanease.network.PropertySummaryDto
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AuthRepository
import com.example.urbanease.repository.EnquiryRepository
import com.example.urbanease.repository.PropertyRepository
import com.google.firebase.firestore.ListenerRegistration
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import javax.inject.Inject

data class RequestWithDetails(
    val request: BookingRequest,
    val user: MUser?,
    val property: PropertySummaryDto?
)

@HiltViewModel
class RequestsViewModel @Inject constructor(
    private val enquiryRepository: EnquiryRepository,
    private val propertyRepository: PropertyRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    var uiState by mutableStateOf(RequestsUiState())
        private set

    private var changesListener: ListenerRegistration? = null
    private var refreshJob: Job? = null

    init {
        val ownerId = authRepository.currentUserId
        if (ownerId != null) {
            uiState = uiState.copy(isLoading = true)
            // Change signal only (also fires once on attach); data comes from GET /enquiries/received.
            changesListener = propertyRepository.listenToRequestChangesForOwner(ownerId) {
                scheduleRefresh(debounce = true)
            }
            scheduleRefresh(debounce = true)
        }
    }

    fun loadRequests() {
        scheduleRefresh(debounce = false)
    }

    private fun scheduleRefresh(debounce: Boolean) {
        refreshJob?.cancel()
        refreshJob = viewModelScope.launch {
            if (debounce) delay(REFRESH_DEBOUNCE_MS)
            uiState = uiState.copy(isLoading = uiState.requests.isEmpty(), errorMessage = null)
            enquiryRepository.getReceivedEnquiries()
                .onSuccess { items ->
                    uiState = uiState.copy(
                        requests = items.map { RequestWithDetails(it.enquiry, it.bachelor, it.property) },
                        isLoading = false
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        errorMessage = e.userMessage("Unable to load bookings")
                    )
                }
        }
    }

    override fun onCleared() {
        super.onCleared()
        changesListener?.remove()
    }

    private companion object {
        const val REFRESH_DEBOUNCE_MS = 400L
    }
}
