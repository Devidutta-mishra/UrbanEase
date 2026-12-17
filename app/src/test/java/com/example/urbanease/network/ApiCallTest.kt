package com.example.urbanease.network

import kotlinx.coroutines.runBlocking
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import retrofit2.Response
import java.io.IOException
import java.net.SocketTimeoutException

class ApiCallTest {

    private val json = "application/json".toMediaType()

    private fun <T> expectApiException(block: () -> T): ApiException {
        try {
            block()
        } catch (e: ApiException) {
            return e
        }
        fail("Expected ApiException")
        throw AssertionError()
    }

    @Test
    fun `success envelope returns data`() {
        val response = Response.success(ApiEnvelope(data = "hello", error = null, meta = ApiMeta("r1")))
        assertEquals("hello", unwrapResponse(response))
    }

    @Test
    fun `success status with error envelope throws its code`() {
        val response = Response.success(
            ApiEnvelope<String>(data = null, error = ApiErrorBody("ALREADY_BOOKED", "dup", null), meta = null)
        )
        val e = expectApiException { unwrapResponse(response) }
        assertEquals(200, e.httpStatus)
        assertEquals("ALREADY_BOOKED", e.code)
    }

    @Test
    fun `success status without data is an invalid response`() {
        val response = Response.success(ApiEnvelope<String>(data = null, error = null, meta = null))
        val e = expectApiException { unwrapResponse(response) }
        assertEquals(ApiErrorCodes.INVALID_RESPONSE, e.code)
    }

    @Test
    fun `http error parses the error envelope`() {
        val body = """{"data":null,"error":{"code":"PROPERTY_UNAVAILABLE","message":"Not available"},"meta":{"requestId":"x"}}"""
        val response = Response.error<ApiEnvelope<String>>(409, body.toResponseBody(json))
        val e = expectApiException { unwrapResponse(response) }
        assertEquals(409, e.httpStatus)
        assertEquals("PROPERTY_UNAVAILABLE", e.code)
        assertEquals("Not available", e.message)
    }

    @Test
    fun `http error with non-json body falls back to unknown code`() {
        val response = Response.error<ApiEnvelope<String>>(
            502,
            "<html>Bad gateway</html>".toResponseBody("text/html".toMediaType())
        )
        val e = expectApiException { unwrapResponse(response) }
        assertEquals(502, e.httpStatus)
        assertEquals(ApiErrorCodes.UNKNOWN_ERROR, e.code)
    }

    @Test
    fun `parseApiError keeps validation code`() {
        val e = parseApiError(
            400,
            """{"error":{"code":"VALIDATION_ERROR","message":"rent: too small","details":[{"path":"rent","message":"too small"}]}}"""
        )
        assertEquals("VALIDATION_ERROR", e.code)
        assertEquals("rent: too small", e.message)
    }

    @Test
    fun `io exception maps to network error`() {
        val e = expectApiException {
            runBlocking { safeApiCall<String> { throw IOException("offline") } }
        }
        assertEquals(ApiErrorCodes.NETWORK_ERROR, e.code)
        assertEquals(0, e.httpStatus)
    }

    @Test
    fun `timeout maps to network error`() {
        val e = expectApiException {
            runBlocking { safeApiCall<String> { throw SocketTimeoutException("slow") } }
        }
        assertEquals(ApiErrorCodes.NETWORK_ERROR, e.code)
    }

    @Test
    fun `apiResult wraps failures as ApiException`() {
        val result = runBlocking { apiResult<String> { throw IOException("offline") } }
        val error = result.exceptionOrNull()
        assertTrue(error is ApiException)
        assertEquals(ApiErrorCodes.NETWORK_ERROR, (error as ApiException).code)
    }

    @Test
    fun `user messages cover common statuses`() {
        assertTrue(ApiException(0, ApiErrorCodes.NETWORK_ERROR, "x").userMessage().contains("connection"))
        assertTrue(ApiException(403, ApiErrorCodes.ACCOUNT_SUSPENDED, "x").userMessage().contains("suspended"))
        assertTrue(ApiException(401, "AUTH_TOKEN_EXPIRED", "x").userMessage().contains("sign in"))
        assertTrue(ApiException(403, ApiErrorCodes.FORBIDDEN, "x").userMessage().contains("permission"))
        assertTrue(ApiException(409, ApiErrorCodes.INVALID_STATUS_TRANSITION, "x").userMessage().contains("current state"))
        assertEquals("fallback", ApiException(418, "TEAPOT", "x").userMessage("fallback"))
    }
}
