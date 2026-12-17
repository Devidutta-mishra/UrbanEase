package com.example.urbanease.network

import com.example.urbanease.model.BookingRequest
import com.example.urbanease.model.MUser
import com.example.urbanease.model.Property
import com.example.urbanease.model.PropertyReview

// -------------------------------------------------------------------------
// Request bodies. The backend rejects unknown keys, so these mirror the
// contract exactly. Gson omits null fields, which is how optional keys are
// left out.
// -------------------------------------------------------------------------

data class SessionRequest(
    val requestedRole: String? = null,
    val displayName: String? = null,
    val phoneNumber: String? = null
)

data class UpdateProfileRequest(
    val displayName: String? = null,
    val phoneNumber: String? = null,
    val avatarUrl: String? = null
)

/** `PropertyInput`: listing content only; status/ownership/moderation are server-owned. */
data class PropertyInputDto(
    val location: String,
    val title: String,
    val description: String,
    val propertyType: String,
    val rent: Long,
    val rooms: Int,
    val bathrooms: Int,
    val furnishing: String,
    val availableFrom: Long,
    val floorNo: String,
    val balcony: String,
    val totalFloors: String,
    val parking: String,
    val preferredTenant: String,
    val leaseDuration: String,
    val securityDeposit: Long,
    val maintenanceCharges: Long,
    val electricityIncluded: Boolean,
    val waterIncluded: Boolean,
    val petFriendly: Boolean,
    val smokingAllowed: Boolean,
    val liftAvailable: Boolean,
    val gatedSociety: Boolean,
    val powerBackup: Boolean,
    val wifiAvailable: Boolean,
    val kitchenAvailable: Boolean,
    val imageUrls: List<String>
)

fun Property.toInputDto(): PropertyInputDto = PropertyInputDto(
    location = location,
    title = title.trim(),
    description = description.trim(),
    propertyType = propertyType,
    rent = rent,
    rooms = rooms,
    bathrooms = bathrooms,
    furnishing = furnishing,
    availableFrom = availableFrom,
    floorNo = floorNo,
    balcony = balcony,
    totalFloors = totalFloors,
    parking = parking,
    preferredTenant = preferredTenant,
    leaseDuration = leaseDuration,
    securityDeposit = securityDeposit,
    maintenanceCharges = maintenanceCharges,
    electricityIncluded = electricityIncluded,
    waterIncluded = waterIncluded,
    petFriendly = petFriendly,
    smokingAllowed = smokingAllowed,
    liftAvailable = liftAvailable,
    gatedSociety = gatedSociety,
    powerBackup = powerBackup,
    wifiAvailable = wifiAvailable,
    kitchenAvailable = kitchenAvailable,
    imageUrls = imageUrls
)

data class AvailabilityRequest(val propertyStatus: String)

data class ReviewRequest(val rating: Int, val comment: String? = null)

data class EnquiryStatusRequest(val status: String)

data class ModerationRequest(
    val action: String,
    val comment: String? = null,
    val requestedFields: List<String>? = null
)

data class SuspendUserRequest(val suspended: Boolean)

// -------------------------------------------------------------------------
// Response payloads (the `data` part of the envelope). Everything is nullable
// because Gson does not honour Kotlin nullability.
// -------------------------------------------------------------------------

data class UserDto(
    val id: String?,
    val externalAuthUid: String?,
    val email: String?,
    val displayName: String?,
    val avatarUrl: String?,
    val role: String?,
    val phoneNumber: String?,
    val suspended: Boolean?,
    val createdAt: String?,
    val updatedAt: String?
)

/** Maps to the existing UI model; `userId` is the Firebase UID as everywhere in the domain. */
fun UserDto.toMUser(): MUser = MUser(
    userId = externalAuthUid.orEmpty(),
    displayName = displayName.orEmpty(),
    avatarUrl = avatarUrl.orEmpty(),
    role = role.orEmpty(),
    phoneNumber = phoneNumber.orEmpty(),
    email = email.orEmpty(),
    suspended = suspended == true,
    id = id
)

data class ContactDto(
    val userId: String?,
    val displayName: String?,
    val avatarUrl: String?,
    val phoneNumber: String?,
    val email: String?
)

fun ContactDto.toMUser(): MUser = MUser(
    userId = userId.orEmpty(),
    displayName = displayName.orEmpty(),
    avatarUrl = avatarUrl.orEmpty(),
    phoneNumber = phoneNumber.orEmpty(),
    email = email.orEmpty()
)

data class PropertySummaryDto(
    val propertyId: String?,
    val title: String?,
    val location: String?,
    val rent: Long?,
    val coverImageUrl: String?,
    val approvalStatus: String?,
    val propertyStatus: String?
)

data class SessionResponse(
    val user: UserDto?,
    val created: Boolean?,
    val claimsUpdated: Boolean?
)

data class UserResponse(val user: UserDto?)

data class PropertyResponse(val property: Property?)

data class PropertyDetailResponse(
    val property: Property?,
    val owner: ContactDto?,
    val myEnquiry: BookingRequest?,
    val contactVisible: Boolean?
)

data class PropertyUpdateResponse(
    val property: Property?,
    val resubmitted: Boolean?
)

data class DeleteResponse(val deleted: Boolean?)

data class EnquiryResponse(val enquiry: BookingRequest?)

data class SentEnquiryDto(
    val enquiry: BookingRequest?,
    val property: PropertySummaryDto?,
    val owner: ContactDto?
)

data class ReceivedEnquiryDto(
    val enquiry: BookingRequest?,
    val property: PropertySummaryDto?,
    val bachelor: ContactDto?
)

data class EnquiryDetailResponse(
    val enquiry: BookingRequest?,
    val property: PropertySummaryDto?,
    val bachelor: ContactDto?,
    val owner: ContactDto?
)

data class ReviewResponse(val review: PropertyReview?)

data class AdminStatsDto(
    val bachelors: Int?,
    val owners: Int?,
    val totalProperties: Int?,
    val pendingProperties: Int?
)

data class AdminPropertyResponse(
    val property: Property?,
    val owner: ContactDto?
)

data class AdminUserEnquiryDto(
    val enquiry: BookingRequest?,
    val property: PropertySummaryDto?
)

data class AdminUserDetailResponse(
    val user: UserDto?,
    val properties: List<Property>?,
    val enquiries: List<AdminUserEnquiryDto>?
)
