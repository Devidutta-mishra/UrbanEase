import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../lib/auth'
import { getContact, saveReview, setFavorite, useLive, watchFavorites, watchProperty, watchReviews, watchUnlock } from '../lib/data'
import { date, rupees } from '../lib/format'
import { AMENITIES, isLive, UNLOCK_FEE, type Contact as OwnerContact, type Property, type Review } from '../lib/types'
import { Badge, Contact, Empty, Spinner, useAction } from '../components/ui'
import Icon from '../components/Icon'
import Moderation, { History } from '../components/Moderation'
import Cover from '../components/Cover'

function Gallery({ p }: { p: Property }) {
  const urls = p.imageUrls
  const [i, setI] = useState(0)
  const [full, setFull] = useState(false)
  const step = (d: number) => setI((i + d + urls.length) % urls.length)
  return (
    <>
      <div className="gallery">
        <div className="g-stage">
          {urls.length
            ? <button className="g-main" onClick={() => setFull(true)} aria-label="Open photo"><img key={urls[i]} src={urls[i]} alt={p.title} /></button>
            : <div className="g-main"><Cover seed={p.propertyId} /><span className="cover-note glass">Photos coming soon</span></div>}
          <div className="g-top"><span className="chip glass"><Icon name="check" size={13} /> Verified listing</span><span className="chip glass">{p.propertyType || 'Property'}</span></div>
          {urls.length > 1 && <button className="g-count glass" onClick={() => setFull(true)}><Icon name="grid" size={14} /> {urls.length} photos</button>}
          <div className="g-bottom glass"><div><strong>{rupees(p.rent)}</strong><small> / month</small></div><span><Icon name="pin" size={15} /> {p.location}</span></div>
        </div>
        {urls.length > 1 && (
          <div className="g-thumbs">
            {urls.map((u, n) => <button key={u} className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Photo ${n + 1}`}><img src={u} alt="" /></button>)}
          </div>
        )}
      </div>
      {full && (
        <div className="lightbox" role="dialog" aria-label="Photos" onClick={() => setFull(false)} onKeyDown={(e) => { if (e.key === 'Escape') setFull(false); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }} tabIndex={-1} ref={(el) => el?.focus()}>
          <img src={urls[i]} alt={p.title} onClick={(e) => e.stopPropagation()} />
          {urls.length > 1 && <>
            <button className="lb-prev" onClick={(e) => { e.stopPropagation(); step(-1) }} aria-label="Previous"><Icon name="back" /></button>
            <button className="lb-next" onClick={(e) => { e.stopPropagation(); step(1) }} aria-label="Next"><Icon name="arrow" /></button>
          </>}
          <button className="lb-close" aria-label="Close"><Icon name="x" /></button>
          <span className="lb-count">{i + 1} / {urls.length}</span>
        </div>
      )}
    </>
  )
}

const Stars = ({ n, size = 16 }: { n: number; size?: number }) => (
  <span className="stars" aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((k) => <Icon key={k} name="star" size={size} filled={k <= Math.round(n)} />)}</span>
)

function ReviewForm({ mine, onSave, busy }: { mine?: Review; onSave: (r: number, c: string) => void; busy: boolean }) {
  const [rating, setRating] = useState(mine?.rating ?? 0)
  const [comment, setComment] = useState(mine?.comment ?? '')
  return (
    <form className="review-form" onSubmit={(e) => { e.preventDefault(); if (rating) onSave(rating, comment) }}>
      <p className="label">{mine ? 'Update your review' : 'Write a review'}</p>
      <div className="star-pick" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((k) => (
          <button type="button" role="radio" aria-checked={rating === k} key={k} onClick={() => setRating(k)} aria-label={`${k} stars`}>
            <Icon name="star" size={24} filled={k <= rating} />
          </button>
        ))}
      </div>
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="Share your experience (optional)" rows={3} />
      <button className="btn" disabled={!rating || busy}>{busy ? 'Saving…' : mine ? 'Update review' : 'Submit review'}</button>
    </form>
  )
}

export default function PropertyPage() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const { user, profile, loading } = useAuth()
  const { busy, run } = useAction()
  const prop = useLive(watchProperty(id), [id, user?.uid], null)
  const p = prop.data
  const tenant = profile?.role === 'bachelor'
  const mine = useLive(tenant ? watchUnlock(user!.uid, id) : null, [user?.uid, tenant, id], null)
  const reviews = useLive(user ? watchReviews(id) : null, [user?.uid, id], [] as Review[])
  const favs = useLive(user ? watchFavorites(user.uid) : null, [user?.uid], new Set<string>())
  const unlocked = !!mine.data
  const showContact = !!p && !!user && (unlocked || user.uid === p.ownerId || profile?.role === 'admin')
  const [owner, setOwner] = useState<OwnerContact>()
  useEffect(() => { if (showContact) getContact(id, p!.ownerId).then(setOwner); else setOwner(undefined) }, [showContact, id, p?.ownerId])

  if (loading || prop.loading) return <div className="page"><Spinner label="Loading property" /></div>
  if (!p) return <div className="page"><Empty title="Property not found" text="It may have been removed by the owner." action={<Link className="btn" to="/homes">Browse properties</Link>} /></div>

  const isOwner = user?.uid === p.ownerId
  const visible = p.approvalStatus === 'approved' || isOwner || profile?.role === 'admin' || unlocked
  if (!visible) return <div className="page"><Empty title="This property is not available" text="It is not currently published." action={<Link className="btn" to="/homes">Browse properties</Link>} /></div>

  const canPay = !isOwner && profile?.role !== 'admin' && profile?.role !== 'owner' && isLive(p) && !unlocked
  const avg = reviews.data.length ? reviews.data.reduce((s, r) => s + r.rating, 0) / reviews.data.length : 0
  const myReview = reviews.data.find((r) => r.reviewerId === user?.uid)
  const saved = favs.data.has(p.propertyId)

  const details: [string, string][] = ([
    ['Floor', p.floorNo], ['Total floors', p.totalFloors], ['Balcony', p.balcony], ['Parking', p.parking],
    ['Preferred tenant', p.preferredTenant], ['Lease duration', p.leaseDuration], ['Available from', p.availableFrom ? date(p.availableFrom) : ''],
  ] as [string, string][]).filter(([, v]) => v)
  const amenities = AMENITIES.filter(([k]) => p[k])

  return (
    <div className="page detail">
      <button className="back" onClick={() => (history.length > 1 ? nav(-1) : nav('/homes'))}><Icon name="back" size={16} /> Back</button>
      <Gallery p={p} />

      <div className="detail-grid">
        <div>
          <div className="detail-title">
            <div>
              <p className="kicker">{p.propertyType || 'Property'}</p>
              <h1>{p.title}</h1>
              <p className="where"><Icon name="pin" size={16} /> {p.location}</p>
            </div>
            {profile?.role === 'bachelor' && !isOwner && (
              <button className={saved ? 'btn secondary on' : 'btn secondary'} onClick={() => run('fav', () => setFavorite(user!.uid, p.propertyId, !saved), saved ? 'Removed from saved properties' : 'Saved to your list')}>
                <Icon name="heart" size={16} filled={saved} /> {saved ? 'Saved' : 'Save'}
              </button>
            )}
          </div>
          <ul className="keyfacts">
            <li className="glass"><Icon name="bed" size={22} /><strong>{p.rooms || '—'}</strong><span>Bedrooms</span></li>
            <li className="glass"><Icon name="bath" size={22} /><strong>{p.bathrooms || '—'}</strong><span>Bathrooms</span></li>
            <li className="glass"><Icon name="home" size={22} /><strong>{p.furnishing || '—'}</strong><span>Furnishing</span></li>
            <li className="glass"><Icon name="user" size={22} /><strong>{p.maxOccupants || '—'}</strong><span>People allowed</span></li>
          </ul>
          {reviews.data.length > 0 && <p className="rating-line"><Stars n={avg} /> {avg.toFixed(1)} · {reviews.data.length} review{reviews.data.length > 1 ? 's' : ''}</p>}

          <section className="block"><h2>Overview</h2>
            <dl className="facts">{details.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </section>
          {amenities.length > 0 && <section className="block"><h2>Amenities</h2>
            <ul className="amenities">{amenities.map(([k, l]) => <li key={k} className="glass"><Icon name="check" size={16} /> {l}</li>)}</ul></section>}
          {p.description && <section className="block"><h2>About this property</h2><p className="prose">{p.description}</p></section>}

          <section className="block"><h2>Reviews</h2>
            {reviews.data.length ? (
              <ul className="reviews">{reviews.data.map((r) => (
                <li key={r.reviewId}><div className="r-head"><strong>{r.reviewerName}</strong><Stars n={r.rating} size={14} /><small>{date(r.createdAt)}</small></div>{r.comment && <p>{r.comment}</p>}</li>
              ))}</ul>
            ) : <div className="empty-reviews"><Stars n={0} size={22} /><p className="muted">{user ? 'No reviews yet. Tenants who pay to view this property can review it.' : 'Log in to read reviews.'}</p></div>}
            {unlocked && profile && !isOwner && (
              <ReviewForm key={myReview?.reviewId ?? 'new'} mine={myReview} busy={busy === 'review'}
                onSave={(r, c) => run('review', () => saveReview(p, profile, r, c), 'Thank you. Your review has been saved.')} />
            )}
          </section>
        </div>

        <aside className="side">
          {profile?.role === 'admin' && <div className="panel"><p className="label">Moderation</p><p className="status-line">Status: <Badge status={p.approvalStatus} /></p><Moderation p={p} onDeleted={() => nav('/admin')} /></div>}
          <div className="panel">
            <p className="rent">{rupees(p.rent)}<small> / month</small></p>
            <dl className="costs">
              <div><dt>Security deposit</dt><dd>{p.securityDeposit ? rupees(p.securityDeposit) : '—'}</dd></div>
              <div><dt>Maintenance</dt><dd>{p.maintenanceCharges ? `${rupees(p.maintenanceCharges)} / month` : '—'}</dd></div>
            </dl>

            {isOwner ? (
              <div className="owner-note"><p>This is your listing.</p><Badge status={p.approvalStatus} /> <Link className="btn secondary" to="/owner">Manage listing</Link></div>
            ) : unlocked ? (
              <Link className="btn full" to={`/unlocked/${p.propertyId}`}>View your paid details</Link>
            ) : canPay ? (
              <>
                <Link className="btn full" to={`/pay/${p.propertyId}`}>Pay ₹{UNLOCK_FEE} to see owner details</Link>
                <ul className="trust-list">
                  <li><Icon name="check" size={15} /> Verified listing</li>
                  <li><Icon name="check" size={15} /> One-time fee, no brokerage</li>
                  <li><Icon name="check" size={15} /> Saved in My homes for good</li>
                </ul>
              </>
            ) : <p className="muted">{profile?.role === 'owner' ? 'Owner details can be viewed from a tenant account.' : 'This property is not available right now.'}</p>}
          </div>

          <div className="panel">
            <p className="label">Owner</p>
            {showContact
              ? <Contact name={owner?.name ?? '…'} phone={owner?.phone} />
              : <div className="locked-contact">
                  <div className="blur-lines" aria-hidden><i /><i /></div>
                  <span className="lock"><Icon name="shield" size={16} /></span>
                  <p className="muted small">Name and contact number are shown after payment.</p>
                </div>}
          </div>
          {(isOwner || profile?.role === 'admin') && <div className="panel"><p className="label">Review history</p><History p={p} /></div>}
        </aside>
      </div>

      {(canPay || unlocked) && (
        <div className="buybar">
          <p><strong>{rupees(p.rent)}</strong><small> / month</small></p>
          {unlocked ? <Link className="btn secondary" to={`/unlocked/${p.propertyId}`}>Owner details</Link>
            : <Link className="btn" to={`/pay/${p.propertyId}`}>Pay ₹{UNLOCK_FEE}</Link>}
        </div>
      )}
    </div>
  )
}
