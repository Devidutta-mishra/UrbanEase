// UBConnect preview: roommate matching with sample profiles. Nothing is saved to the database.
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../lib/auth'
import { rupees } from '../lib/format'
import { PageHead, useToast } from '../components/ui'
import Icon from '../components/Icon'

type Food = 'Veg' | 'Non-veg' | 'Either'
type Sleep = 'Early riser' | 'Night owl' | 'Flexible'
interface Mate {
  id: string; name: string; age: number; kind: 'Student' | 'Working'; place: string; area: string; lat: number; lng: number
  budget: number; food: Food; sleep: Sleep; smoke: boolean; lookingFor: string; moveIn: string; languages: string; bio: string
}

const AREAS: Record<string, [number, number]> = {
  Patia: [20.354, 85.819], 'KIIT Square': [20.355, 85.826], Chandrasekharpur: [20.321, 85.818], Infocity: [20.343, 85.808],
  'Jaydev Vihar': [20.300, 85.823], 'Saheed Nagar': [20.287, 85.843], Nayapalli: [20.290, 85.810], Khandagiri: [20.258, 85.779],
}

const m = (id: string, name: string, age: number, kind: Mate['kind'], place: string, area: string, budget: number, food: Food, sleep: Sleep,
  lookingFor: string, moveIn: string, languages: string, bio: string, nudge = 0): Mate =>
  ({ id, name, age, kind, place, area, lat: AREAS[area][0] + nudge, lng: AREAS[area][1] - nudge, budget, food, sleep, smoke: false, lookingFor, moveIn, languages, bio })

const MATES: Mate[] = [
  m('a', 'Aditya Rao', 21, 'Student', 'KIIT University', 'KIIT Square', 7000, 'Non-veg', 'Night owl', 'Shared 2 BHK', 'January', 'English, Hindi, Telugu', 'Third-year CSE. Into football and late-night coding. Looking for someone tidy who does not mind a few friends over on weekends.'),
  m('b', 'Rohan Mishra', 23, 'Working', 'Infosys, Infocity', 'Infocity', 9000, 'Veg', 'Early riser', 'Shared 2 BHK', 'February', 'English, Hindi, Odia', 'Software engineer, gym in the mornings and cooks most evenings. Prefers a quiet, clean flat close to the office.', 0.004),
  m('c', 'Sameer Khan', 22, 'Student', 'KIIT University', 'Patia', 6500, 'Non-veg', 'Flexible', 'PG or shared room', 'January', 'English, Hindi, Urdu', 'Final-year mechanical student preparing for placements. Easy-going, splits chores fairly.'),
  m('d', 'Karthik Iyer', 24, 'Working', 'TCS, Chandrasekharpur', 'Chandrasekharpur', 11000, 'Veg', 'Early riser', '2 BHK flat', 'March', 'English, Tamil, Hindi', 'Analyst who enjoys cricket and weekend treks. Looking for a long-term flatmate, ideally someone working.'),
  m('e', 'Arjun Patnaik', 20, 'Student', 'SOA University', 'Jaydev Vihar', 6000, 'Either', 'Night owl', 'Shared room', 'January', 'English, Odia', 'Second-year law student, plays the guitar. Budget-conscious and happy to share a room.', 0.003),
  m('f', 'Vivek Sharma', 25, 'Working', 'Wipro, Infocity', 'Patia', 10000, 'Non-veg', 'Flexible', '2 BHK flat', 'February', 'English, Hindi', 'Product designer working hybrid. Likes a well-kept living room and good Wi-Fi. Non-smoker.', -0.004),
  m('g', 'Nikhil Das', 22, 'Student', 'IIT Bhubaneswar', 'Khandagiri', 5500, 'Veg', 'Early riser', 'Shared room', 'January', 'English, Bengali, Hindi', 'M.Tech student, mostly in the lab. Wants a calm place to study and someone to share cooking with.'),
  m('h', 'Rahul Verma', 26, 'Working', 'Bank, Saheed Nagar', 'Saheed Nagar', 12000, 'Non-veg', 'Early riser', '2 BHK flat', 'March', 'English, Hindi', 'Relationship manager, organised and punctual. Prefers a flatmate who is working and keeps similar hours.'),
  m('i', 'Ankit Jena', 21, 'Student', 'CV Raman Global University', 'Nayapalli', 6500, 'Non-veg', 'Night owl', 'PG or shared room', 'February', 'English, Odia, Hindi', 'Electronics student and amateur photographer. Friendly, enjoys exploring food spots around the city.'),
  m('j', 'Pranav Kulkarni', 23, 'Working', 'Startup, Patia', 'Patia', 8500, 'Veg', 'Flexible', 'Shared 2 BHK', 'January', 'English, Marathi, Hindi', 'Backend developer at an early-stage startup. Reads a lot, cooks simple meals, values privacy and quiet hours.', 0.006),
]

