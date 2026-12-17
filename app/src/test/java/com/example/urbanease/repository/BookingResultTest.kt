package com.example.urbanease.repository

import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.ApiException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.IOException

class BookingResultTest {

    @Test
    fun `backend codes map one to one`() {
        assertEquals(BookingResult.AlreadyBooked, BookingResult.fromError(ApiException(409, "ALREADY_BOOKED", "")))
        assertEquals(BookingResult.PropertyUnavailable, BookingResult.fromError(ApiException(409, "PROPERTY_UNAVAILABLE", "")))
        assertEquals(BookingResult.PropertyNotFound, BookingResult.fromError(ApiException(404, "PROPERTY_NOT_FOUND", "")))
        assertEquals(BookingResult.CannotBookOwnProperty, BookingResult.fromError(ApiException(403, "CANNOT_BOOK_OWN_PROPERTY", "")))
    }

    @Test
    fun `401 maps to not authenticated`() {
        assertEquals(BookingResult.NotAuthenticated, BookingResult.fromError(ApiException(401, "AUTH_TOKEN_EXPIRED", "")))
    }

    @Test
    fun `other errors are failures with a user message`() {
        val forbidden = BookingResult.fromError(ApiException(403, ApiErrorCodes.FORBIDDEN, "raw"))
        assertTrue(forbidden is BookingResult.Failure)
        val network = BookingResult.fromError(IOException("offline"))
        assertTrue(network is BookingResult.Failure)
        assertTrue((network as BookingResult.Failure).message!!.contains("connection"))
    }
}
