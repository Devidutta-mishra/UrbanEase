package com.example.urbanease.repository

import com.example.urbanease.model.MUser
import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.ApiException
import com.example.urbanease.network.UpdateProfileRequest
import com.example.urbanease.network.UrbanEaseApi
import com.example.urbanease.network.UserResponse
import com.example.urbanease.network.apiResult
import com.example.urbanease.network.toMUser
import javax.inject.Inject
import javax.inject.Singleton

/** The signed-in user's own profile (`/users/me`). Postgres is the source of truth. */
@Singleton
class UserRepository @Inject constructor(
    private val api: UrbanEaseApi
) {
    suspend fun getMe(): Result<MUser> =
        apiResult { api.getMe() }.mapCatching { it.requireUser() }

    /** Only non-null arguments are sent; `avatarUrl` must be a Firebase Storage download URL. */
    suspend fun updateMe(
        displayName: String? = null,
        phoneNumber: String? = null,
        avatarUrl: String? = null
    ): Result<MUser> = apiResult {
        api.updateMe(UpdateProfileRequest(displayName, phoneNumber, avatarUrl))
    }.mapCatching { it.requireUser() }
}

internal fun UserResponse.requireUser(): MUser =
    user?.toMUser() ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing user in response")
