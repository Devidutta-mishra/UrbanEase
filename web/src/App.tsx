import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router'
import { AuthProvider, useAuth } from './lib/auth'
import { startSmoothScroll, ScrollTrigger, toTop } from './lib/motion'
import { Footer, Nav } from './components/Chrome'
import { Empty, Spinner, ToastProvider, useToast } from './components/ui'
import Reveal from './components/Reveal'
import Home from './pages/Home'
import Browse from './pages/Browse'
const PropertyPage = lazy(() => import('./pages/PropertyPage'))
const Login = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Login })))
const Signup = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Signup })))
const Reset = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Reset })))
const Account = lazy(() => import('./pages/Account'))
const Saved = lazy(() => import('./pages/Tenant').then((m) => ({ default: m.Saved })))
const MyHomes = lazy(() => import('./pages/Tenant').then((m) => ({ default: m.MyHomes })))
const Pay = lazy(() => import('./pages/Pay').then((m) => ({ default: m.Pay })))
const Unlocked = lazy(() => import('./pages/Pay').then((m) => ({ default: m.Unlocked })))
const Connect = lazy(() => import('./pages/Connect'))
const Services = lazy(() => import('./pages/Services'))
const TenantDetails = lazy(() => import('./pages/TenantDetails'))
const Dashboard = lazy(() => import('./pages/owner/Dashboard'))
const ListingForm = lazy(() => import('./pages/owner/ListingForm'))
const Tenants = lazy(() => import('./pages/owner/Tenants'))
const Approvals = lazy(() => import('./pages/Admin').then((m) => ({ default: m.Approvals })))
const Users = lazy(() => import('./pages/Admin').then((m) => ({ default: m.Users })))
import type { Role } from './lib/types'

function Guard({ role, children }: { role?: Role; children: ReactNode }) {
  const { user, profile, loading } = useAuth()
  const { pathname } = useLocation()
  if (loading) return <div className="page"><Spinner /></div>
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />
  if (role && profile?.role !== role) {
    return <div className="page"><Empty title="This page is not available for your account"
      text={role === 'owner' ? 'It is for property owners.' : role === 'admin' ? 'It is for administrators.' : 'It is for tenants.'} /></div>
  }
  return <>{children}</>
}

/** Sends signed-in users on to where they were going, or to their own area. */
function GuestOnly({ children }: { children: ReactNode }) {
  const { user, profile, loading, signingUp } = useAuth()
  const [params] = useSearchParams()
  if (loading && !user) return <div className="page"><Spinner /></div>
  if (user && profile?.role && !signingUp) {
    const home = profile.role === 'owner' ? '/owner' : profile.role === 'bachelor' ? '/homes' : '/admin'
    return <Navigate to={params.get('next') || home} replace />
  }
  // The form stays mounted while the profile loads, so sign-in can finish.
  return <>{children}</>
}

const TITLES: Record<string, string> = {
  '/homes': 'Browse properties', '/connect': 'UBConnect', '/tiffin': 'Tiffin services', '/laundry': 'Laundry services', '/login': 'Log in', '/signup': 'Create account', '/reset': 'Reset password', '/account': 'Your profile',
  '/saved': 'Saved properties', '/my-homes': 'My homes', '/tenant-details': 'Tenant details', '/owner': 'My listings', '/owner/new': 'Add a listing', '/admin/edit': 'Edit listing', '/owner/tenants': 'Interested tenants',
  '/admin': 'Approvals', '/admin/users': 'Users',
}

/** Tells a user why they were signed out, on whichever page they are. */
function Notice() {
  const { notice } = useAuth()
  const toast = useToast()
  const { pathname } = useLocation()
  // The login form shows the message itself.
  useEffect(() => { if (notice && pathname !== '/login') toast(notice, 'error') }, [notice, toast])
  return null
}

function Routing() {
  const { pathname, hash } = useLocation()
  useEffect(() => { if (!hash) toTop(); requestAnimationFrame(() => ScrollTrigger.refresh()) }, [pathname, hash])
  useEffect(() => {
    const t = TITLES[pathname] ?? (pathname.startsWith('/homes/') ? 'Property' : (pathname.startsWith('/owner/edit') || pathname.startsWith('/admin/edit')) ? 'Edit listing' : '')
    document.title = t ? `${t} · UrbanEazz` : 'UrbanEazz · Verified rental homes'
  }, [pathname])
  const bare = ['/login', '/signup', '/reset'].includes(pathname)
  return (
    <>
      <div className="ambient" aria-hidden><i /><i /><i /></div>
      <Reveal />
      {!bare && <Nav />}
      <main key={pathname} className="enter">
        <Suspense fallback={<div className="page"><Spinner /></div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/homes" element={<Browse />} />
          <Route path="/connect" element={<Connect />} />
          <Route path="/tiffin" element={<Services key="tiffin" kind="tiffin" />} />
          <Route path="/laundry" element={<Services key="laundry" kind="laundry" />} />
          <Route path="/homes/:id" element={<PropertyPage />} />
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
          <Route path="/reset" element={<Reset />} />
          <Route path="/account" element={<Guard><Account /></Guard>} />
          <Route path="/saved" element={<Guard role="bachelor"><Saved /></Guard>} />
          <Route path="/my-homes" element={<Guard role="bachelor"><MyHomes /></Guard>} />
          <Route path="/tenant-details" element={<Guard role="bachelor"><TenantDetails /></Guard>} />
          <Route path="/pay/:id" element={<Guard role="bachelor"><Pay /></Guard>} />
          <Route path="/unlocked/:id" element={<Guard role="bachelor"><Unlocked /></Guard>} />
          <Route path="/owner" element={<Guard role="owner"><Dashboard /></Guard>} />
          <Route path="/owner/new" element={<Guard role="owner"><ListingForm /></Guard>} />
          <Route path="/owner/edit/:id" element={<Guard role="owner"><ListingForm /></Guard>} />
          <Route path="/admin/edit/:id" element={<Guard role="admin"><ListingForm /></Guard>} />
          <Route path="/owner/tenants" element={<Guard role="owner"><Tenants /></Guard>} />
          <Route path="/admin" element={<Guard role="admin"><Approvals /></Guard>} />
          <Route path="/admin/users" element={<Guard role="admin"><Users /></Guard>} />
          <Route path="*" element={<div className="page"><Empty title="Page not found" text="The page you are looking for does not exist." /></div>} />
        </Routes>
        </Suspense>
      </main>
      {!bare && <Footer />}
    </>
  )
}

export default function App() {
  useEffect(startSmoothScroll, [])
  useEffect(() => { document.fonts.ready.then(() => ScrollTrigger.refresh()) }, [])
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Notice />
          <Routing />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
