import { useEffect, useState } from 'react'

export interface Home {
  propertyId: string
  title: string
  location: string
  rent: number
  rooms: number
  bathrooms: number
  furnishing: string
  propertyType: string
  imageUrls: string[]
}

export interface Filters { area: string; type: string; rooms: number; maxRent: number }
export const NO_FILTERS: Filters = { area: '', type: '', rooms: 0, maxRent: 0 }

export const matches = (h: Home, f: Filters) =>
  (!f.area || h.location === f.area) &&
  (!f.type || h.propertyType === f.type) &&
  (!f.rooms || h.rooms === f.rooms) &&
  (!f.maxRent || h.rent <= f.maxRent)

const s = (id: number, title: string, location: string, rent: number, rooms: number,
  bathrooms: number, furnishing: string, propertyType: string): Home =>
  ({ propertyId: `sample-${id}`, title, location, rent, rooms, bathrooms, furnishing, propertyType, imageUrls: [`/photos/h${id}.jpg`] })

const SAMPLES: Home[] = [
  s(1, 'Bright 1 BHK with balcony', 'Sample area', 9500, 1, 1, 'Semi Furnished', 'Apartment'),
  s(2, '2 BHK near the metro line', 'Sample area', 16000, 2, 2, 'Fully Furnished', 'Apartment'),
  s(3, 'Independent floor, private entry', 'Sample area', 12500, 2, 1, 'Unfurnished', 'Independent House'),
  s(4, 'Studio, ready to move in', 'Sample area', 11000, 1, 1, 'Fully Furnished', 'Studio Apartment'),
  s(5, 'Single room in a managed PG', 'Sample area', 7000, 1, 1, 'Fully Furnished', 'PG'),
  s(6, '3 BHK for flatmates', 'Sample area', 24000, 3, 2, 'Semi Furnished', 'Apartment'),
]

/**
 * Live approved homes from Firestore. Falls back to labelled samples while the
 * security rules do not allow logged-out visitors to read listings.
 */
export function useHomes() {
  const [state, setState] = useState({ homes: SAMPLES, live: false })

  useEffect(() => {
    let stop = () => {}
    let gone = false
    ;(async () => {
      if (!import.meta.env.VITE_FIREBASE_API_KEY) return
      const [{ db }, fs] = await Promise.all([import('./firebase'), import('firebase/firestore')])
      if (gone) return
      stop = fs.onSnapshot(
        fs.query(
          fs.collection(db, 'properties'),
          fs.where('approvalStatus', '==', 'approved'),
          fs.where('propertyStatus', '==', 'available'),
          fs.limit(24),
        ),
        (snap) => {
          if (snap.empty) return
          const homes = snap.docs.map((d) => {
            const x = d.data()
            return {
              propertyId: d.id, title: x.title ?? '', location: x.location ?? '', rent: x.rent ?? 0,
              rooms: x.rooms ?? 0, bathrooms: x.bathrooms ?? 0, furnishing: x.furnishing ?? '',
              propertyType: x.propertyType ?? '', imageUrls: x.imageUrls ?? [],
            } satisfies Home
          })
          setState({ homes, live: true })
        },
        () => {},
      )
    })()
    return () => { gone = true; stop() }
  }, [])

  return state
}
