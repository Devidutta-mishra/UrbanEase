package com.example.urbanease.network

import com.example.urbanease.model.Property
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Path
import retrofit2.http.Query

/**
 * Retrofit definition of the UrbanEase backend. The contract lives in the backend
 * repository at docs/API.md; paths are relative to BuildConfig.API_BASE_URL.
 *
 * All calls return the raw [Response] so [safeApiCall] can unwrap the envelope and
 * parse error envelopes uniformly.
 */
interface UrbanEaseApi {

    // ---- Session and profile ----

    @POST("auth/session")
    suspend fun createSession(@Body body: SessionRequest): Response<ApiEnvelope<SessionResponse>>

    @GET("users/me")
    suspend fun getMe(): Response<ApiEnvelope<UserResponse>>

    @PATCH("users/me")
    suspend fun updateMe(@Body body: UpdateProfileRequest): Response<ApiEnvelope<UserResponse>>

    // ---- Properties ----

    @GET("properties")
    suspend fun getProperties(
        @Query("q") q: String? = null,
        @Query("location") location: String? = null,
        @Query("rooms") rooms: Int? = null,
        @Query("bathrooms") bathrooms: Int? = null,
        @Query("maxRent") maxRent: Long? = null,
        @Query("furnishing") furnishing: String? = null,
        @Query("ids") ids: String? = null,
        @Query("limit") limit: Int? = null,
        @Query("cursor") cursor: String? = null
    ): Response<ApiEnvelope<PageDto<Property>>>

    @GET("properties/{propertyId}")
    suspend fun getProperty(
        @Path("propertyId") propertyId: String
    ): Response<ApiEnvelope<PropertyDetailResponse>>

    @POST("properties")
    suspend fun createProperty(
        @Header("Idempotency-Key") idempotencyKey: String?,
        @Body body: PropertyInputDto
    ): Response<ApiEnvelope<PropertyResponse>>

    @PUT("properties/{propertyId}")
    suspend fun updateProperty(
        @Path("propertyId") propertyId: String,
        @Body body: PropertyInputDto
    ): Response<ApiEnvelope<PropertyUpdateResponse>>

    @POST("properties/{propertyId}/submit")
    suspend fun submitProperty(
        @Path("propertyId") propertyId: String
    ): Response<ApiEnvelope<PropertyResponse>>

    @PATCH("properties/{propertyId}/availability")
    suspend fun updateAvailability(
        @Path("propertyId") propertyId: String,
        @Body body: AvailabilityRequest
    ): Response<ApiEnvelope<PropertyResponse>>

    @DELETE("properties/{propertyId}")
    suspend fun deleteProperty(
        @Path("propertyId") propertyId: String
    ): Response<ApiEnvelope<DeleteResponse>>

    // ---- Enquiries ----

    @POST("properties/{propertyId}/enquiries")
    suspend fun createEnquiry(
        @Path("propertyId") propertyId: String
    ): Response<ApiEnvelope<EnquiryResponse>>

    @GET("enquiries/sent")
    suspend fun getSentEnquiries(
        @Query("limit") limit: Int? = null,
        @Query("cursor") cursor: String? = null
    ): Response<ApiEnvelope<PageDto<SentEnquiryDto>>>

    @GET("enquiries/received")
    suspend fun getReceivedEnquiries(
        @Query("limit") limit: Int? = null,
        @Query("cursor") cursor: String? = null
    ): Response<ApiEnvelope<PageDto<ReceivedEnquiryDto>>>

    @GET("enquiries/{requestId}")
    suspend fun getEnquiry(
        @Path("requestId") requestId: String
    ): Response<ApiEnvelope<EnquiryDetailResponse>>

    @PATCH("enquiries/{requestId}")
    suspend fun updateEnquiryStatus(
        @Path("requestId") requestId: String,
        @Body body: EnquiryStatusRequest
    ): Response<ApiEnvelope<EnquiryResponse>>

    // ---- Reviews ----

    @PUT("properties/{propertyId}/reviews/me")
    suspend fun putMyReview(
        @Path("propertyId") propertyId: String,
        @Body body: ReviewRequest
    ): Response<ApiEnvelope<ReviewResponse>>

    // ---- Admin ----

    @GET("admin/stats")
    suspend fun getAdminStats(): Response<ApiEnvelope<AdminStatsDto>>

    @GET("admin/properties")
    suspend fun getAdminProperties(
        @Query("queue") queue: String? = null,
        @Query("limit") limit: Int? = null,
        @Query("cursor") cursor: String? = null
    ): Response<ApiEnvelope<PageDto<Property>>>

    @GET("admin/properties/{propertyId}")
    suspend fun getAdminProperty(
        @Path("propertyId") propertyId: String
    ): Response<ApiEnvelope<AdminPropertyResponse>>

    @POST("admin/properties/{propertyId}/moderation")
    suspend fun moderateProperty(
        @Path("propertyId") propertyId: String,
        @Body body: ModerationRequest
    ): Response<ApiEnvelope<PropertyResponse>>

    @GET("admin/users")
    suspend fun getAdminUsers(
        @Query("role") role: String? = null,
        @Query("q") q: String? = null,
        @Query("limit") limit: Int? = null,
        @Query("cursor") cursor: String? = null
    ): Response<ApiEnvelope<PageDto<UserDto>>>

    @GET("admin/users/{uid}")
    suspend fun getAdminUser(
        @Path("uid") uid: String
    ): Response<ApiEnvelope<AdminUserDetailResponse>>

    @PATCH("admin/users/{uid}")
    suspend fun setUserSuspended(
        @Path("uid") uid: String,
        @Body body: SuspendUserRequest
    ): Response<ApiEnvelope<UserResponse>>
}
