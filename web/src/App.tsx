import { useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router'
import { AuthProvider, useAuth } from './lib/auth'
import { startSmoothScroll, ScrollTrigger, toTop } from './lib/motion'
import { Footer, Nav } from './components/Chrome'
import { Empty, Spinner, ToastProvider } from './components/ui'
import Home from './pages/Home'
import Browse from './pages/Browse'
import PropertyPage from './pages/PropertyPage'
import { Login, Reset, Signup } from './pages/Auth'
import Account from './pages/Account'
import { MyRequests, Saved } from './pages/Tenant'
import Dashboard from './pages/owner/Dashboard'
import ListingForm from './pages/owner/ListingForm'
import OwnerRequests from './pages/owner/Requests'
import { Approvals, Users } from './pages/Admin'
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

function Routing() {
  const { pathname, hash } = useLocation()
  useEffect(() => { if (!hash) toTop(); requestAnimationFrame(() => ScrollTrigger.refresh()) }, [pathname, hash])
  const bare = ['/login', '/signup', '/reset'].includes(pathname)
  return (
    <>
      {!bare && <Nav />}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/homes" element={<Browse />} />
          <Route path="/homes/:id" element={<Guard><PropertyPage /></Guard>} />
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
          <Route path="/reset" element={<Reset />} />
          <Route path="/account" element={<Guard><Account /></Guard>} />
          <Route path="/saved" element={<Guard role="bachelor"><Saved /></Guard>} />
          <Route path="/requests" element={<Guard role="bachelor"><MyRequests /></Guard>} />
          <Route path="/owner" element={<Guard role="owner"><Dashboard /></Guard>} />
          <Route path="/owner/new" element={<Guard role="owner"><ListingForm /></Guard>} />
          <Route path="/owner/edit/:id" element={<Guard role="owner"><ListingForm /></Guard>} />
          <Route path="/owner/requests" element={<Guard role="owner"><OwnerRequests /></Guard>} />
          <Route path="/admin" element={<Guard role="admin"><Approvals /></Guard>} />
          <Route path="/admin/users" element={<Guard role="admin"><Users /></Guard>} />
          <Route path="*" element={<div className="page"><Empty title="Page not found" text="The page you are looking for does not exist." /></div>} />
        </Routes>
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
          <Routing />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
