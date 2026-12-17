import { BLANK_PROPERTY, type Property } from './types'

const s = (n: number, title: string, rent: number, rooms: number, bathrooms: number, furnishing: string, propertyType: string): Property => ({
  ...BLANK_PROPERTY, propertyId: `sample-${n}`, title, location: 'Sample area', rent, rooms, bathrooms, furnishing, propertyType,
  imageUrls: [`/photos/h${n}.jpg`], approvalStatus: 'approved', createdAt: n,
})

/** Shown to visitors who are not logged in, because listings are only readable after login. */
export const SAMPLES: Property[] = [
  s(1, 'Bright 1 BHK with balcony', 9500, 1, 1, 'Semi Furnished', 'Apartment'),
  s(2, '2 BHK near the metro line', 16000, 2, 2, 'Fully Furnished', 'Apartment'),
  s(3, 'Independent floor, private entry', 12500, 2, 1, 'Unfurnished', 'Independent House'),
  s(4, 'Studio, ready to move in', 11000, 1, 1, 'Fully Furnished', 'Studio Apartment'),
  s(5, 'Single room in a managed PG', 7000, 1, 1, 'Fully Furnished', 'PG'),
  s(6, '3 BHK for flatmates', 24000, 3, 2, 'Semi Furnished', 'Apartment'),
]
