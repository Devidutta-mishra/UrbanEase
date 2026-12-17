package com.example.urbanease.repository

import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.toApiException
import com.example.urbanease.network.userMessage

sealed interface BookingResult {
    data object Success : BookingResult
    data object AlreadyBooked : BookingResult
    data object PropertyUnavailable : BookingResult
    data object PropertyNotFound : BookingResult
    data object CannotBookOwnProperty : BookingResult
    data object NotAuthenticated : BookingResult
    data class Failure(val message: String?) : BookingResult

    companion object {
        /** Maps a failed `POST /properties/{id}/enquiries` 1:1 from the backend error code. */
        fun fromError(error: Throwable): BookingResult {
            val e = error.toApiException()
            return when {
                e.code == ApiErrorCodes.ALREADY_BOOKED -> AlreadyBooked
                e.code == ApiErrorCodes.PROPERTY_UNAVAILABLE -> PropertyUnavailable
                e.code == ApiErrorCodes.PROPERTY_NOT_FOUND -> PropertyNotFound
                e.code == ApiErrorCodes.CANNOT_BOOK_OWN_PROPERTY -> CannotBookOwnProperty
                e.httpStatus == 401 -> NotAuthenticated
                else -> Failure(e.userMessage("Failed to apply. Please try again"))
            }
        }
    }
}
