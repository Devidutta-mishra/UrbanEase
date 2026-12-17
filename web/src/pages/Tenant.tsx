import { Link } from 'react-router'
import { useAuth } from '../lib/auth'
import { canMove, moveRequest, setFavorite, useLive, useProfiles, watchAllProperties, watchFavorites, watchMyRequests } from '../lib/data'
import { date, rupees } from '../lib/format'
import { isLive, type Enquiry, type Property } from '../lib/types'
import PropertyCard from '../components/PropertyCard'
import { Badge, Contact, Empty, PageHead, Spinner, useAction } from '../components/ui'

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

export function MyRequests() {
  const { user } = useAuth()
  const { busy, run } = useAction()
  const reqs = useLive(watchMyRequests(user!.uid), [user!.uid], [] as Enquiry[])
  const all = useLive(watchAllProperties, [], [] as Property[])
  const byId = new Map(all.data.map((p) => [p.propertyId, p]))
  const owners = useProfiles(reqs.data.map((r) => r.ownerId))
  const rows = reqs.data.filter((r, i, a) => a.findIndex((x) => x.propertyId === r.propertyId) === i)

  return (
    <div className="page">
      <PageHead title="My requests" text="Track the properties you have requested and contact owners directly." />
      {reqs.loading ? <Spinner /> : rows.length ? (
        <div className="rows">
          {rows.map((r) => {
            const p = byId.get(r.propertyId)
            const o = owners[r.ownerId]
            return (
              <article className="row" key={r.requestId}>
                <Link to={`/homes/${r.propertyId}`} className="row-thumb">{p?.imageUrls[0] ? <img src={p.imageUrls[0]} alt="" /> : null}</Link>
                <div className="row-main">
                  <Link to={`/homes/${r.propertyId}`}><h3>{p?.title ?? 'Property no longer listed'}</h3></Link>
                  <p className="muted">{p ? `${p.location} · ${rupees(p.rent)} / month` : ''}</p>
                  <p className="muted small">Requested on {date(r.appliedAt)}</p>
                </div>
                <div className="row-contact"><Contact name={o?.displayName ?? '…'} phone={o?.phoneNumber} email={o?.email} avatar={o?.avatarUrl} /></div>
                <div className="row-actions">
                  <Badge status={r.status} kind="enquiry" />
                  {canMove('bachelor', r.status, 'cancelled') && (
                    <button className="btn secondary small" disabled={busy === r.requestId}
                      onClick={() => confirm('Cancel this request?') && run(r.requestId, () => moveRequest(r, 'bachelor', 'cancelled'), 'Your request has been cancelled.')}>Cancel</button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : <Empty title="You have not requested any properties yet" text="Open a property and select “Request this property” to contact its owner." action={<Link className="btn" to="/homes">Browse properties</Link>} />}
    </div>
  )
}
