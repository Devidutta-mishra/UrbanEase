import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, browserSessionPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const env = import.meta.env

export const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
})

// Normal visitors stay logged in across tabs. Opening the site with ?tabs=1 gives that tab its own
// login (kept only for that tab), so admin, owner and student can be shown side by side in one browser.
const params = new URLSearchParams(location.search)
if (params.has('tabs')) sessionStorage.setItem('ue-tabs', params.get('tabs') === '0' ? '' : '1')
const ownLogin = !!sessionStorage.getItem('ue-tabs')

export const auth = initializeAuth(app, {
  persistence: ownLogin ? browserSessionPersistence : [indexedDBLocalPersistence, browserLocalPersistence],
})
export const ownLoginPerTab = ownLogin
export const db = getFirestore(app)
export const storage = getStorage(app)
// Fail quickly if Storage is unavailable instead of retrying for minutes.
storage.maxUploadRetryTime = 15000
