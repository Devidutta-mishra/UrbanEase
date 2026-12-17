package com.example.urbanease.screens.bachelor.details

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.model.BookingRequest
import com.example.urbanease.model.PropertyReview
import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.toApiException
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AuthRepository
import com.example.urbanease.repository.BookingResult
import com.example.urbanease.repository.PropertyRepository
import com.google.firebase.firestore.ListenerRegistration
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class DetailViewModel @Inject constructor(
    private val repository: PropertyRepository,
    private val authRepository: AuthRepository,
) : ViewModel() {

    var uiState by mutableStateOf(DetailUiState())
        private set

    private var propertyId: String? = null
    private var bookingListenerJob: Job? = null
    private var refreshJob: Job? = null
    private var reviewsListener: ListenerRegistration? = null

    fun loadPropertyDetails(propertyId: String) {
        this.propertyId = propertyId
        viewModelScope.launch {
            uiState = uiState.copy(isLoading = true, error = null)
            fetchDetail(propertyId)
            uiState = uiState.copy(isLoading = false)

            val currentUserId = authRepository.currentUserId
            if (currentUserId != null && uiState.property != null) {
                bookingListenerJob?.cancel()
                bookingListenerJob = launch {
                    repository.listenToBookingRequest(currentUserId, propertyId).collect { request ->
                        if (!sameEnquiryState(request, uiState.existingRequest)) {
                            uiState = uiState.copy(existingRequest = request)
                            // Contact visibility is decided by the backend: refetch on every change.
                            scheduleDetailRefresh()
                        }
                    }
                }
            }

            reviewsListener?.remove()
            reviewsListener = repository.listenToReviewsForProperty(propertyId) { reviews ->
                uiState = uiState.copy(reviews = reviews)
            }
        }
    }

    /** `GET /properties/{id}`: property, owner contact (only when visible) and my enquiry. */
    private suspend fun fetchDetail(propertyId: String) {
        repository.getPropertyDetail(propertyId)
            .onSuccess { detail ->
                uiState = uiState.copy(
                    property = detail.property,
                    ownerInfo = detail.owner?.takeIf { detail.contactVisible },
                    existingRequest = detail.myEnquiry?.takeIf { it.status in BookingRequest.STATUSES },
                    error = null
                )
            }
            .onFailure { e ->
                val notFound = e.toApiException().httpStatus == 404
                uiState = uiState.copy(
                    property = if (notFound) null else uiState.property,
                    error = if (notFound) "Property not found" else e.userMessage("Couldn't load this property")
                )
            }
    }

    private fun scheduleDetailRefresh() {
        val id = propertyId ?: return
        refreshJob?.cancel()
        refreshJob = viewModelScope.launch {
            delay(REFRESH_DEBOUNCE_MS)
            fetchDetail(id)
        }
    }

    private fun sameEnquiryState(a: BookingRequest?, b: BookingRequest?): Boolean =
        a?.requestId == b?.requestId && a?.status == b?.status && a?.appliedAt == b?.appliedAt

    val myReview: PropertyReview?
        get() {
            val uid = authRepository.currentUserId ?: return null
            return uiState.reviews.firstOrNull { it.reviewerId == uid }
        }

    /** `PUT /properties/{id}/reviews/me`; the reviews listener shows the result. */
    fun submitReview(rating: Int, comment: String, onResult: (Boolean, String) -> Unit) {
        val property = uiState.property ?: return
        if (rating < 1) return

        uiState = uiState.copy(isSubmittingReview = true)
        viewModelScope.launch {
            val result = repository.submitReview(property.propertyId, rating, comment)
            uiState = uiState.copy(isSubmittingReview = false)
            result
                .onSuccess { onResult(true, "Review submitted") }
                .onFailure { e ->
                    val message = if (e.toApiException().code == ApiErrorCodes.REVIEW_NOT_ALLOWED) {
                        "You can only review properties you have enquired about."
                    } else {
                        e.userMessage("Couldn't submit review. Please try again.")
                    }
                    onResult(false, message)
                }
        }
    }

    fun bookProperty(onResult: (BookingResult) -> Unit) {
        val currentProp = uiState.property
        if (currentProp == null) {
            onResult(BookingResult.PropertyNotFound)
            return
        }
        if (authRepository.currentUserId == null) {
            onResult(BookingResult.NotAuthenticated)
            return
        }

        viewModelScope.launch {
            uiState = uiState.copy(isBooking = true)
            val result = repository.bookProperty(currentProp.propertyId)
            if (result == BookingResult.Success || result == BookingResult.AlreadyBooked) {
                fetchDetail(currentProp.propertyId)
            }
            uiState = uiState.copy(isBooking = false)
            onResult(result)
        }
    }

    override fun onCleared() {
        super.onCleared()
        reviewsListener?.remove()
    }

    private companion object {
        const val REFRESH_DEBOUNCE_MS = 300L
    }
}
