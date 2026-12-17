// Prototype: tiffin and laundry providers are sample data; bookings stay in this browser only.
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../lib/auth'
import { rupees, date } from '../lib/format'
import { PageHead, useToast } from '../components/ui'
import Icon from '../components/Icon'

type Kind = 'tiffin' | 'laundry'
interface Provider { id: string; name: string; area: string; tag: string; hours: string; image: string; plans: [string, number, string][]; points: string[] }

const PROVIDERS: Record<Kind, Provider[]> = {
  tiffin: [
    { id: 't1', name: 'Annapurna Home Kitchen', area: 'Patia', tag: 'Vegetarian', hours: 'Lunch and dinner', image: '/photos/tiffin-1.jpg',
      plans: [['One meal a day', 2200, 'month'], ['Lunch and dinner', 3800, 'month'], ['Trial meal', 90, 'meal']], points: ['Roti, rice, dal and two curries', 'Sunday special', 'Free delivery within 3 km'] },
    { id: 't2', name: 'South Spice Tiffins', area: 'Chandrasekharpur', tag: 'South Indian', hours: 'Breakfast and lunch', image: '/photos/tiffin-2.jpg',
      plans: [['Breakfast plan', 1500, 'month'], ['Breakfast and lunch', 3200, 'month'], ['Trial meal', 60, 'meal']], points: ['Idli, dosa and upma rotation', 'Delivered by 8:30 am', 'Pause any day with a day’s notice'] },
    { id: 't3', name: 'Ghar Ka Khana Mess', area: 'Jaydev Vihar', tag: 'Veg and non-veg', hours: 'Lunch and dinner', image: '/photos/tiffin-3.jpg',
      plans: [['Vegetarian plan', 3500, 'month'], ['Non-veg three days a week', 4200, 'month'], ['Trial meal', 110, 'meal']], points: ['Home-style cooking', 'Weekly menu shared in advance', 'Steel tiffin boxes'] },
  ],
  laundry: [
    { id: 'l1', name: 'FreshFold Laundry', area: 'Patia', tag: 'Wash and fold', hours: 'Pickup 8 am to 8 pm', image: '/photos/laundry-1.jpg',
      plans: [['Wash and fold', 60, 'kg'], ['Wash and iron', 90, 'kg'], ['Student monthly (20 kg)', 999, 'month']], points: ['Delivery in 48 hours', 'Free pickup above ₹200'] },
    { id: 'l2', name: 'CleanCycle Express', area: 'Khandagiri', tag: 'Same-day service', hours: 'Pickup 7 am to 6 pm', image: '/photos/laundry-2.jpg',
      plans: [['Same-day wash and fold', 90, 'kg'], ['Dry cleaning', 150, 'item'], ['Monthly (30 kg)', 1499, 'month']], points: ['Drop before 10 am, collect by evening', 'Separate wash for each customer'] },
    { id: 'l3', name: 'Campus Washhouse', area: 'DLF Cyber City', tag: 'Budget', hours: 'Pickup on alternate days', image: '/photos/laundry-3.jpg',
      plans: [['Wash and fold', 45, 'kg'], ['Ironing only', 8, 'item'], ['Hostel group plan (50 kg)', 1999, 'month']], points: ['Ideal for shared flats', 'Pay the provider on delivery'] },
  ],
}

const COPY: Record<Kind, { title: string; text: string; noun: string }> = {
  tiffin: { title: 'Tiffin services', text: 'Home-cooked meal plans for students and working bachelors, delivered to your door.', noun: 'tiffin centre' },
  laundry: { title: 'Laundry services', text: 'Pickup and delivery laundry near your home, by the kilo or by the month.', noun: 'laundry' },
}

interface Booking { id: string; name: string; plan: string; price: number; unit: string; start: number }
const read = (key: string): Booking[] => { try { return JSON.parse(localStorage.getItem(key) ?? '[]') } catch { return [] } }
const today = () => new Date().toISOString().slice(0, 10)

