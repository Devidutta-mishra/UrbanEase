import { Link } from 'react-router'
import { useAuth } from '../../lib/auth'
import { deleteListing, setAvailability, submitForReview, useLive, watchOwnerProperties, watchOwnerUnlocks } from '../../lib/data'
import { date, rupees } from '../../lib/format'
import { OWNER_EDITABLE, type Property, type Unlock } from '../../lib/types'
import { Thumb } from '../../components/Cover'
import CountUp from '../../components/CountUp'
import { Badge, Empty, PageHead, Spinner, useAction } from '../../components/ui'
import Icon from '../../components/Icon'

const NOTE: Record<string, string> = {
  draft: 'Submit this listing when you are ready for review.',
  pending: 'Our team is reviewing this listing. Editing is paused until the review is complete.',
  under_review: 'Our team is reviewing this listing. Editing is paused until the review is complete.',
  changes_requested: 'Please update the listing as requested. Saving your edits resubmits it for review.',
  rejected: 'This listing was not approved. You may edit and resubmit it.',
  hidden: 'This listing has been hidden by our team and is not visible to tenants.',
  archived: 'This listing has been archived.',
}

export default function Dashboard() {
  const { user, profile } = useAuth()
  const { busy, run } = useAction()
  const props = useLive(watchOwnerProperties(user!.uid), [user!.uid], [] as Property[])
  const reqs = useLive(watchOwnerUnlocks(user!.uid), [user!.uid], [] as Unlock[])
  const list = props.data
  const stats = [
    ['Total listings', list.length], ['Live', list.filter((p) => p.approvalStatus === 'approved').length],
    ['Under review', list.filter((p) => ['pending', 'under_review'].includes(p.approvalStatus)).length],
    ['Interested tenants', reqs.data.length],
  ] as const

  return (
    <div className="page">
      <PageHead title={`Welcome, ${profile?.displayName.split(' ')[0] || 'Owner'}`} text="Manage your listings and see who is interested."
        action={<Link className="btn" to="/owner/new"><Icon name="plus" size={16} /> Add a listing</Link>} />
      <div className="stats">
        {stats.map(([k, v]) => <div className="stat" key={k}><span>{k}</span><strong><CountUp n={v} /></strong></div>)}
      </div>
      {stats[3][1] > 0 && <Link to="/owner/tenants" className="note link-note">{stats[3][1]} tenant{stats[3][1] > 1 ? 's have' : ' has'} viewed your contact details. <Icon name="arrow" size={14} /></Link>}

      <h2 className="sub">Your listings</h2>
      {props.loading ? <Spinner /> : list.length ? (
        <div className="rows">
          {list.map((p) => (
            <article className="row" key={p.propertyId}>
              <Link to={`/homes/${p.propertyId}`} className="row-thumb"><Thumb url={p.imageUrls[0]} seed={p.propertyId} /></Link>
              <div className="row-main">
                <div className="row-title"><Link to={`/homes/${p.propertyId}`}><h3>{p.title || 'Untitled listing'}</h3></Link><Badge status={p.approvalStatus} /></div>
                <p className="muted">{p.location} · {rupees(p.rent)} / month · Added {date(p.createdAt)}</p>
                {NOTE[p.approvalStatus] && <p className="small muted">{NOTE[p.approvalStatus]}</p>}
                {p.adminComment && ['changes_requested', 'rejected'].includes(p.approvalStatus) && (
                  <p className="admin-note"><strong>Reviewer note:</strong> {p.adminComment}{p.requestedChangeFields.length ? ` (${p.requestedChangeFields.join(', ')})` : ''}</p>
                )}
              </div>
              <div className="row-actions">
                {p.approvalStatus === 'approved' && (
                  <label className="mini-select"><span>Availability</span>
                    <select value={p.propertyStatus} disabled={busy === `a${p.propertyId}`}
                      onChange={(e) => run(`a${p.propertyId}`, () => setAvailability(p, e.target.value as 'available'), 'Availability updated.')}>
                      {!['available', 'rented', 'sold'].includes(p.propertyStatus) && <option value={p.propertyStatus}>{p.propertyStatus}</option>}
                      <option value="available">Available</option><option value="rented">Rented</option><option value="sold">Sold</option>
                    </select>
                  </label>
                )}
                {['draft', 'changes_requested', 'rejected'].includes(p.approvalStatus) && (
                  <button className="btn small" disabled={busy === `s${p.propertyId}`} onClick={() => run(`s${p.propertyId}`, () => submitForReview(p), 'Submitted for review.')}>Submit for review</button>
                )}
                {OWNER_EDITABLE.includes(p.approvalStatus) && <Link className="btn secondary small" to={`/owner/edit/${p.propertyId}`}><Icon name="edit" size={15} /> Edit</Link>}
                <button className="btn danger small" disabled={busy === `d${p.propertyId}`}
                  onClick={() => confirm(`Delete “${p.title}”? Tenants who already paid keep their record. This cannot be undone.`) && run(`d${p.propertyId}`, () => deleteListing(p, user!.uid), 'Listing deleted.')}>
                  <Icon name="trash" size={15} /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : <Empty title="You have no listings yet" text="Add your first property. It will be published after a quick review." action={<Link className="btn" to="/owner/new">Add a listing</Link>} />}
    </div>
  )
}