interface Prefs { minAge: number; maxAge: number; budget: number; food: Food; sleep: Sleep; kind: 'Any' | Mate['kind']; area: string }
const DEFAULT: Prefs = { minAge: 19, maxAge: 26, budget: 9000, food: 'Either', sleep: 'Flexible', kind: 'Any', area: 'Patia' }

const km = (a: [number, number], b: [number, number]) => {
  const R = 6371, t = Math.PI / 180, dLat = (b[0] - a[0]) * t, dLng = (b[1] - a[1]) * t
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Weighted fit between my preferences and one profile, 0 to 100. */
function score(p: Prefs, x: Mate, dist: number) {
  const gap = x.age < p.minAge ? p.minAge - x.age : x.age > p.maxAge ? x.age - p.maxAge : 0
  let s = Math.max(0, 20 - gap * 7)
  s += x.budget <= p.budget ? 20 - Math.min(6, (p.budget - x.budget) / 500) : Math.max(0, 14 - (x.budget - p.budget) / 250)
  s += p.food === x.food ? 16 : p.food === 'Either' || x.food === 'Either' ? 11 : 2
  s += p.sleep === x.sleep ? 16 : p.sleep === 'Flexible' || x.sleep === 'Flexible' ? 10 : 3
  s += dist < 1 ? 25 : dist < 3 ? 19 : dist < 6 ? 12 : dist < 10 ? 6 : 2
  return Math.round(Math.min(97, s))
}

const hue = (id: string) => (id.charCodeAt(0) * 47) % 360
const Avatar = ({ x, size = 56 }: { x: Mate; size?: number }) => (
  <span className="ub-avatar" style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(135deg, hsl(${hue(x.id)} 32% 72%), hsl(${(hue(x.id) + 40) % 360} 30% 52%))` }}>
    {x.name.split(' ').map((w) => w[0]).join('')}
  </span>
)

function Ring({ value }: { value: number }) {
  const [v, setV] = useState(0)
  useEffect(() => { const t = requestAnimationFrame(() => setV(value)); return () => cancelAnimationFrame(t) }, [value])
  const c = 2 * Math.PI * 22
  return (
    <span className="ub-ring" aria-label={`${value}% match`}>
      <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22" /><circle cx="26" cy="26" r="22" className="fill" style={{ strokeDasharray: c, strokeDashoffset: c * (1 - v / 100) }} /></svg>
      <b>{value}%</b>
    </span>
  )
}

function Radar({ center, mates, focus, onPick }: { center: [number, number]; mates: (Mate & { dist: number; match: number })[]; focus: string; onPick: (id: string) => void }) {
  const R = 140, MAX = 12
  // Square-root scale spreads nearby profiles out instead of crowding the centre.
  const scale = (d: number) => Math.sqrt(Math.min(d, MAX) / MAX) * R
  return (
    <div className="ub-radar">
      <svg viewBox="-160 -160 320 320" role="img" aria-label="Roommates around you">
        {[1, 4, 10].map((k) => <g key={k}><circle r={scale(k)} className="ring" /><text y={-scale(k) - 4} className="lbl">{k} km</text></g>)}
        <g className="sweep"><path d={`M0 0 L0 ${-R} A${R} ${R} 0 0 1 ${R * Math.sin(Math.PI / 3)} ${-R * Math.cos(Math.PI / 3)} Z`} /></g>
        {mates.map((x, i) => {
          const dx = (x.lng - center[1]) * 111 * Math.cos((center[0] * Math.PI) / 180), dy = (x.lat - center[0]) * 111
          const d = Math.hypot(dx, dy) || 0.001, r = scale(d)
          return (
            <g key={x.id} className={`dot${focus === x.id ? ' on' : ''}${x.match >= 80 ? ' strong' : ''}`} style={{ animationDelay: `${i * 90}ms` }} transform={`translate(${(dx / d) * r} ${(-dy / d) * r})`} onClick={() => onPick(x.id)}>
              <circle r={x.match >= 80 ? 7 : 5.5} /><title>{x.name}, {x.dist.toFixed(1)} km</title>
            </g>
          )
        })}
        <circle r="7" className="me" /><circle r="7" className="me-pulse" />
      </svg>
    </div>
  )
}

const KEY = 'ue-ubconnect-'
const load = <T,>(k: string, d: T): T => { try { return { ...d, ...JSON.parse(localStorage.getItem(KEY + k) ?? '{}') } } catch { return d } }

export default function Connect() {
  const { user, profile } = useAuth()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const toast = useToast()
  const [p, setP] = useState<Prefs>(() => load('prefs', DEFAULT))
  const [here, setHere] = useState<[number, number] | null>(null)
  const [locating, setLocating] = useState(false)
  const [open, setOpen] = useState<string>('')
  const [sent, setSent] = useState<Record<string, number>>(() => load(`sent-${user?.uid ?? 'guest'}`, {}))
  useEffect(() => { localStorage.setItem(KEY + 'prefs', JSON.stringify(p)) }, [p])

  const center = here ?? AREAS[p.area]
  const list = useMemo(() => MATES
    .filter((x) => p.kind === 'Any' || x.kind === p.kind)
    .map((x) => { const dist = km(center, [x.lat, x.lng]); return { ...x, dist, match: score(p, x, dist) } })
    .sort((a, b) => b.match - a.match), [p, center[0], center[1]])
  const far = here && list.every((x) => x.dist > 50)
  const top = list.filter((x) => x.match >= 80).length
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setP({ ...p, [k]: v })

  const locate = () => {
    if (!navigator.geolocation) return toast('Location is not available in this browser.', 'error')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => { setHere([pos.coords.latitude, pos.coords.longitude]); setLocating(false); toast('Using your current location. It stays on this device.') },
      () => { setLocating(false); toast('Location permission was not given. Choose an area instead.', 'error') },
      { enableHighAccuracy: false, timeout: 10000 },
    )
  }
  const connect = (x: Mate) => {
    if (!user) return nav(`/login?next=${pathname}`)
    if (profile?.role !== 'bachelor') return toast('UBConnect is for tenant accounts.', 'error')
    const next = { ...sent, [x.id]: Date.now() }
    setSent(next); localStorage.setItem(`${KEY}sent-${user.uid}`, JSON.stringify(next))
    toast(`Request sent to ${x.name.split(' ')[0]}. You will be notified when they accept.`)
  }
  const current = list.find((x) => x.id === open)

  return (
    <div className="page ub">
      <PageHead title="UBConnect" text="Find a roommate who fits: similar age and budget, matching habits, and close to where you want to live."
        action={<span className="ub-badge"><span className="live-dot" /> Preview</span>} />
      <p className="note">This is a preview with sample profiles. Your location is used only on this device and is never saved.</p>

      <div className="ub-top">
        <section className="panel ub-prefs">
          <p className="label">What you are looking for</p>
          <div className="form-grid">
            <label className="input"><span>Age from</span><input type="number" min={17} max={40} value={p.minAge} onChange={(e) => set('minAge', +e.target.value)} /></label>
            <label className="input"><span>Age to</span><input type="number" min={17} max={45} value={p.maxAge} onChange={(e) => set('maxAge', +e.target.value)} /></label>
            <label className="input"><span>Your budget (₹ per month)</span>
              <select value={p.budget} onChange={(e) => set('budget', +e.target.value)}>{[5000, 6000, 7000, 8000, 9000, 10000, 12000, 15000].map((n) => <option key={n} value={n}>Up to {rupees(n)}</option>)}</select></label>
            <label className="input"><span>Roommate is a</span>
              <select value={p.kind} onChange={(e) => set('kind', e.target.value as Prefs['kind'])}><option>Any</option><option>Student</option><option>Working</option></select></label>
            <label className="input"><span>Food</span>
              <select value={p.food} onChange={(e) => set('food', e.target.value as Food)}><option>Either</option><option>Veg</option><option>Non-veg</option></select></label>
            <label className="input"><span>Sleep schedule</span>
              <select value={p.sleep} onChange={(e) => set('sleep', e.target.value as Sleep)}><option>Flexible</option><option>Early riser</option><option>Night owl</option></select></label>
            <label className="input span2"><span>Live near</span>
              <select value={here ? 'here' : p.area} onChange={(e) => { if (e.target.value === 'here') locate(); else { setHere(null); set('area', e.target.value) } }}>
                {Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)}<option value="here">My current location</option>
              </select></label>
          </div>
          <button className="btn secondary full" onClick={locate} disabled={locating}><Icon name="pin" size={16} /> {locating ? 'Finding you…' : here ? 'Location on, refresh' : 'Use my current location'}</button>
          {far && <p className="muted small">Sample profiles are in Bhubaneswar, so distances from your location are large. Choose an area to try it.</p>}
        </section>

        <section className="panel ub-map">
          <div className="ub-map-head"><p className="label">Around {here ? 'you' : p.area}</p><span className="muted small"><strong>{top}</strong> strong {top === 1 ? 'match' : 'matches'}</span></div>
          <Radar center={center} mates={list} focus={open} onPick={setOpen} />
          <p className="muted small ub-legend"><i className="lg strong" /> 80% match or more <i className="lg" /> Other profiles</p>
        </section>
      </div>

      <h2 className="sub">Best matches for you</h2>
      <div className="grid ub-grid">
        {list.map((x) => (
          <article className={open === x.id ? 'card ub-card on' : 'card ub-card'} key={x.id}>
            <div className="ub-card-top">
              <Avatar x={x} />
              <div><h3>{x.name}, {x.age}</h3><p className="muted small">{x.kind} · {x.place}</p></div>
              <Ring value={x.match} />
            </div>
            <p className="where"><Icon name="pin" size={14} /> {x.area} · {x.dist < 0.3 ? 'very close' : `${x.dist.toFixed(1)} km away`}</p>
            <ul className="ub-tags"><li>Up to {rupees(x.budget)}</li><li>{x.food}</li><li>{x.sleep}</li><li>Non-smoker</li></ul>
            <div className="ub-actions">
              <button className="btn secondary small" onClick={() => setOpen(x.id)}>View profile</button>
              {sent[x.id] ? <span className="pill"><Icon name="check" size={13} /> Request sent</span>
                : <button className="btn small" onClick={() => connect(x)}>Connect</button>}
            </div>
          </article>
        ))}
      </div>

      {current && (
        <div className="ub-sheet-wrap" onClick={() => setOpen('')} role="dialog" aria-label={current.name}>
          <div className="ub-sheet" onClick={(e) => e.stopPropagation()}>
            <button className="ub-close" onClick={() => setOpen('')} aria-label="Close"><Icon name="x" /></button>
            <div className="ub-card-top"><Avatar x={current} size={72} /><div><h2>{current.name}, {current.age}</h2><p className="muted">{current.kind} · {current.place}</p></div><Ring value={current.match} /></div>
            <p className="prose">{current.bio}</p>
            <dl className="facts">
              {([['Area', `${current.area} (${current.dist.toFixed(1)} km)`], ['Budget', `Up to ${rupees(current.budget)} / month`], ['Looking for', current.lookingFor],
                ['Move-in', current.moveIn], ['Food', current.food], ['Sleep', current.sleep], ['Smoking', 'No'], ['Languages', current.languages]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <div className="form-actions">
              {sent[current.id] ? <span className="pill"><Icon name="check" size={13} /> Request sent</span> : <button className="btn" onClick={() => connect(current)}>Send connect request</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
