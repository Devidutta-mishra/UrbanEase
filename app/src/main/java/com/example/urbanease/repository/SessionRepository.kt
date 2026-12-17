package com.example.urbanease.repository

import com.example.urbanease.model.MUser
import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.ApiException
import com.example.urbanease.network.SessionRequest
import com.example.urbanease.network.UrbanEaseApi
import com.example.urbanease.network.apiResult
import com.example.urbanease.network.toMUser
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Backend session bootstrap (`POST /auth/session`). The backend creates or loads the user,
 * resolves the role and suspension, and syncs Firebase custom claims.
 */
@Singleton
class SessionRepository @Inject constructor(
    private val api: UrbanEaseApi,
    private val authRepository: AuthRepository
) {
    /** One-shot message shown on the Login screen after Splash had to bail out. */
    private var pendingLoginMessage: String? = null

    suspend fun establishSession(
        requestedRole: String? = null,
        displayName: String? = null,
        phoneNumber: String? = null
    ): Result<MUser> {
        val result = apiResult {
            api.createSession(
                SessionRequest(
                    requestedRole = requestedRole,
                    displayName = displayName?.trim()?.takeIf { it.isNotEmpty() },
                    phoneNumber = phoneNumber?.trim()?.takeIf { it.isNotEmpty() }
                )
            )
        }
        return result.mapCatching { response ->
            if (response.claimsUpdated == true) {
                authRepository.refreshIdToken()
            }
            response.user?.toMUser()
                ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing user in session response")
        }
    }

    fun setLoginMessage(message: String) {
        pendingLoginMessage = message
    }

    fun consumeLoginMessage(): String? {
        val message = pendingLoginMessage
        pendingLoginMessage = null
        return message
    }
}
