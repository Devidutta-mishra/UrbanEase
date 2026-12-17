package com.example.urbanease.network

import com.google.gson.Gson
import com.google.gson.JsonParseException
import kotlinx.coroutines.CancellationException
import retrofit2.Response
import java.io.IOException

/**
 * A failed backend call. [code] is the machine-readable `error.code` from the envelope
 * (clients branch on it, never on [message]), or one of the client-side codes in [ApiErrorCodes].
 * [httpStatus] is 0 when no HTTP response was received.
 */
class ApiException(
    val httpStatus: Int,
    val code: String,
    message: String
) : Exception(message)

object ApiErrorCodes {
    // Client-side codes
    const val NETWORK_ERROR = "NETWORK_ERROR"
    const val INVALID_RESPONSE = "INVALID_RESPONSE"
    const val UNKNOWN_ERROR = "UNKNOWN_ERROR"

    // Backend codes the app branches on
    const val VALIDATION_ERROR = "VALIDATION_ERROR"
    const val ACCOUNT_SUSPENDED = "ACCOUNT_SUSPENDED"
    const val FORBIDDEN = "FORBIDDEN"
    const val BACKEND_USER_NOT_FOUND = "BACKEND_USER_NOT_FOUND"
    const val PROPERTY_NOT_FOUND = "PROPERTY_NOT_FOUND"
    const val ENQUIRY_NOT_FOUND = "ENQUIRY_NOT_FOUND"
    const val USER_NOT_FOUND = "USER_NOT_FOUND"
    const val INVALID_STATUS_TRANSITION = "INVALID_STATUS_TRANSITION"
    const val PROPERTY_NOT_EDITABLE = "PROPERTY_NOT_EDITABLE"
    const val ALREADY_BOOKED = "ALREADY_BOOKED"
    const val PROPERTY_UNAVAILABLE = "PROPERTY_UNAVAILABLE"
    const val CANNOT_BOOK_OWN_PROPERTY = "CANNOT_BOOK_OWN_PROPERTY"
    const val REVIEW_NOT_ALLOWED = "REVIEW_NOT_ALLOWED"
    const val USER_EMAIL_ALREADY_EXISTS = "USER_EMAIL_ALREADY_EXISTS"
    const val IDEMPOTENCY_KEY_CONFLICT = "IDEMPOTENCY_KEY_CONFLICT"
}

private val errorGson = Gson()

private data class ErrorEnvelope(val error: ApiErrorBody?)

/**
 * Runs a Retrofit call and returns the envelope's `data`, or throws [ApiException].
 * - HTTP errors: the error envelope is parsed so `error.code` is preserved.
 * - IOException (no connectivity, timeouts, token fetch failures): [ApiErrorCodes.NETWORK_ERROR].
 * - Malformed JSON: [ApiErrorCodes.INVALID_RESPONSE].
 * Coroutine cancellation is always rethrown.
 */
suspend fun <T> safeApiCall(block: suspend () -> Response<ApiEnvelope<T>>): T {
    val response = try {
        block()
    } catch (e: CancellationException) {
        throw e
    } catch (e: IOException) {
        throw ApiException(0, ApiErrorCodes.NETWORK_ERROR, "Network error")
    } catch (e: JsonParseException) {
        throw ApiException(0, ApiErrorCodes.INVALID_RESPONSE, "Unexpected response from server")
    }
    return unwrapResponse(response)
}

/** [safeApiCall] wrapped in a [Result]; failures are always [ApiException]. */
suspend fun <T> apiResult(block: suspend () -> Response<ApiEnvelope<T>>): Result<T> {
    return try {
        Result.success(safeApiCall(block))
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        Result.failure(e.toApiException())
    }
}

fun <T> unwrapResponse(response: Response<ApiEnvelope<T>>): T {
    if (response.isSuccessful) {
        val envelope = response.body()
            ?: throw ApiException(response.code(), ApiErrorCodes.INVALID_RESPONSE, "Empty response from server")
        envelope.error?.let { error ->
            throw ApiException(
                response.code(),
                error.code ?: ApiErrorCodes.UNKNOWN_ERROR,
                error.message ?: "Request failed"
            )
        }
        return envelope.data
            ?: throw ApiException(response.code(), ApiErrorCodes.INVALID_RESPONSE, "Missing data in response")
    }
    val rawError = try {
        response.errorBody()?.string()
    } catch (e: IOException) {
        null
    }
    throw parseApiError(response.code(), rawError)
}

/** Builds an [ApiException] from a non-2xx response body (the error envelope), tolerating junk. */
fun parseApiError(httpStatus: Int, rawBody: String?): ApiException {
    val error = try {
        rawBody?.takeIf { it.isNotBlank() }?.let { errorGson.fromJson(it, ErrorEnvelope::class.java)?.error }
    } catch (e: Exception) {
        // Not an error envelope (e.g. a proxy's HTML page); fall back to the HTTP status.
        null
    }
    val code = error?.code?.takeIf { it.isNotBlank() } ?: ApiErrorCodes.UNKNOWN_ERROR
    val message = error?.message?.takeIf { it.isNotBlank() } ?: "Request failed with HTTP $httpStatus"
    return ApiException(httpStatus, code, message)
}

fun Throwable.toApiException(): ApiException = when (this) {
    is ApiException -> this
    is IOException -> ApiException(0, ApiErrorCodes.NETWORK_ERROR, "Network error")
    else -> ApiException(0, ApiErrorCodes.UNKNOWN_ERROR, message ?: "Unexpected error")
}

/**
 * User-facing text for a failure. Screen-specific codes (booking outcomes etc.) are mapped
 * by the caller first; this covers the common cases from the contract.
 */
fun Throwable.userMessage(fallback: String = "Something went wrong. Please try again."): String {
    val e = toApiException()
    return when {
        e.code == ApiErrorCodes.NETWORK_ERROR ->
            "Can't reach the server. Check your connection and try again."
        e.code == ApiErrorCodes.ACCOUNT_SUSPENDED ->
            "Your account has been suspended. Please contact support."
        e.httpStatus == 401 ->
            "Your session has expired. Please sign in again."
        e.code == ApiErrorCodes.BACKEND_USER_NOT_FOUND ->
            "Your account isn't set up yet. Please sign in again."
        e.httpStatus == 403 ->
            "You don't have permission to do that."
        e.code == ApiErrorCodes.PROPERTY_NOT_EDITABLE ->
            "This listing can't be edited while it is being reviewed."
        e.httpStatus == 409 ->
            "This action isn't allowed in the current state. Refresh and try again."
        e.httpStatus == 404 ->
            "This item no longer exists or isn't available to you."
        e.code == ApiErrorCodes.VALIDATION_ERROR -> e.message ?: fallback
        e.httpStatus >= 500 ->
            "The server ran into a problem. Please try again later."
        else -> fallback
    }
}
