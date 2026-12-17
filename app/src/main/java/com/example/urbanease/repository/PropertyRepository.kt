package com.example.urbanease.repository

import com.example.urbanease.model.BookingRequest
import com.example.urbanease.model.MUser
import com.example.urbanease.model.Property
import com.example.urbanease.model.PropertyReview
import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.ApiException
import com.example.urbanease.network.AvailabilityRequest
import com.example.urbanease.network.Page
import com.example.urbanease.network.PropertyResponse
import com.example.urbanease.network.ReviewRequest
import com.example.urbanease.network.UrbanEaseApi
import com.example.urbanease.network.apiResult
import com.example.urbanease.network.toInputDto
import com.example.urbanease.network.toMUser
import com.example.urbanease.network.toPage
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await
import javax.inject.Inject
import javax.inject.Singleton

/** `GET /properties/{id}`: the listing plus what the caller may see about the owner. */
data class PropertyDetail(
    val property: Property,
    val owner: MUser?,
    val contactVisible: Boolean,
    val myEnquiry: BookingRequest?
)

data class PropertyUpdateResult(
    val property: Property,
    val resubmitted: Boolean
)

/**
 * Properties, enquiries-as-seen-by-a-listing, favorites and reviews.
 *
 * Writes go through the backend API (it owns the state machines). The direct Firestore
 * access kept here is limited to what docs/API.md "Data ownership" allows: the owner's own
 * listings listener, party-scoped enquiry listeners used as change signals, the reviews
 * listener, and favorites (client-owned).
 */
