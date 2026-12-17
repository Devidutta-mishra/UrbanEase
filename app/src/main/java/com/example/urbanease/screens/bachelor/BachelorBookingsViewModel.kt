package com.example.urbanease.screens.bachelor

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

data class BachelorBookingUIModel(
    val request: BookingRequest,
    val property: PropertySummaryDto?,
    val owner: MUser? = null
)

@HiltViewModel
class BachelorBookingsViewModel @Inject constructor(
    private val enquiryRepository: EnquiryRepository,
    private val propertyRepository: PropertyRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    var uiState by mutableStateOf(BachelorBookingsUiState())
        private set

    private var changesListener: ListenerRegistration? = null
    private var refreshJob: Job? = null

    init {
        val currentUserId = authRepository.currentUserId
        if (currentUserId != null) {
            uiState = uiState.copy(isLoading = true)
            // The Firestore listener is only a change signal; data comes from GET /enquiries/sent.
            // It also fires once on attach, which performs the initial load.
            changesListener = propertyRepository.listenToRequestChangesForBachelor(currentUserId) {
                scheduleRefresh(debounce = true)
            }
            scheduleRefresh(debounce = true)
        }
    }

    fun refresh() {
        scheduleRefresh(debounce = false)
    }

    private fun scheduleRefresh(debounce: Boolean) {
        refreshJob?.cancel()
        refreshJob = viewModelScope.launch {
            if (debounce) delay(REFRESH_DEBOUNCE_MS)
            uiState = uiState.copy(isLoading = uiState.bookings.isEmpty(), error = null)
            enquiryRepository.getSentEnquiries()
                .onSuccess { items ->
                    uiState = uiState.copy(
                        bookings = items.map { BachelorBookingUIModel(it.enquiry, it.property, it.owner) },
                        isLoading = false
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        error = e.userMessage("Couldn't load your enquiries")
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
