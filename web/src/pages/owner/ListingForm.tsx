import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAuth } from '../../lib/auth'
import { createListing, updateListing, useLive, watchProperty } from '../../lib/data'
import {
  AMENITIES, BALCONY, BATHROOMS, BHK, BLANK_PROPERTY, FLOORS, FURNISHING, LEASE, OWNER_EDITABLE, PARKING,
  PROPERTY_TYPES, TENANTS, TOTAL_FLOORS, type ListingInput,
} from '../../lib/types'
import { Empty, PageHead, Spinner, useAction } from '../../components/ui'
import Icon from '../../components/Icon'

const MAX_PHOTOS = 10
type Form = Record<string, string | boolean>

const toForm = (p: typeof BLANK_PROPERTY): Form => {
  const at = p.location.lastIndexOf(',')
  return {
    ...Object.fromEntries(AMENITIES.map(([k]) => [k, !!p[k]])),
    title: p.title, description: p.description, propertyType: p.propertyType,
    locality: at > 0 ? p.location.slice(0, at).trim() : p.location, city: at > 0 ? p.location.slice(at + 1).trim() : '',
    rent: p.rent ? String(p.rent) : '', securityDeposit: p.securityDeposit ? String(p.securityDeposit) : '', maintenanceCharges: p.maintenanceCharges ? String(p.maintenanceCharges) : '',
    rooms: p.rooms ? String(p.rooms) : '', bathrooms: p.bathrooms ? String(p.bathrooms) : '', furnishing: p.furnishing,
    floorNo: p.floorNo, totalFloors: p.totalFloors, balcony: p.balcony, parking: p.parking, preferredTenant: p.preferredTenant, leaseDuration: p.leaseDuration,
    availableFrom: p.availableFrom ? new Date(p.availableFrom).toISOString().slice(0, 10) : '',
  }
}

const toInput = (f: Form): ListingInput => {
  const s = (k: string) => String(f[k] ?? '').trim()
  const n = (k: string) => Math.max(0, Math.round(Number(s(k)) || 0))
  return {
    ...(Object.fromEntries(AMENITIES.map(([k]) => [k, !!f[k]])) as Pick<ListingInput, 'wifiAvailable'>),
    title: s('title'), description: s('description'), propertyType: s('propertyType'), location: [s('locality'), s('city')].filter(Boolean).join(', '),
    rent: n('rent'), securityDeposit: n('securityDeposit'), maintenanceCharges: n('maintenanceCharges'), rooms: n('rooms'), bathrooms: n('bathrooms'),
    furnishing: s('furnishing'), floorNo: s('floorNo'), totalFloors: s('totalFloors'), balcony: s('balcony'), parking: s('parking'),
    preferredTenant: s('preferredTenant'), leaseDuration: s('leaseDuration'), availableFrom: s('availableFrom') ? new Date(s('availableFrom')).getTime() : 0,
  } as ListingInput
}

const REQUIRED: [string, string][] = [['title', 'Title'], ['propertyType', 'Property type'], ['locality', 'Locality'], ['city', 'City'], ['rent', 'Monthly rent'],
  ['rooms', 'Bedrooms'], ['bathrooms', 'Bathrooms'], ['furnishing', 'Furnishing'], ['availableFrom', 'Available from'], ['description', 'Description']]

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return <section className="panel form-section"><div><h2>{title}</h2>{text && <p className="muted">{text}</p>}</div><div className="form-grid">{children}</div></section>
}

