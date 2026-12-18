import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../lib/auth'
import { getContact, setFavorite, useLive, watchAllProperties, watchFavorites, watchMyUnlocks } from '../lib/data'
import { date, rupees } from '../lib/format'
import { isLive, type Contact, type Property, type Unlock } from '../lib/types'
import PropertyCard from '../components/PropertyCard'
import { Thumb } from '../components/Cover'
import { Badge, Contact as ContactCard, Empty, PageHead, Spinner, useAction } from '../components/ui'

export function Saved() {
  const { user } = useAuth()
  const { run } = useAction()
  const all = useLive(watchAllProperties, [], [] as Property[])
  const favs = useLive(watchFavorites(user!.uid), [user!.uid], new Set<string>())
  const list = all.data.filter((p) => favs.data.has(p.propertyId))

  return (
    <div className="page">
      <PageHead title="Saved properties" text="Properties you have saved to review later." />
      {all.loading || favs.loading ? <Spinner /> : list.length ? (
        <div className="grid">
          {list.map((p) => (
            <PropertyCard key={p.propertyId} p={p} to={`/homes/${p.propertyId}`} saved
              onSave={() => run('fav', () => setFavorite(user!.uid, p.propertyId, false), 'Removed from saved properties')}
              corner={!isLive(p) ? <span className="unavailable">No longer available</span> : undefined} />
          ))}
        </div>
      ) : <Empty title="No saved properties yet" text="Select the heart on any property to save it here." action={<Link className="btn" to="/homes">Browse properties</Link>} />}
    </div>
  )
}

function PaidRow({ u }: { u: Unlock }) {
  const [owner, setOwner] = useState<Contact>()
  useEffect(() => { getContact(u.propertyId, u.ownerId).then(setOwner) }, [u.unlockId])
  return (
    <article className="row">
      <Link to={`/homes/${u.propertyId}`} className="row-thumb"><Thumb url={u.property.image} seed={u.propertyId} /></Link>
      <div className="row-main">
        <Link to={`/homes/${u.propertyId}`}><h3>{u.property.title}</h3></Link>
        <p className="muted">{u.property.location} · {rupees(u.property.rent)} / month</p>
        <p className="muted small">Paid {rupees(u.amount)} on {date(u.paidAt)}</p>
      </div>
      <div className="row-contact"><ContactCard name={owner?.name ?? '…'} phone={owner?.phone} /></div>
      <div className="row-actions"><Badge kind="plain" status="Unlocked" /><Link className="btn secondary small" to={`/unlocked/${u.propertyId}`}>View details</Link></div>
    </article>
  )
}

export function MyHomes() {
  const { user } = useAuth()
  const list = useLive(watchMyUnlocks(user!.uid), [user!.uid], [] as Unlock[])
  return (
    <div className="page">
      <PageHead title="My homes" text="Properties you have paid to view, with their owners’ contact details." action={<Link className="btn secondary" to="/tenant-details">My tenant details</Link>} />
      {list.loading ? <Spinner /> : list.data.length ? <div className="rows">{list.data.map((u) => <PaidRow key={u.unlockId} u={u} />)}</div>
        : <Empty title="No owner details unlocked yet" text="Open a property you like and pay ₹49 to see the owner’s name and number." action={<Link className="btn" to="/homes">Browse properties</Link>} />}
    </div>
  )
}
