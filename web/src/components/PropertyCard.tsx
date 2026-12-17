import { Link } from 'react-router'
import Icon from './Icon'
import { rupees } from '../lib/format'
import type { Property } from '../lib/types'
import type { ReactNode } from 'react'

export default function PropertyCard({ p, to, saved, onSave, corner }: {
  p: Property; to: string; saved?: boolean; onSave?: () => void; corner?: ReactNode
}) {
  return (
    <article className="card">
      <Link to={to} className="card-link">
        <div className="shot">
          {p.imageUrls[0] ? <img src={p.imageUrls[0]} alt={p.title} loading="lazy" /> : <div className="nophoto"><Icon name="home" size={36} /></div>}
          <span className="tag">{p.propertyType || 'Property'}</span>
          <span className="price">{rupees(p.rent)}<small> / month</small></span>
        </div>
        <h3>{p.title || 'Untitled listing'}</h3>
        <p className="where"><Icon name="pin" size={14} /> {p.location || 'Location not set'}</p>
        <p className="meta">
          <span><Icon name="bed" size={15} /> {p.rooms} bed</span>
          <span><Icon name="bath" size={15} /> {p.bathrooms} bath</span>
          {p.furnishing && <span>{p.furnishing}</span>}
        </p>
      </Link>
      {onSave && (
        <button className={saved ? 'fav on' : 'fav'} onClick={onSave} aria-pressed={saved} aria-label={saved ? 'Remove from saved' : 'Save property'}>
          <Icon name="heart" size={18} filled={saved} />
        </button>
      )}
      {corner}
    </article>
  )
}
