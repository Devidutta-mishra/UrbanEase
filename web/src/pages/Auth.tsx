import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../lib/auth'
import { errorText } from '../lib/format'
import Icon from '../components/Icon'
import { Logo } from '../components/Chrome'

const home = (role: string) => (role === 'owner' ? '/owner' : role === 'admin' ? '/admin' : '/homes')

function Shell({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="auth">
      <img className="auth-bg" src="/photos/hero-1-sm.jpg" srcSet="/photos/hero-1-sm.jpg 900w, /photos/hero-1.jpg 2000w" sizes="100vw" alt="" />
      <div className="auth-card">
        <Link to="/" className="auth-logo"><Logo /></Link>
        <h1>{title}</h1>
        <p className="muted">{text}</p>
        {children}
      </div>
    </div>
  )
}

function Input({ label, ...rest }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="input"><span>{label}</span><input {...rest} /></label>
}

export function Login() {
  const { logIn, notice, clearNotice } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(notice)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(''); clearNotice()
    try { const p = await logIn(email, password); nav(params.get('next') || home(p.role), { replace: true }) }
    catch (err) { setError(errorText(err)) } finally { setBusy(false) }
  }
  return (
    <Shell title="Welcome back" text="Log in to view verified properties and manage your account.">
      <form onSubmit={submit} className="form">
        <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Link className="link right" to="/reset">Forgot password?</Link>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="switch-line">New to UrbanEazz? <Link to={`/signup${params.get('next') ? `?next=${params.get('next')}` : ''}`}>Create an account</Link></p>
    </Shell>
  )
}

export function Signup() {
  const { signUp } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [role, setRole] = useState<'owner' | 'bachelor'>(params.get('role') === 'owner' ? 'owner' : 'bachelor')
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError('')
    if (f.name.trim().length < 2) return setError('Please enter your full name.')
    if (!/^\+?[0-9][0-9 -]{6,18}$/.test(f.phone.trim())) return setError('Please enter a valid phone number.')
    if (f.password.length < 6) return setError('Please choose a password of at least 6 characters.')
    if (f.password !== f.confirm) return setError('The passwords do not match.')
    setBusy(true)
    try { await signUp({ ...f, role }); nav(params.get('next') || (role === 'owner' ? '/owner' : '/homes'), { replace: true }) }
    catch (err) { setError(errorText(err)) } finally { setBusy(false) }
  }
  return (
    <Shell title="Create your account" text="Join UrbanEazz to rent or list verified properties.">
      <div className="role-pick" role="radiogroup" aria-label="Account type">
        {([['bachelor', 'I am looking for a home', 'search'], ['owner', 'I want to list a property', 'home']] as const).map(([r, label, icon]) => (
          <button key={r} type="button" role="radio" aria-checked={role === r} className={role === r ? 'on' : ''} onClick={() => setRole(r)}>
            <Icon name={icon} /> <span><strong>{r === 'owner' ? 'Owner' : 'Tenant'}</strong><small>{label}</small></span>
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="form">
        <Input label="Full name" autoComplete="name" required value={f.name} onChange={set('name')} />
        <Input label="Phone number" type="tel" autoComplete="tel" required value={f.phone} onChange={set('phone')} placeholder="+91" />
        <Input label="Email" type="email" autoComplete="email" required value={f.email} onChange={set('email')} />
        <div className="two">
          <Input label="Password" type="password" autoComplete="new-password" required value={f.password} onChange={set('password')} />
          <Input label="Confirm password" type="password" autoComplete="new-password" required value={f.confirm} onChange={set('confirm')} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="switch-line">Already have an account? <Link to="/login">Log in</Link></p>
    </Shell>
  )
}

export function Reset() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [error, setError] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setState('busy'); setError('')
    try { await resetPassword(email); setState('sent') } catch (err) { setError(errorText(err)); setState('idle') }
  }
  return (
    <Shell title="Reset your password" text="Enter your account email and we will send you a link to set a new password.">
      {state === 'sent' ? (
        <p className="form-ok">If an account exists for {email}, a reset link has been sent. Please check your inbox.</p>
      ) : (
        <form onSubmit={submit} className="form">
          <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn full" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <p className="switch-line"><Link to="/login">Back to log in</Link></p>
    </Shell>
  )
}