export default function ListingForm() {
  const { id } = useParams()
  const editing = !!id
  const nav = useNavigate()
  const { user } = useAuth()
  const { busy, run } = useAction()
  const existing = useLive(id ? watchProperty(id) : null, [id], null)
  const [f, setF] = useState<Form>(toForm(BLANK_PROPERTY))
  const [kept, setKept] = useState<string[]>([])
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(!editing)

  useEffect(() => {
    if (editing && existing.data && !loaded) { setF(toForm(existing.data)); setKept(existing.data.imageUrls); setLoaded(true) }
  }, [existing.data, editing, loaded])

  if (editing && (existing.loading || !loaded) && !existing.error) {
    if (!existing.loading && !existing.data) return <div className="page"><Empty title="Listing not found" /></div>
    return <div className="page"><Spinner /></div>
  }
  if (editing && existing.data && (existing.data.ownerId !== user!.uid || !OWNER_EDITABLE.includes(existing.data.approvalStatus))) {
    return <div className="page"><Empty title="This listing cannot be edited right now" text="Listings under review are locked until the review is complete." /></div>
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const text = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    <label className="input"><span>{label}{REQUIRED.some(([r]) => r === k) && ' *'}</span><input value={String(f[k] ?? '')} onChange={set(k)} {...props} /></label>
  const pick = (k: string, label: string, options: (string | [string | number, string])[]) => (
    <label className="input"><span>{label}{REQUIRED.some(([r]) => r === k) && ' *'}</span>
      <select value={String(f[k] ?? '')} onChange={set(k)}>
        <option value="">Select</option>
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option> })}
      </select>
    </label>
  )
  const total = kept.length + files.length
  const previews = files.map((file) => ({ file, url: URL.createObjectURL(file) }))

  const submit = (e: FormEvent) => {
    e.preventDefault(); setError('')
    const missing = REQUIRED.filter(([k]) => !String(f[k] ?? '').trim()).map(([, l]) => l)
    if (missing.length) return setError(`Please complete: ${missing.join(', ')}.`)
    if (Number(f.rent) <= 0) return setError('Monthly rent must be greater than zero.')
    if (!total) return setError('Please add at least one photograph.')
    const input = toInput(f)
    run('save', async () => {
      if (editing) {
        const resubmitted = await updateListing(existing.data!, input, kept, files)
        nav('/owner', { state: resubmitted })
      } else {
        await createListing(user!.uid, input, files)
        nav('/owner')
      }
    }, editing ? 'Listing updated.' : 'Listing submitted for review.')
  }

  return (
    <div className="page narrow-wide">
      <PageHead back="/owner" title={editing ? 'Edit listing' : 'Add a listing'}
        text={editing ? 'Changes to a live listing are reviewed again before they are published.' : 'Your listing will be published once our team has reviewed it.'} />
      <form className="listing-form" onSubmit={submit} noValidate>
        <Section title="Basic details" text="A clear title and description help tenants decide quickly.">
          <div className="span2">{text('title', 'Title', { maxLength: 120, placeholder: 'e.g. Furnished 2 BHK near the metro station' })}</div>
          {pick('propertyType', 'Property type', PROPERTY_TYPES)}
          {pick('preferredTenant', 'Preferred tenant', TENANTS)}
          <label className="input span2"><span>Description *</span><textarea rows={5} maxLength={2000} value={String(f.description)} onChange={set('description')} placeholder="Describe the property, the neighbourhood and anything a tenant should know." /></label>
        </Section>
        <Section title="Location">
          {text('locality', 'Locality', { placeholder: 'e.g. Patia' })}
          {text('city', 'City', { placeholder: 'e.g. Bhubaneswar' })}
        </Section>
        <Section title="Rent and availability">
          {text('rent', 'Monthly rent (₹)', { inputMode: 'numeric', type: 'number', min: 1 })}
          {text('securityDeposit', 'Security deposit (₹)', { inputMode: 'numeric', type: 'number', min: 0 })}
          {text('maintenanceCharges', 'Maintenance per month (₹)', { inputMode: 'numeric', type: 'number', min: 0 })}
          {text('availableFrom', 'Available from', { type: 'date' })}
          {pick('leaseDuration', 'Lease duration', LEASE)}
        </Section>
        <Section title="Property details">
          {pick('rooms', 'Bedrooms', BHK)}
          {pick('bathrooms', 'Bathrooms', BATHROOMS.map((n) => [n, n === 4 ? '4+' : String(n)] as [number, string]))}
          {pick('furnishing', 'Furnishing', FURNISHING)}
          {pick('floorNo', 'Floor', FLOORS)}
          {pick('totalFloors', 'Total floors', TOTAL_FLOORS)}
          {pick('balcony', 'Balconies', BALCONY)}
          {pick('parking', 'Parking', PARKING)}
        </Section>
        <Section title="Amenities" text="Select everything that is included.">
          <div className="span2 checks">
            {AMENITIES.map(([k, l]) => (
              <label key={k} className={f[k] ? 'check on' : 'check'}>
                <input type="checkbox" checked={!!f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} /><Icon name="check" size={15} /> {l}
              </label>
            ))}
          </div>
        </Section>
        <Section title="Photographs" text={`Add up to ${MAX_PHOTOS} photos. The first photo is used as the cover.`}>
          <div className="span2 photos">
            {kept.map((u, i) => (
              <figure key={u}><img src={u} alt="" />{i === 0 && <figcaption>Cover</figcaption>}
                <button type="button" onClick={() => setKept(kept.filter((x) => x !== u))} aria-label="Remove photo"><Icon name="x" size={14} /></button></figure>
            ))}
            {previews.map(({ file, url }, i) => (
              <figure key={url}><img src={url} alt="" />{kept.length + i === 0 && <figcaption>Cover</figcaption>}
                <button type="button" onClick={() => setFiles(files.filter((x) => x !== file))} aria-label="Remove photo"><Icon name="x" size={14} /></button></figure>
            ))}
            {total < MAX_PHOTOS && (
              <label className="add-photo"><Icon name="upload" /><span>Add photos</span>
                <input type="file" accept="image/*" multiple hidden onChange={(e) => { setFiles([...files, ...Array.from(e.target.files ?? [])].slice(0, MAX_PHOTOS - kept.length)); e.target.value = '' }} />
              </label>
            )}
          </div>
        </Section>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn secondary" onClick={() => nav('/owner')}>Cancel</button>
          <button className="btn" disabled={busy === 'save'}>{busy === 'save' ? 'Saving… (uploading photos)' : editing ? 'Save changes' : 'Submit for review'}</button>
        </div>
      </form>
    </div>
  )
}
