package com.example.urbanease.repository

import com.example.urbanease.model.BookingRequest
import com.example.urbanease.model.MUser
import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.ApiException
import com.example.urbanease.network.EnquiryStatusRequest
import com.example.urbanease.network.Page
import com.example.urbanease.network.PropertySummaryDto
import com.example.urbanease.network.UrbanEaseApi
import com.example.urbanease.network.apiResult
import com.example.urbanease.network.toMUser
import com.example.urbanease.network.toPage
import javax.inject.Inject
import javax.inject.Singleton

/** A bachelor's enquiry with the listing summary and the owner's contact. */
data class SentEnquiry(
    val enquiry: BookingRequest,
    val property: PropertySummaryDto?,
    val owner: MUser?
)

/** An enquiry on one of the owner's listings, with the bachelor's contact. */
data class ReceivedEnquiry(
    val enquiry: BookingRequest,
    val property: PropertySummaryDto?,
    val bachelor: MUser?
)

data class EnquiryDetail(
    val enquiry: BookingRequest,
    val property: PropertySummaryDto?,
    val bachelor: MUser?,
    val owner: MUser?
)

/** Enquiries ("booking requests"). The backend owns the status transitions. */
@Singleton
class EnquiryRepository @Inject constructor(
    private val api: UrbanEaseApi
) {
    /** All of the bachelor's enquiries (newest first, one per property), following cursors. */
    suspend fun getSentEnquiries(): Result<List<SentEnquiry>> = fetchAllPages { cursor ->
        apiResult { api.getSentEnquiries(limit = PAGE_SIZE, cursor = cursor) }.map { page ->
            page.toPage().let { p ->
                Page(
                    items = p.items.mapNotNull { item ->
                        item.enquiry?.let { SentEnquiry(it, item.property, item.owner?.toMUser()) }
                    },
                    nextCursor = p.nextCursor
                )
            }
        }
    }

    /** All enquiries on the owner's listings (newest first), following cursors. */
    suspend fun getReceivedEnquiries(): Result<List<ReceivedEnquiry>> = fetchAllPages { cursor ->
        apiResult { api.getReceivedEnquiries(limit = PAGE_SIZE, cursor = cursor) }.map { page ->
            page.toPage().let { p ->
                Page(
                    items = p.items.mapNotNull { item ->
                        item.enquiry?.let { ReceivedEnquiry(it, item.property, item.bachelor?.toMUser()) }
                    },
                    nextCursor = p.nextCursor
                )
            }
        }
    }

    suspend fun getEnquiry(requestId: String): Result<EnquiryDetail> =
        apiResult { api.getEnquiry(requestId) }.mapCatching { response ->
            val enquiry = response.enquiry
                ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing enquiry in response")
            EnquiryDetail(
                enquiry = enquiry,
                property = response.property,
                bachelor = response.bachelor?.toMUser(),
                owner = response.owner?.toMUser()
            )
        }

    /** `PATCH /enquiries/{id}`; the server validates the transition for the caller's role. */
    suspend fun updateStatus(requestId: String, status: String): Result<BookingRequest> =
        apiResult { api.updateEnquiryStatus(requestId, EnquiryStatusRequest(status)) }
            .mapCatching {
                it.enquiry ?: throw ApiException(200, ApiErrorCodes.INVALID_RESPONSE, "Missing enquiry in response")
            }

    private suspend fun <T> fetchAllPages(
        loadPage: suspend (cursor: String?) -> Result<Page<T>>
    ): Result<List<T>> {
        val all = mutableListOf<T>()
        var cursor: String? = null
        repeat(MAX_PAGES) {
            val page = loadPage(cursor).getOrElse { return Result.failure(it) }
            all += page.items
            cursor = page.nextCursor ?: return Result.success(all)
        }
        return Result.success(all)
    }

    private companion object {
        const val PAGE_SIZE = 50
        const val MAX_PAGES = 10
    }
}
