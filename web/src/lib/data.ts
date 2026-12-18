import { useEffect, useState } from 'react'
import {
  arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, setDoc, updateDoc, where,
  type DocumentSnapshot, type Unsubscribe,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from './firebase'
import { compress } from './image'
import {
  APPROVAL_STATUSES, BLANK_PROPERTY, OWNER_EDITABLE, PROPERTY_STATUSES, UNLOCK_FEE,
  type Contact, type ListingInput, type Profile, type Property, type Review, type TenantDetails, type Unlock,
} from './types'

const properties = collection(db, 'properties')
const requests = collection(db, 'requests')

// ---------- mapping (legacy status handling mirrors the Android app) ----------

export function toProperty(d: DocumentSnapshot): Property | null {
  const x = d.data()
  if (!x) return null
  const approval = APPROVAL_STATUSES.includes(x.approvalStatus) ? x.approvalStatus
    : x.isApproved === true ? 'approved' : x.isApproved === false ? 'pending'
    : APPROVAL_STATUSES.includes(x.status) ? x.status : 'approved'
  const status = PROPERTY_STATUSES.includes(x.propertyStatus) ? x.propertyStatus
    : PROPERTY_STATUSES.includes(x.status) ? x.status : 'available'
  return { ...BLANK_PROPERTY, ...x, propertyId: d.id, approvalStatus: approval, propertyStatus: status } as Property
}

export function toProfile(d: DocumentSnapshot): Profile | null {
  const x = d.data()
  if (!x) return null
  return {
    uid: d.id, displayName: x.display_name ?? '', avatarUrl: x.avatar_url ?? '', role: x.role ?? '',
    phoneNumber: x.phone_number ?? '', email: x.email ?? '', suspended: !!x.suspended,
  }
}


// ---------- live subscriptions ----------

type Start<T> = (next: (v: T) => void, fail: (e: Error) => void) => Unsubscribe

/** Subscribes while mounted; `start` = null means "nothing to load". */
export function useLive<T>(start: Start<T> | null, deps: unknown[], initial: T) {
  const [s, set] = useState({ data: initial, loading: !!start, error: null as Error | null })
  useEffect(() => {
    if (!start) { set({ data: initial, loading: false, error: null }); return }
    set((p) => ({ ...p, loading: true }))
    return start((data) => set({ data, loading: false, error: null }), (error) => set({ data: initial, loading: false, error }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return s
}

const list = <T,>(map: (d: DocumentSnapshot) => T | null) => (snap: { docs: DocumentSnapshot[] }) =>
  snap.docs.map(map).filter(Boolean) as T[]

export const watchAllProperties: Start<Property[]> = (next, fail) =>
  onSnapshot(properties, (s) => next(list(toProperty)(s).sort((a, b) => b.createdAt - a.createdAt)), fail)

/** What visitors may read without logging in. */
export const watchPublicProperties: Start<Property[]> = (next, fail) =>
  onSnapshot(query(properties, where('approvalStatus', '==', 'approved'), where('propertyStatus', '==', 'available')),
    (s) => next(list(toProperty)(s).sort((a, b) => b.createdAt - a.createdAt)), fail)

export const watchProperty = (id: string): Start<Property | null> => (next, fail) =>
  onSnapshot(doc(properties, id), (d) => next(toProperty(d)), fail)

export const watchOwnerProperties = (uid: string): Start<Property[]> => (next, fail) =>
  onSnapshot(query(properties, where('ownerId', '==', uid)), (s) => next(list(toProperty)(s).sort((a, b) => b.createdAt - a.createdAt)), fail)

export const watchFavorites = (uid: string): Start<Set<string>> => (next, fail) =>
  onSnapshot(query(collection(db, 'favorites'), where('userId', '==', uid)), (s) => next(new Set(s.docs.map((d) => d.get('propertyId')))), fail)

export const watchReviews = (propertyId: string): Start<Review[]> => (next, fail) =>
  onSnapshot(query(collection(db, 'propertyReviews'), where('propertyId', '==', propertyId)),
    (s) => next(s.docs.map((d) => ({ ...(d.data() as Review), reviewId: d.id })).sort((a, b) => b.createdAt - a.createdAt)), fail)

// ---------- people ----------

const people = new Map<string, Promise<Profile | null>>()
export function getProfile(uid: string) {
  if (!people.has(uid)) people.set(uid, getDoc(doc(db, 'users', uid)).then(toProfile).catch(() => null))
  return people.get(uid)!
}
export function useProfiles(uids: string[]) {
  const key = [...new Set(uids)].sort().join()
  const [map, setMap] = useState<Record<string, Profile | null>>({})
  useEffect(() => {
    let live = true
    Promise.all(key.split(',').filter(Boolean).map(async (u) => [u, await getProfile(u)] as const))
      .then((rows) => live && setMap(Object.fromEntries(rows)))
    return () => { live = false }
  }, [key])
  return map
}

export async function updateMyProfile(uid: string, displayName: string, phoneNumber: string, avatar?: File) {
  const changes: Record<string, string> = { display_name: displayName.trim(), phone_number: phoneNumber.trim() }
  if (avatar) changes.avatar_url = await upload(`avatars/${uid}_${crypto.randomUUID()}.jpg`, avatar, 600)
  await updateDoc(doc(db, 'users', uid), changes)
  people.delete(uid)
}

// ---------- photos ----------

async function upload(path: string, file: File, max = 1600) {
  const r = ref(storage, path)
  await uploadBytes(r, await compress(file, max), { contentType: 'image/jpeg' })
  return getDownloadURL(r)
}
/** Uploads what it can. A failed upload never blocks saving the listing itself. */
export async function uploadListingPhotos(files: File[]) {
  const done = await Promise.allSettled(files.map((f) => upload(`images/${crypto.randomUUID()}.jpg`, f)))
  const urls = done.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  return { urls, failed: files.length - urls.length }
}

// ---------- listings (owner) ----------

const entry = (status: string, comment: string) =>
  ({ status, comment, requestedFields: [], actorRole: 'owner', createdAt: Date.now() })

export async function createListing(uid: string, input: ListingInput, photos: File[], contact: Contact) {
  const id = crypto.randomUUID()
  const { urls: imageUrls, failed } = await uploadListingPhotos(photos)
  const now = Date.now()
  const p: Property = {
    ...BLANK_PROPERTY, ...input, propertyId: id, ownerId: uid, imageUrls,
    approvalStatus: 'pending', propertyStatus: 'available', createdAt: now, submittedAt: now,
    reviewHistory: [entry('pending', 'Submitted for verification')],
  }
  await setDoc(doc(properties, id), p)
  await saveContact(id, uid, contact)
  return { id, failed }
}

const CONTENT_KEYS = Object.keys(BLANK_PROPERTY).filter((k) => ![
  'propertyId', 'ownerId', 'approvalStatus', 'propertyStatus', 'createdAt', 'submittedAt', 'adminComment',
  'requestedChangeFields', 'previousApprovalStatus', 'reviewHistory'].includes(k)) as (keyof Property)[]

/** Saves owner edits. Changing a live listing, or editing a returned one, sends it back for review. */
export async function updateListing(current: Property, input: ListingInput, keptUrls: string[], newPhotos: File[], contact: Contact, asAdmin = false) {
  if (!asAdmin && !OWNER_EDITABLE.includes(current.approvalStatus)) throw new Error('This listing is under review and cannot be edited right now.')
  const { urls, failed } = await uploadListingPhotos(newPhotos)
  const imageUrls = [...keptUrls, ...urls]
  const next = { ...current, ...input, imageUrls }
  const changed = CONTENT_KEYS.some((k) => JSON.stringify(next[k]) !== JSON.stringify(current[k]))
  const resubmit = (current.approvalStatus === 'approved' && changed) || ['changes_requested', 'rejected'].includes(current.approvalStatus)
  const content = Object.fromEntries(CONTENT_KEYS.map((k) => [k, next[k]]))
  if (asAdmin) {
    // An administrator's edit keeps the listing's status and is recorded in its history.
    await updateDoc(doc(properties, current.propertyId), { ...content,
      reviewHistory: arrayUnion({ status: current.approvalStatus, comment: 'Edited by administrator', requestedFields: [], actorRole: 'admin', createdAt: Date.now() }) })
    await saveContact(current.propertyId, current.ownerId, contact)
    return { resubmit: false, failed }
  }
  await updateDoc(doc(properties, current.propertyId), resubmit
    ? { ...content, approvalStatus: 'pending', adminComment: '', requestedChangeFields: [], submittedAt: Date.now(), reviewHistory: arrayUnion(entry('pending', 'Resubmitted for verification')) }
    : content)
  await saveContact(current.propertyId, current.ownerId, contact)
  return { resubmit, failed }
}

export async function submitForReview(p: Property) {
  if (!['draft', 'changes_requested', 'rejected'].includes(p.approvalStatus)) throw new Error('This listing cannot be submitted right now.')
  await updateDoc(doc(properties, p.propertyId), {
    approvalStatus: 'pending', adminComment: '', requestedChangeFields: [], submittedAt: Date.now(),
    reviewHistory: arrayUnion(entry('pending', 'Submitted for verification')),
  })
}

export async function setAvailability(p: Property, status: 'available' | 'rented' | 'sold') {
  if (p.approvalStatus !== 'approved') throw new Error('Availability can be changed once the listing is approved.')
  await updateDoc(doc(properties, p.propertyId), { propertyStatus: status })
}

export async function deleteListing(p: Property, uid: string) {
  const related = await getDocs(query(requests, where('propertyId', '==', p.propertyId), where('ownerId', '==', uid)))
  await Promise.all(related.docs.map((d) => deleteDoc(d.ref)))
  await deleteDoc(doc(properties, p.propertyId))
  await Promise.allSettled(p.imageUrls.map((u) => deleteObject(ref(storage, u))))
}

// ---------- tenant details, owner contact and unlocks ----------

export const watchTenantDetails = (uid: string): Start<TenantDetails | null> => (next, fail) =>
  onSnapshot(doc(db, 'tenantProfiles', uid), (d) => next((d.data() as TenantDetails) ?? null), fail)

export const saveTenantDetails = (d: TenantDetails) => setDoc(doc(db, 'tenantProfiles', d.uid), d)

export async function getContact(propertyId: string, ownerId: string): Promise<Contact> {
  const saved = await getDoc(doc(db, 'listingContacts', propertyId)).catch(() => null)
  if (saved?.exists()) return { name: saved.get('name'), phone: saved.get('phone') }
  // Listings created in the app have no separate contact, so use the owner's profile.
  const p = await getProfile(ownerId)
  return { name: p?.displayName ?? '', phone: p?.phoneNumber ?? '' }
}

const saveContact = (propertyId: string, ownerId: string, c: Contact) =>
  setDoc(doc(db, 'listingContacts', propertyId), { ownerId, name: c.name.trim(), phone: c.phone.trim() })

const unlocks = collection(db, 'unlocks')
const newest = (s: { docs: DocumentSnapshot[] }) => s.docs.map((d) => d.data() as Unlock).sort((a, b) => b.paidAt - a.paidAt)

export const watchUnlock = (uid: string, propertyId: string): Start<Unlock | null> => (next, fail) =>
  onSnapshot(doc(unlocks, `${propertyId}_${uid}`), (d) => next((d.data() as Unlock) ?? null), fail)
export const watchMyUnlocks = (uid: string): Start<Unlock[]> => (next, fail) =>
  onSnapshot(query(unlocks, where('tenantId', '==', uid)), (s) => next(newest(s)), fail)
export const watchOwnerUnlocks = (uid: string): Start<Unlock[]> => (next, fail) =>
  onSnapshot(query(unlocks, where('ownerId', '==', uid)), (s) => next(newest(s)), fail)

/** Records the (demo) payment. The tenant's details are copied so the owner keeps them permanently. */
export async function unlockProperty(p: Property, me: Profile, details: TenantDetails) {
  const id = `${p.propertyId}_${me.uid}`
  const record: Unlock = {
    unlockId: id, propertyId: p.propertyId, ownerId: p.ownerId, tenantId: me.uid, amount: UNLOCK_FEE, paymentStatus: 'demo', paidAt: Date.now(),
    tenant: { ...details, name: me.displayName, phone: me.phoneNumber, email: me.email },
    property: { title: p.title, location: p.location, rent: p.rent, image: p.imageUrls[0] ?? '' },
  }
  await setDoc(doc(unlocks, id), record)
}

// ---------- favourites & reviews ----------

export async function setFavorite(uid: string, propertyId: string, on: boolean) {
  const d = doc(db, 'favorites', `${uid}_${propertyId}`)
  if (on) await setDoc(d, { userId: uid, propertyId, createdAt: Date.now() })
  else await deleteDoc(d)
}

export async function saveReview(p: Property, me: Profile, rating: number, comment: string) {
  const id = `${p.propertyId}_${me.uid}`
  await setDoc(doc(db, 'propertyReviews', id), {
    reviewId: id, propertyId: p.propertyId, ownerId: p.ownerId, reviewerId: me.uid,
    reviewerName: me.displayName || 'Tenant', rating, comment: comment.trim(), createdAt: Date.now(),
  })
}

// ---------- admin ----------

export type Action = 'approve' | 'reject' | 'changes' | 'hide' | 'unhide' | 'archive'

export const allowed: Record<Action, (status: string) => boolean> = {
  approve: (s) => !['approved', 'hidden'].includes(s),
  reject: (s) => !['rejected', 'hidden'].includes(s),
  changes: (s) => ['pending', 'under_review', 'approved', 'rejected', 'draft'].includes(s),
  hide: (s) => s !== 'hidden' && s !== 'archived',
  unhide: (s) => s === 'hidden',
  archive: (s) => s !== 'archived',
}

/** Same fields the Android admin screen writes. */
export async function moderate(p: Property, action: Action, comment = '', fields: string[] = []) {
  if (!allowed[action](p.approvalStatus)) throw new Error('This action is not available for this listing.')
  const status = {
    approve: 'approved', reject: 'rejected', changes: 'changes_requested', hide: 'hidden', archive: 'archived',
    unhide: p.previousApprovalStatus || 'approved',
  }[action]
  const moderated = action === 'hide' || action === 'unhide'
  await updateDoc(doc(properties, p.propertyId), {
    approvalStatus: status,
    ...(action === 'hide' && { previousApprovalStatus: p.approvalStatus }),
    ...(action === 'unhide' && { previousApprovalStatus: '' }),
    ...(!moderated && { adminComment: comment, requestedChangeFields: fields }),
    reviewHistory: arrayUnion({ status, comment, requestedFields: fields, actorRole: 'admin', createdAt: Date.now() }),
  })
}

export const watchUsers: Start<Profile[]> = (next, fail) =>
  onSnapshot(collection(db, 'users'), (s) => next(list(toProfile)(s).sort((a, b) => a.displayName.localeCompare(b.displayName))), fail)

export const setSuspended = (uid: string, suspended: boolean) => updateDoc(doc(db, 'users', uid), { suspended })
