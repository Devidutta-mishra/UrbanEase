import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useAuth } from '../lib/auth'
import { getContact, unlockProperty, useLive, watchProperty, watchTenantDetails, watchUnlock } from '../lib/data'
import { date, errorText, rupees } from '../lib/format'
import { isComplete, isLive, UNLOCK_FEE, type Contact } from '../lib/types'
import { Contact as ContactCard, Empty, Spinner, useToast } from '../components/ui'
import People from '../components/People'
import Icon from '../components/Icon'

const METHODS = ['UPI', 'Debit or credit card', 'Net banking']

export function Pay() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { user, profile } = useAuth()
  const prop = useLive(watchProperty(id), [id], null)
  const details = useLive(watchTenantDetails(user!.uid), [user!.uid], null)
  const done = useLive(watchUnlock(user!.uid, id), [user!.uid, id], null)
  const [method, setMethod] = useState(METHODS[0])
  const [busy, setBusy] = useState(false)
  const p = prop.data

  if (prop.loading || details.loading || done.loading) return <div className="page"><Spinner /></div>
  if (done.data) return <Navigate to={`/unlocked/${id}`} replace />
  if (!p || !isLive(p)) return <div className="page"><Empty title="This property is not available" action={<Link className="btn" to="/homes">Browse properties</Link>} /></div>
  if (!isComplete(details.data)) return <Navigate to={`/tenant-details?next=/pay/${id}`} replace />

  const people = details.data!.companions.length + 1
  if (p.maxOccupants && people > p.maxOccupants) {
    return <div className="page"><Empty title={`This property allows up to ${p.maxOccupants} ${p.maxOccupants === 1 ? 'person' : 'people'}`}
      text={`Your details list ${people} people. No payment has been taken.`} action={<Link className="btn" to={`/tenant-details?next=/pay/${id}`}>Update details</Link>} /></div>
  }

  const pay = async () => {
    setBusy(true)
    try {
      await new Promise((r) => setTimeout(r, 900))
      await unlockProperty(p, profile!, details.data!)
      nav(`/unlocked/${id}`, { replace: true })
    } catch (e) { toast(errorText(e), 'error'); setBusy(false) }
  }

  return (
    <div className="page narrow">
      <div className="panel checkout">
        <p className="label">Secure checkout · Demo mode</p>
        <h1>{rupees(UNLOCK_FEE)}</h1>
        <p className="muted">Owner name and contact number for <strong>{p.title}</strong>, {p.location}</p>
        <div className="methods" role="radiogroup" aria-label="Payment method">
          {METHODS.map((m) => <button key={m} role="radio" aria-checked={method === m} className={method === m ? 'on' : ''} onClick={() => setMethod(m)}>{m}</button>)}
        </div>
        <p className="note">This is a prototype. Razorpay is not connected yet and <strong>no money will be charged</strong>.</p>
        <button className="btn full" disabled={busy} onClick={pay}>{busy ? 'Confirming payment…' : `Pay ${rupees(UNLOCK_FEE)}`}</button>
        <Link className="back" to={`/homes/${id}`}>Cancel</Link>
      </div>
    </div>
  )
}

export function Unlocked() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const unlock = useLive(watchUnlock(user!.uid, id), [user!.uid, id], null)
  const u = unlock.data
  const [owner, setOwner] = useState<Contact>()
  useEffect(() => { if (u) getContact(u.propertyId, u.ownerId).then(setOwner) }, [u?.unlockId])

  if (unlock.loading) return <div className="page"><Spinner /></div>
  if (!u) return <Navigate to={`/homes/${id}`} replace />

  return (
    <div className="page narrow">
      <div className="success"><span><Icon name="check" size={28} /></span><h1>Payment confirmed</h1><p className="muted">{rupees(u.amount)} (demo) · {date(u.paidAt)}</p></div>
      <div className="panel">
        <p className="label">Owner details</p>
        {owner ? <><ContactCard name={owner.name} phone={owner.phone} />{owner.phone && <a className="btn full" href={`tel:${owner.phone}`}><Icon name="phone" size={16} /> Call the owner</a>}</> : <Spinner />}
      </div>
      <div className="panel">
        <p className="label">Property</p>
        <h3>{u.property.title}</h3>
        <p className="muted">{u.property.location} · {rupees(u.property.rent)} / month</p>
        <Link className="btn secondary" to={`/homes/${id}`}>View property</Link>
      </div>
      <div className="panel"><p className="label">Shared with the owner</p><People t={u.tenant} /></div>
      <div className="form-actions"><Link className="btn" to="/my-homes">Go to my homes</Link></div>
    </div>
  )
}