@Singleton
class PropertyRepository @Inject constructor(
    private val firestore: FirebaseFirestore,
    private val api: UrbanEaseApi
) {
    private val propertiesRef get() = firestore.collection("properties")
    private val requestsRef get() = firestore.collection("requests")
    private val favoritesRef get() = firestore.collection("favorites")
    private val reviewsRef get() = firestore.collection("propertyReviews")

    // ---------------------------------------------------------------------
    // Public feed and property reads (API)
    // ---------------------------------------------------------------------

    suspend fun getFeed(
        query: FeedQuery,
        cursor: String? = null,
        limit: Int = FEED_PAGE_SIZE
    ): Result<Page<Property>> = apiResult {
        api.getProperties(
            q = query.q,
            rooms = query.rooms,
            bathrooms = query.bathrooms,
            maxRent = query.maxRent,
            furnishing = query.furnishing,
            limit = limit,
            cursor = cursor
        )
    }.map { it.toPage() }

    /** Saved tab: only approved + available listings come back, in feed order. */
    suspend fun getPropertiesByIds(ids: Collection<String>): Result<List<Property>> {
        val distinctIds = ids.filter { it.isNotBlank() }.distinct()
        if (distinctIds.isEmpty()) return Result.success(emptyList())
        val all = mutableListOf<Property>()
        for (chunk in distinctIds.chunked(MAX_IDS_PER_REQUEST)) {
            val page = apiResult {
                api.getProperties(ids = chunk.joinToString(","), limit = MAX_IDS_PER_REQUEST)
            }.getOrElse { return Result.failure(it) }
            all += page.items.orEmpty()
        }
        return Result.success(all)
    }

    suspend fun getPropertyDetail(propertyId: String): Result<PropertyDetail> =
        apiResult { api.getProperty(propertyId) }.mapCatching { response ->
            val property = response.property
                ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing property in response")
            PropertyDetail(
                property = property,
                owner = response.owner?.toMUser(),
                contactVisible = response.contactVisible == true,
                myEnquiry = response.myEnquiry
            )
        }

    // ---------------------------------------------------------------------
    // Owner listing commands (API)
    // ---------------------------------------------------------------------

    /** [propertyId] doubles as the Idempotency-Key, so a retried create never duplicates. */
    suspend fun createProperty(propertyId: String, listing: Property): Result<Property> =
        apiResult { api.createProperty(propertyId, listing.toInputDto()) }
            .mapCatching { it.requireProperty() }

    suspend fun updateProperty(propertyId: String, listing: Property): Result<PropertyUpdateResult> =
        apiResult { api.updateProperty(propertyId, listing.toInputDto()) }
            .mapCatching { response ->
                val property = response.property
                    ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing property in response")
                PropertyUpdateResult(property, response.resubmitted == true)
            }

    suspend fun submitProperty(propertyId: String): Result<Property> =
        apiResult { api.submitProperty(propertyId) }.mapCatching { it.requireProperty() }

    suspend fun updateAvailability(propertyId: String, propertyStatus: String): Result<Property> =
        apiResult { api.updateAvailability(propertyId, AvailabilityRequest(propertyStatus)) }
            .mapCatching { it.requireProperty() }

    suspend fun deleteProperty(propertyId: String): Result<Unit> =
        apiResult { api.deleteProperty(propertyId) }.map { }

    // ---------------------------------------------------------------------
    // Booking and reviews (API)
    // ---------------------------------------------------------------------

    suspend fun bookProperty(propertyId: String): BookingResult {
        if (propertyId.isBlank()) return BookingResult.PropertyNotFound
        return apiResult { api.createEnquiry(propertyId) }.fold(
            onSuccess = { BookingResult.Success },
            onFailure = { BookingResult.fromError(it) }
        )
    }

    suspend fun submitReview(propertyId: String, rating: Int, comment: String): Result<PropertyReview> =
        apiResult {
            api.putMyReview(propertyId, ReviewRequest(rating, comment.trim().takeIf { it.isNotEmpty() }))
        }.mapCatching {
            it.review ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing review in response")
        }

    // ---------------------------------------------------------------------
    // Allowed direct Firestore reads
    // ---------------------------------------------------------------------

    /** Owner dashboard: live updates of the owner's own listings (moderation badges). */
    fun listenToPropertiesForOwner(
        ownerId: String,
        onResult: (List<Property>) -> Unit
    ): ListenerRegistration {
        return propertiesRef.whereEqualTo("ownerId", ownerId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    onResult(emptyList())
                    return@addSnapshotListener
                }
                val properties = snapshot?.documents?.mapNotNull { it.toProperty() } ?: emptyList()
                onResult(properties)
            }
    }

    /** The bachelor's own enquiry on one listing; used to refresh the detail screen. */
    fun listenToBookingRequest(bachelorId: String, propertyId: String): Flow<BookingRequest?> = callbackFlow {
        val registration = requestsRef
            .whereEqualTo("bachelorId", bachelorId)
            .whereEqualTo("propertyId", propertyId)
            .addSnapshotListener { snapshot, _ ->
                val request = snapshot?.documents
                    ?.mapNotNull { it.toBookingRequest() }
                    ?.filter { it.status in BookingRequest.STATUSES }
                    ?.sortedByDescending { it.appliedAt }
                    ?.firstOrNull()
                trySend(request)
            }
        awaitClose { registration.remove() }
    }

    /** Change signal only: fires whenever an enquiry on the owner's listings changes. */
    fun listenToRequestChangesForOwner(ownerId: String, onChange: () -> Unit): ListenerRegistration =
        requestsRef.whereEqualTo("ownerId", ownerId)
            .addSnapshotListener { _, error -> if (error == null) onChange() }

    /** Change signal only: fires whenever one of the bachelor's enquiries changes. */
    fun listenToRequestChangesForBachelor(bachelorId: String, onChange: () -> Unit): ListenerRegistration =
        requestsRef.whereEqualTo("bachelorId", bachelorId)
            .addSnapshotListener { _, error -> if (error == null) onChange() }

    fun listenToReviewsForProperty(
        propertyId: String,
        onResult: (List<PropertyReview>) -> Unit
    ): ListenerRegistration {
        return reviewsRef.whereEqualTo("propertyId", propertyId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    onResult(emptyList())
                    return@addSnapshotListener
                }
                val reviews = snapshot?.documents
                    ?.mapNotNull { it.toReview() }
                    ?.sortedByDescending { it.createdAt }
                    ?: emptyList()
                onResult(reviews)
            }
    }

    // ---------------------------------------------------------------------
    // Favorites (client-owned, direct Firestore)
    // ---------------------------------------------------------------------

    private fun favoriteId(userId: String, propertyId: String): String = "${userId}_$propertyId"

    fun listenToFavoriteIds(userId: String, onResult: (Set<String>) -> Unit): ListenerRegistration {
        return favoritesRef.whereEqualTo("userId", userId)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    onResult(emptySet())
                    return@addSnapshotListener
                }
                val ids = snapshot?.documents
                    ?.mapNotNull { it.getString("propertyId") }
                    ?.toSet()
                    ?: emptySet()
                onResult(ids)
            }
    }

    suspend fun setFavorite(userId: String, propertyId: String, isFavorite: Boolean) {
        if (userId.isBlank() || propertyId.isBlank()) return
        val doc = favoritesRef.document(favoriteId(userId, propertyId))
        if (!isFavorite) {
            doc.delete().await()
            return
        }
        try {
            doc.set(
                mapOf(
                    "userId" to userId,
                    "propertyId" to propertyId,
                    "createdAt" to System.currentTimeMillis()
                )
            ).await()
        } catch (e: FirebaseFirestoreException) {
            // Rules allow create/delete only: set() on an existing doc counts as an update and
            // is denied. The favorite already exists, so that is a success.
            if (e.code != FirebaseFirestoreException.Code.PERMISSION_DENIED) throw e
            val exists = try {
                doc.get().await().exists()
            } catch (readError: Exception) {
                false
            }
            if (!exists) throw e
        }
    }

    // ---------------------------------------------------------------------
    // Firestore mappers
    // ---------------------------------------------------------------------

    private fun DocumentSnapshot.toProperty(): Property? {
        return toObject(Property::class.java)?.copy(propertyId = id)?.apply {
            approvalStatus = resolveApprovalStatus(this@toProperty)
            propertyStatus = resolvePropertyStatus(this@toProperty)
        }
    }

    // Same legacy resolution the backend applies (docs/API.md "Legacy documents").
    private fun resolveApprovalStatus(document: DocumentSnapshot): String {
        val explicitStatus = document.getString("approvalStatus")
            ?.takeIf { it in Property.APPROVAL_STATUSES }
        if (explicitStatus != null) return explicitStatus

        val legacyIsApproved = document.getBoolean("isApproved")
        if (legacyIsApproved == true) return Property.APPROVAL_APPROVED
        if (legacyIsApproved == false) return Property.APPROVAL_PENDING

        val legacyStatus = document.getString("status")
        if (legacyStatus != null && legacyStatus in Property.APPROVAL_STATUSES) return legacyStatus

        return Property.APPROVAL_APPROVED
    }

    private fun resolvePropertyStatus(document: DocumentSnapshot): String {
        val explicitStatus = document.getString("propertyStatus")
            ?.takeIf { it in Property.PROPERTY_STATUSES }
        if (explicitStatus != null) return explicitStatus

        val legacyStatus = document.getString("status")
        return if (legacyStatus != null && legacyStatus in Property.PROPERTY_STATUSES) {
            legacyStatus
        } else {
            Property.PROPERTY_AVAILABLE
        }
    }

    private fun DocumentSnapshot.toBookingRequest(): BookingRequest? {
        return toObject(BookingRequest::class.java)?.apply {
            if (requestId.isBlank()) requestId = id
        }
    }

    private fun DocumentSnapshot.toReview(): PropertyReview? {
        return toObject(PropertyReview::class.java)?.apply {
            if (reviewId.isBlank()) reviewId = id
        }
    }

    private fun PropertyResponse.requireProperty(): Property =
        property ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing property in response")

    companion object {
        const val FEED_PAGE_SIZE = 20
        private const val MAX_IDS_PER_REQUEST = 50
    }
}

/** Server-side feed filters (`GET /properties`). Null means "not filtered". */
data class FeedQuery(
    val q: String? = null,
    val rooms: Int? = null,
    val bathrooms: Int? = null,
    val maxRent: Long? = null,
    val furnishing: String? = null
)
