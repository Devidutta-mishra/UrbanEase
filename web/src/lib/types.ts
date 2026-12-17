// Shapes and values shared with the Android app (same Firestore field names).

export type Role = 'owner' | 'bachelor' | 'admin'

export interface Profile {
  uid: string; displayName: string; avatarUrl: string; role: Role | ''
  phoneNumber: string; email: string; suspended: boolean
}

export interface ReviewEntry { status: string; comment: string; requestedFields: string[]; actorRole: string; createdAt: number }

export interface Property {
  propertyId: string; ownerId: string; location: string; title: string; description: string
  rent: number; rooms: number; bathrooms: number; floorNo: string; furnishing: string; propertyType: string
  balcony: string; totalFloors: string; parking: string; preferredTenant: string; leaseDuration: string
  availableFrom: number; securityDeposit: number; maintenanceCharges: number
  electricityIncluded: boolean; waterIncluded: boolean; petFriendly: boolean; smokingAllowed: boolean
  liftAvailable: boolean; gatedSociety: boolean; powerBackup: boolean; wifiAvailable: boolean; kitchenAvailable: boolean
  imageUrls: string[]; approvalStatus: string; propertyStatus: string; createdAt: number; submittedAt: number
  adminComment: string; requestedChangeFields: string[]; previousApprovalStatus: string; reviewHistory: ReviewEntry[]
  maxOccupants: number
}

export type ListingInput = Omit<Property, 'propertyId' | 'ownerId' | 'imageUrls' | 'approvalStatus' | 'propertyStatus' |
  'createdAt' | 'submittedAt' | 'adminComment' | 'requestedChangeFields' | 'previousApprovalStatus' | 'reviewHistory'>

export const UNLOCK_FEE = 49

export interface Person { name: string; type: 'Student' | 'Bachelor' | ''; age: number; aadhaarLast4: string; aadhaarPhoto: boolean }

export interface TenantDetails extends Omit<Person, 'name'> {
  uid: string; college: string; company: string; hometown: string; emergencyPhone: string; about: string
  /** Everyone else who will live in the house. */
  companions: Person[]
}

export interface Unlock {
  unlockId: string; propertyId: string; ownerId: string; tenantId: string; amount: number; paymentStatus: 'demo'; paidAt: number
  tenant: TenantDetails & { name: string; phone: string; email: string }
  property: { title: string; location: string; rent: number; image: string }
}

export interface Contact { name: string; phone: string }

export const isComplete = (d: TenantDetails | null) => !!d && !!d.type && d.age >= 16 && d.aadhaarLast4.length === 4 && d.aadhaarPhoto
  && d.companions.every((c) => c.name && c.type && c.age > 0 && c.aadhaarLast4.length === 4 && c.aadhaarPhoto)

export interface Review {
  reviewId: string; propertyId: string; ownerId: string; reviewerId: string
  reviewerName: string; rating: number; comment: string; createdAt: number
}

export const APPROVAL_STATUSES = ['draft', 'pending', 'under_review', 'changes_requested', 'approved', 'rejected', 'hidden', 'archived']
export const PROPERTY_STATUSES = ['available', 'rented', 'sold', 'booked', 'occupied', 'inactive', 'maintenance']
/** Statuses in which an owner may edit a listing. */
export const OWNER_EDITABLE = ['approved', 'changes_requested', 'rejected', 'draft']

export const APPROVAL_LABEL: Record<string, string> = {
  draft: 'Draft', pending: 'Under review', under_review: 'Under review', changes_requested: 'Changes requested',
  approved: 'Live', rejected: 'Rejected', hidden: 'Hidden', archived: 'Archived',
}
export const ROLE_LABEL: Record<string, string> = { owner: 'Owner', bachelor: 'Tenant', admin: 'Administrator' }

export const PROPERTY_TYPES = ['Apartment', 'Independent House', 'PG', 'Hostel', 'Shared Room', 'Studio Apartment']
export const FURNISHING = ['Fully Furnished', 'Semi Furnished', 'Unfurnished']
export const BHK: [number, string][] = [[1, '1 BHK / 1 RK'], [2, '2 BHK'], [3, '3 BHK'], [4, '4 BHK'], [5, '5+ BHK']]
export const BATHROOMS = [1, 2, 3, 4]
export const BALCONY = ['None', '1', '2', '3+']
export const FLOORS = ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor', '5th Floor', '6th Floor', '7th Floor', '8th Floor', '9th Floor', '10th+ Floor']
export const TOTAL_FLOORS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10+']
export const PARKING = ['No Parking', 'Bike Parking', 'Car Parking', 'Bike + Car Parking']
export const TENANTS = ['Bachelor', 'Family', 'Both']
export const LEASE = ['1 Month', '3 Months', '6 Months', '11 Months', '1 Year', '2+ Years']

export const AMENITIES: [keyof Property, string][] = [
  ['wifiAvailable', 'Wi-Fi'], ['kitchenAvailable', 'Kitchen'], ['liftAvailable', 'Lift'], ['powerBackup', 'Power backup'],
  ['gatedSociety', 'Gated society'], ['electricityIncluded', 'Electricity included'], ['waterIncluded', 'Water included'],
  ['petFriendly', 'Pets allowed'], ['smokingAllowed', 'Smoking allowed'],
]

export const BLANK_PROPERTY: Property = {
  propertyId: '', ownerId: '', location: '', title: '', description: '', rent: 0, rooms: 0, bathrooms: 0,
  floorNo: '', furnishing: '', propertyType: '', balcony: '', totalFloors: '', parking: '', preferredTenant: '',
  leaseDuration: '', availableFrom: 0, securityDeposit: 0, maintenanceCharges: 0,
  electricityIncluded: false, waterIncluded: false, petFriendly: false, smokingAllowed: false, liftAvailable: false,
  gatedSociety: false, powerBackup: false, wifiAvailable: false, kitchenAvailable: false,
  imageUrls: [], approvalStatus: 'pending', propertyStatus: 'available', createdAt: 0, submittedAt: 0,
  adminComment: '', requestedChangeFields: [], previousApprovalStatus: '', reviewHistory: [], maxOccupants: 0,
}

export const isLive = (p: Property) => p.approvalStatus === 'approved' && p.propertyStatus === 'available'
