import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../lib/auth'
import { ROLE_LABEL } from '../lib/types'
import { goTo } from '../lib/motion'
import { Avatar, useToast } from './ui'
import Icon from './Icon'

export const Logo = () => <span className="logo"><span className="mark"><Icon name="home" size={16} /></span>UrbanEase</span>

/** Scrolls to a home-page section, navigating home first when needed. */
export function useSection() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  return (id: string) => (pathname === '/' ? goTo(`#${id}`) : nav(`/#${id}`))
}

/** "List a property" works for everyone: owners go to the form, others are guided. */
export function useListProperty() {
  const { user, profile } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  return () => {
    if (!user) nav('/signup?role=owner')
    else if (profile?.role === 'owner') nav('/owner/new')
    else toast('Listing a property requires an owner account. Please sign up as an owner.', 'error')
  }
}

export function Nav() {
  const { user, profile, logOut } = useAuth()
  const section = useSection()
  const listProperty = useListProperty()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [raised, setRaised] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLElement>(null)

  useEffect(() => { setOpen(false); setMenu(false) }, [pathname])
  useEffect(() => {
    const on = () => {
      setRaised(scrollY > 8)
      if (bar.current) bar.current.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`
    }
    const away = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false) }
    addEventListener('scroll', on, { passive: true }); addEventListener('click', away)
    return () => { removeEventListener('scroll', on); removeEventListener('click', away) }
  }, [])

  const role = profile?.role
  // Leave the page first, so a protected page does not redirect to login.
  const out = () => { nav('/'); logOut() }

  return (
    <nav className={`nav${raised ? ' raised' : ''}${open ? ' open' : ''}`}>
      <i className="progress" ref={bar as React.RefObject<HTMLElement & HTMLUnknownElement>} aria-hidden />
      <Link to="/" aria-label="UrbanEase home"><Logo /></Link>
      <div className="links">
        <NavLink to="/homes">Browse homes</NavLink>
        <NavLink to="/connect">UBConnect <span className="new">New</span></NavLink>
        <NavLink to="/tiffin">Tiffin</NavLink>
        <NavLink to="/laundry">Laundry</NavLink>
        {role === 'owner' && <><NavLink to="/owner" end>My listings</NavLink><NavLink to="/owner/tenants">Tenants</NavLink></>}
        {role === 'admin' && <><NavLink to="/admin" end>Approvals</NavLink><NavLink to="/admin/users">Users</NavLink></>}
        {role === 'bachelor' && <><NavLink to="/saved">Saved</NavLink><NavLink to="/my-homes">My homes</NavLink></>}
        {!user && <button onClick={() => section('how')}>How it works</button>}
        <button onClick={() => section('faq')}>FAQ</button>
        <div className="m-only">
          {!user && <><Link className="btn secondary full" to="/login">Log in</Link><Link className="btn secondary full" to="/signup">Create account</Link></>}
          {role !== 'bachelor' && role !== 'admin' && <button className="btn full" onClick={listProperty}><Icon name="plus" size={16} /> List a property</button>}
        </div>
      </div>
      <div className="nav-actions">
        {!user && <Link className="ghost" to="/login">Log in</Link>}
        {role !== 'bachelor' && role !== 'admin' && <button className="btn small" onClick={listProperty}><Icon name="plus" size={16} /> List a property</button>}
        {user && (
          <div className="account" ref={menuRef}>
            <button className="account-btn" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Account menu">
              <Avatar name={profile?.displayName || user.email || ''} url={profile?.avatarUrl} size={36} />
            </button>
            {menu && (
              <div className="dropdown">
                <div className="who"><strong>{profile?.displayName || 'Your account'}</strong><small>{ROLE_LABEL[role ?? ''] ?? ''} · {user.email}</small></div>
                <Link to="/account"><Icon name="user" size={16} /> Profile</Link>
                {role === 'bachelor' && <Link to="/tenant-details"><Icon name="shield" size={16} /> Tenant details</Link>}
                <button onClick={out}><Icon name="logout" size={16} /> Log out</button>
              </div>
            )}
          </div>
        )}
        <button className="burger" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu"><Icon name={open ? 'x' : 'menu'} /></button>
      </div>
    </nav>
  )
}

export function Footer() {
  const { user, logOut } = useAuth()
  const nav = useNavigate()
  const section = useSection()
  const listProperty = useListProperty()
  return (
    <footer>
      <div className="foot-top">
        <div><Logo /><p>Verified rental properties, listed directly by owners.</p></div>
        <div><h4>Tenants</h4><Link to="/homes">Browse homes</Link><Link to="/connect">UBConnect roommates</Link><Link to="/tiffin">Tiffin services</Link><Link to="/laundry">Laundry services</Link><button onClick={() => section('how')}>How it works</button><button onClick={() => section('faq')}>FAQ</button></div>
        <div><h4>Owners</h4><button onClick={listProperty}>List a property</button><button onClick={() => section('owners')}>Why list with us</button></div>
        <div><h4>Account</h4>{user ? <><Link to="/account">Profile</Link><button onClick={() => { nav('/'); logOut() }}>Log out</button></> : <><Link to="/login">Log in</Link><Link to="/signup">Create account</Link></>}<a href="/credits.txt" target="_blank" rel="noreferrer">Photo credits</a></div>
      </div>
      <p className="copy">© {new Date().getFullYear()} UrbanEase. All rights reserved.</p>
    </footer>
  )
}