function ProviderCard({ p, booked, onBook }: { p: Provider; booked: boolean; onBook: (plan: Provider['plans'][number], start: string) => void }) {
  const [open, setOpen] = useState(false)
  const [plan, setPlan] = useState(0)
  const [start, setStart] = useState(today())
  const cheapest = [...p.plans].sort((x, y) => x[1] - y[1])[0]
  return (
    <article className="card service">
      <div className="shot"><img src={p.image} alt="" loading="lazy" /><span className="tag">{p.tag}</span><span className="price">from {rupees(cheapest[1])}<small> / {cheapest[2]}</small></span></div>
      <h3>{p.name}</h3>
      <p className="where"><Icon name="pin" size={14} /> {p.area} · {p.hours}</p>
      <ul className="points-list">{p.points.map((x) => <li key={x}><Icon name="check" size={14} /> {x}</li>)}</ul>
      {open ? (
        <form className="book" onSubmit={(e) => { e.preventDefault(); onBook(p.plans[plan], start); setOpen(false) }}>
          <label className="input"><span>Plan</span><select value={plan} onChange={(e) => setPlan(Number(e.target.value))}>{p.plans.map(([n, price, unit], i) => <option key={n} value={i}>{n} · {rupees(price)}/{unit}</option>)}</select></label>
          <label className="input"><span>Start date</span><input type="date" min={today()} required value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <div className="row-actions"><button className="btn small">Confirm booking</button><button type="button" className="btn secondary small" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      ) : <div className="book"><button className={booked ? 'btn secondary full' : 'btn full'} onClick={() => setOpen(true)}>{booked ? 'Booked · change plan' : 'Book'}</button></div>}
    </article>
  )
}

function ListYourService({ kind, close }: { kind: Kind; close: () => void }) {
  const toast = useToast()
  const submit = (e: FormEvent) => { e.preventDefault(); close(); toast('Thank you. Our team will verify your details and contact you. (Prototype: not saved yet.)') }
  return (
    <form className="panel listing-service" onSubmit={submit}>
      <h2>List your {COPY[kind].noun}</h2>
      <div className="form-grid">
        <label className="input"><span>Business name *</span><input required maxLength={80} /></label>
        <label className="input"><span>Your name *</span><input required maxLength={80} /></label>
        <label className="input"><span>Mobile number *</span><input required type="tel" pattern="[6-9][0-9]{9}" title="10-digit mobile number" /></label>
        <label className="input"><span>Area and city *</span><input required maxLength={120} /></label>
        <label className="input span2"><span>Plans and prices *</span><textarea required rows={3} maxLength={500} /></label>
      </div>
      <div className="form-actions"><button type="button" className="btn secondary" onClick={close}>Cancel</button><button className="btn">Submit</button></div>
    </form>
  )
}

export default function Services({ kind }: { kind: Kind }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const nav = useNavigate()
  const toast = useToast()
  const key = `ue-bookings-${kind}-${user?.uid ?? 'guest'}`
  const [, setVersion] = useState(0)
  const [listing, setListing] = useState(false)
  const bookings = user ? read(key) : []
  const save = (b: Booking[]) => { localStorage.setItem(key, JSON.stringify(b)); setVersion((v) => v + 1) }

  return (
    <div className="page">
      <PageHead title={COPY[kind].title} text={COPY[kind].text}
        action={<button className="btn secondary" onClick={() => setListing(!listing)}><Icon name="plus" size={16} /> List your {COPY[kind].noun}</button>} />
      <p className="note">Preview: the providers below are sample listings. Booking is a demonstration and no payment is taken.</p>
      {listing && <ListYourService kind={kind} close={() => setListing(false)} />}
      {bookings.length > 0 && (
        <section className="panel bookings">
          <p className="label">Your bookings</p>
          <ul className="mini-list">{bookings.map((b) => (
            <li key={b.id}><strong>{b.name}</strong><small>{b.plan} · {rupees(b.price)}/{b.unit} · from {date(b.start)}</small>
              <button className="btn secondary small" onClick={() => { save(bookings.filter((x) => x.id !== b.id)); toast('Booking cancelled.') }}>Cancel</button></li>
          ))}</ul>
        </section>
      )}
      <div className="grid">
        {PROVIDERS[kind].map((p) => (
          <ProviderCard key={p.id} p={p} booked={bookings.some((b) => b.id === p.id)}
            onBook={([plan, price, unit], start) => {
              if (!user) return nav(`/login?next=${pathname}`)
              save([...bookings.filter((b) => b.id !== p.id), { id: p.id, name: p.name, plan, price, unit, start: new Date(start).getTime() }])
              toast(`Booking confirmed with ${p.name}.`)
            }} />
        ))}
      </div>
      {!user && <p className="muted small signin-hint"><Link className="link" to={`/login?next=${pathname}`}>Log in</Link> to book a service.</p>}
    </div>
  )
}
