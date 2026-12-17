import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import Icon from './Icon'
import { APPROVAL_LABEL, ENQUIRY_LABEL, type EnquiryStatus } from '../lib/types'
import { errorText, initials } from '../lib/format'

export const Spinner = ({ label = 'Loading' }: { label?: string }) => (
  <div className="spinner" role="status"><span /><p>{label}…</p></div>
)

export const CardSkeletons = ({ n = 3 }: { n?: number }) => (
  <div className="grid" role="status" aria-label="Loading properties">
    {Array.from({ length: n }, (_, i) => <div className="skel" key={i}><i /><b /><span /></div>)}
  </div>
)

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="empty-box"><h3>{title}</h3>{text && <p>{text}</p>}{action}</div>
}

const TONE: Record<string, string> = {
  approved: 'good', confirmed: 'good', completed: 'good', available: 'good',
  pending: 'wait', under_review: 'wait', draft: 'wait', changes_requested: 'warn',
  rejected: 'bad', cancelled: 'muted', hidden: 'muted', archived: 'muted', rented: 'muted', sold: 'muted',
}
export function Badge({ status, kind = 'approval' }: { status: string; kind?: 'approval' | 'enquiry' | 'plain' }) {
  const label = kind === 'approval' ? APPROVAL_LABEL[status] : kind === 'enquiry' ? ENQUIRY_LABEL[status as EnquiryStatus] : status
  return <span className={`badge ${TONE[status] ?? 'muted'}`}>{label ?? status}</span>
}

export function Avatar({ name, url, size = 40 }: { name: string; url?: string; size?: number }) {
  return url
    ? <img className="avatar" src={url} alt="" style={{ width: size, height: size }} />
    : <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.36 }}>{initials(name)}</span>
}

export function PageHead({ title, text, back, action }: { title: string; text?: string; back?: string; action?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        {back && <Link className="back" to={back}><Icon name="back" size={16} /> Back</Link>}
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      {action}
    </div>
  )
}

export function Contact({ name, phone, email, avatar }: { name: string; phone?: string; email?: string; avatar?: string }) {
  return (
    <div className="contact">
      <Avatar name={name} url={avatar} />
      <div>
        <strong>{name || 'Not provided'}</strong>
        {phone ? <a href={`tel:${phone}`}><Icon name="phone" size={14} /> {phone}</a> : <span><Icon name="phone" size={14} /> Not provided</span>}
        {email ? <a href={`mailto:${email}`}><Icon name="mail" size={14} /> {email}</a> : null}
      </div>
    </div>
  )
}

// ---------- toasts ----------

type Toast = { id: number; text: string; tone: 'ok' | 'error' }
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random()
    setItems((t) => [...t, { id, text, tone }])
    setTimeout(() => setItems((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => <div key={t.id} className={`toast ${t.tone}`}><Icon name={t.tone === 'ok' ? 'check' : 'x'} size={16} /> {t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

/** Runs an async action with busy state and success/error toasts. */
export function useAction() {
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const run = useCallback(async (key: string, fn: () => Promise<unknown>, ok?: string) => {
    setBusy(key)
    try { await fn(); if (ok) toast(ok); return true }
    catch (e) { toast(errorText(e), 'error'); return false }
    finally { setBusy('') }
  }, [toast])
  return { busy, run }
}
