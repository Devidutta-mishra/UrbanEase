import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../lib/auth'
import { setFavorite, useLive, watchAllProperties, watchFavorites } from '../lib/data'
import { BHK, FURNISHING, PROPERTY_TYPES, isLive, type Property } from '../lib/types'
import PropertyCard from '../components/PropertyCard'
import { Empty, PageHead, Spinner, useToast } from '../components/ui'
import { errorText } from '../lib/format'

/** Live, approved listings from Firestore. The rules allow reading only after login. */
export function useFeed() {
  const { user, profile } = useAuth()
  const toast = useToast()
  const all = useLive(user ? watchAllProperties : null, [user?.uid], [] as Property[])
  const favs = useLive(user ? watchFavorites(user.uid) : null, [user?.uid], new Set<string>())
  const homes = all.data.filter(isLive)
  const toggle = profile?.role === 'bachelor'
    ? (id: string) => setFavorite(user!.uid, id, !favs.data.has(id))
        .then(() => toast(favs.data.has(id) ? 'Removed from saved properties' : 'Saved to your list'))
        .catch((e) => toast(errorText(e), 'error'))
    : undefined
  return { homes, all: all.data, live: !!user, loading: all.loading, error: all.error, saved: favs.data, toggle }
}

const SORTS: Record<string, (a: Property, b: Property) => number> = {
  new: (a, b) => b.createdAt - a.createdAt, low: (a, b) => a.rent - b.rent, high: (a, b) => b.rent - a.rent,
}

export default function Browse() {
  const [params, setParams] = useSearchParams()
  const { homes, live, loading, error, saved, toggle } = useFeed()
  const get = (k: string) => params.get(k) ?? ''
  const set = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }) }

  const q = get('q').trim().toLowerCase(), type = get('type'), rooms = +get('rooms'), max = +get('max'), furn = get('furn'), sort = get('sort') || 'new'
  const shown = useMemo(() => homes
    .filter((p) => !q || `${p.title} ${p.location}`.toLowerCase().includes(q))
    .filter((p) => !type || p.propertyType === type)
    .filter((p) => !rooms || (rooms >= 5 ? p.rooms >= 5 : p.rooms === rooms))
    .filter((p) => !max || p.rent <= max)
    .filter((p) => !furn || p.furnishing === furn)
    .sort(SORTS[sort] ?? SORTS.new), [homes, q, type, rooms, max, furn, sort])

  return (
    <div className="page">
      <PageHead title="Browse properties" text="Every property shown here has been reviewed by our team." />
      <div className="filters">
        <label className="field wide"><span>Search</span><input value={get('q')} onChange={(e) => set('q', e.target.value)} placeholder="Locality, city or title" /></label>
        <label className="field"><span>Property type</span>
          <select value={type} onChange={(e) => set('type', e.target.value)}><option value="">All types</option>{PROPERTY_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="field"><span>Bedrooms</span>
          <select value={rooms || ''} onChange={(e) => set('rooms', e.target.value)}><option value="">Any</option>{BHK.map(([n, l]) => <option key={n} value={n}>{l}</option>)}</select></label>
        <label className="field"><span>Monthly budget</span>
          <select value={max || ''} onChange={(e) => set('max', e.target.value)}><option value="">No limit</option>{[8000, 12000, 18000, 25000, 40000].map((n) => <option key={n} value={n}>Up to ₹{n.toLocaleString('en-IN')}</option>)}</select></label>
        <label className="field"><span>Furnishing</span>
          <select value={furn} onChange={(e) => set('furn', e.target.value)}><option value="">Any</option>{FURNISHING.map((f) => <option key={f}>{f}</option>)}</select></label>
        <label className="field"><span>Sort by</span>
          <select value={sort} onChange={(e) => set('sort', e.target.value)}><option value="new">Newest first</option><option value="low">Rent: low to high</option><option value="high">Rent: high to low</option></select></label>
      </div>
      <div className="results-bar">
        <p>{live ? `${shown.length} ${shown.length === 1 ? 'property' : 'properties'} found` : ''}</p>
        {[...params.keys()].some((k) => k !== 'sort') && <button className="link" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}
      </div>
      {error && <p className="note error">Listings could not be loaded: {errorText(error)}</p>}
      {!live ? <Empty title="Log in to view properties" text="Verified listings are available to registered users."
        action={<div className="cta-actions"><Link className="btn" to="/login?next=/homes">Log in</Link><Link className="btn secondary" to="/signup">Create account</Link></div>} />
      : loading ? <Spinner label="Loading properties" /> : shown.length ? (
        <div className="grid">
          {shown.map((p) => (
            <PropertyCard key={p.propertyId} p={p} to={`/homes/${p.propertyId}`}
              saved={saved.has(p.propertyId)} onSave={toggle && (() => toggle(p.propertyId))} />
          ))}
        </div>
      ) : <Empty title="No properties match your search" text="Try removing a filter or increasing your budget." />}
    </div>
  )
}
