package com.example.urbanease.repository

import com.example.urbanease.model.BookingRequest
import com.example.urbanease.model.MUser
import com.example.urbanease.model.Property
import com.example.urbanease.network.AdminStatsDto
import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.ApiException
import com.example.urbanease.network.ModerationRequest
import com.example.urbanease.network.Page
import com.example.urbanease.network.PropertySummaryDto
import com.example.urbanease.network.SuspendUserRequest
import com.example.urbanease.network.UrbanEaseApi
import com.example.urbanease.network.apiResult
import com.example.urbanease.network.toMUser
import com.example.urbanease.network.toPage
import javax.inject.Inject
import javax.inject.Singleton

data class AdminStats(
    val bachelors: Int,
    val owners: Int,
    val totalProperties: Int,
    val pendingProperties: Int
)

data class AdminPropertyDetail(
    val property: Property,
    val owner: MUser?
)

data class AdminUserEnquiry(
    val enquiry: BookingRequest,
    val property: PropertySummaryDto?
)

data class AdminUserDetail(
    val user: MUser,
    val properties: List<Property>,
    val enquiries: List<AdminUserEnquiry>
)

/** Admin-only endpoints. The backend enforces the admin role (403 FORBIDDEN otherwise). */
@Singleton
class AdminRepository @Inject constructor(
    private val api: UrbanEaseApi
) {
    suspend fun getStats(): Result<AdminStats> =
        apiResult { api.getAdminStats() }.map { it.toStats() }

    /** [queue] is one of `pending|approved|rejected|all`. */
    suspend fun getProperties(
        queue: String,
        cursor: String? = null,
        limit: Int = PAGE_SIZE
    ): Result<Page<Property>> =
        apiResult { api.getAdminProperties(queue = queue, limit = limit, cursor = cursor) }
            .map { it.toPage() }

    suspend fun getProperty(propertyId: String): Result<AdminPropertyDetail> =
        apiResult { api.getAdminProperty(propertyId) }.mapCatching { response ->
            val property = response.property
                ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing property in response")
            AdminPropertyDetail(property, response.owner?.toMUser())
        }

    /** Returns the property as stored after the server applied the transition. */
    suspend fun moderate(
        propertyId: String,
        action: String,
        comment: String? = null,
        requestedFields: List<String>? = null
    ): Result<Property> = apiResult {
        api.moderateProperty(
            propertyId,
            ModerationRequest(
                action = action,
                comment = comment?.trim()?.takeIf { it.isNotEmpty() },
                requestedFields = requestedFields?.takeIf { it.isNotEmpty() }
            )
        )
    }.mapCatching {
        it.property ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing property in response")
    }

    /** [role] is `owner`, `bachelor` or null for both; [query] matches name or email. */
    suspend fun getUsers(
        role: String?,
        query: String?,
        cursor: String? = null,
        limit: Int = PAGE_SIZE
    ): Result<Page<MUser>> = apiResult {
        api.getAdminUsers(role = role, q = query, limit = limit, cursor = cursor)
    }.map { page -> page.toPage().let { Page(it.items.map { user -> user.toMUser() }, it.nextCursor) } }

    suspend fun getUser(uid: String): Result<AdminUserDetail> =
        apiResult { api.getAdminUser(uid) }.mapCatching { response ->
            val user = response.user?.toMUser()
                ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing user in response")
            AdminUserDetail(
                user = user,
                properties = response.properties.orEmpty(),
                enquiries = response.enquiries.orEmpty().mapNotNull { row ->
                    row.enquiry?.let { AdminUserEnquiry(it, row.property) }
                }
            )
        }

    suspend fun setSuspended(uid: String, suspended: Boolean): Result<MUser> =
        apiResult { api.setUserSuspended(uid, SuspendUserRequest(suspended)) }
            .mapCatching { it.requireUser() }

    private fun AdminStatsDto.toStats() = AdminStats(
        bachelors = bachelors ?: 0,
        owners = owners ?: 0,
        totalProperties = totalProperties ?: 0,
        pendingProperties = pendingProperties ?: 0
    )

    companion object {
        const val PAGE_SIZE = 20

        const val ACTION_APPROVE = "approve"
        const val ACTION_REJECT = "reject"
        const val ACTION_REQUEST_CHANGES = "request_changes"
        const val ACTION_ARCHIVE = "archive"
        const val ACTION_HIDE = "hide"
        const val ACTION_UNHIDE = "unhide"
    }
}
