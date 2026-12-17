import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword,
  signOut, updateProfile, type User,
} from 'firebase/auth'
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { toProfile } from './data'
import type { Profile } from './types'

interface AuthState {
  user: User | null
  profile: Profile | null
  loading: boolean
  /** True until a new account's profile is confirmed by Firebase. */
  signingUp: boolean
  notice: string
  clearNotice: () => void
  logIn: (email: string, password: string) => Promise<Profile>
  signUp: (d: { name: string; phone: string; email: string; password: string; role: 'owner' | 'bachelor' }) => Promise<void>
  logOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
}

const Ctx = createContext<AuthState | null>(null)
const SUSPENDED = 'Your account has been suspended. Please contact support.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)
  const [notice, setNotice] = useState('')
  const [signingUp, setSigningUp] = useState(false)

  useEffect(() => onAuthStateChanged(auth, (u) => { setProfile(undefined); setUser(u) }), [])

  useEffect(() => {
    if (!user) { if (user === null) setProfile(null); return }
    return onSnapshot(doc(db, 'users', user.uid), (d) => {
      const p = toProfile(d)
      // A suspended profile is never published, so no page treats the user as signed in.
      if (p?.suspended) { setNotice(SUSPENDED); signOut(auth); return }
      setProfile(p)
    }, () => setProfile(null))
  }, [user?.uid])

  const value: AuthState = {
    user: user ?? null,
    profile: profile ?? null,
    loading: user === undefined || (!!user && profile === undefined),
    signingUp,
    notice,
    clearNotice: () => setNotice(''),
    async logIn(email, password) {
      const { user: u } = await signInWithEmailAndPassword(auth, email.trim(), password)
      const p = toProfile(await getDoc(doc(db, 'users', u.uid)))
      if (!p) { await signOut(auth); throw new Error('No profile was found for this account. Please contact support.') }
      if (p.suspended) { await signOut(auth); throw new Error(SUSPENDED) }
      return p
    },
    async signUp({ name, phone, email, password, role }) {
      setSigningUp(true)
      try {
        const { user: u } = await createUserWithEmailAndPassword(auth, email.trim(), password)
        try {
          await setDoc(doc(db, 'users', u.uid), {
            user_id: u.uid, display_name: name.trim(), avatar_url: '', role, phone_number: phone.trim(), email: email.trim(), suspended: false,
          })
          await updateProfile(u, { displayName: name.trim() })
        } catch (e) {
          // Never leave behind a login that has no profile.
          await u.delete().catch(() => signOut(auth))
          throw e
        }
      } finally {
        setSigningUp(false)
      }
    },
    logOut: () => signOut(auth),
    resetPassword: (email) => sendPasswordResetEmail(auth, email.trim()),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth must be used inside AuthProvider')
  return v
}
