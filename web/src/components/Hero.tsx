import { useRef, useState, type FormEvent } from 'react'
import { gsap, useGSAP, still } from '../lib/motion'
import { NO_FILTERS, type Filters } from '../lib/listings'
import Icon from './Icon'

const TYPES = [['', 'All homes'], ['Apartment', 'Apartment'], ['PG', 'PG'], ['Shared Room', 'Shared room'], ['Studio Apartment', 'Studio'], ['Independent House', 'Independent house']]
const TILES = [
  { src: '/photos/hero-1.jpg', type: 'Apartment', label: 'Apartments' },
  { src: '/photos/h5.jpg', type: 'PG', label: 'PG accommodation' },
  { src: '/photos/h4.jpg', type: 'Studio Apartment', label: 'Studios' },
  { src: '/photos/hero-3.jpg', type: 'Shared Room', label: 'Shared rooms' },
  { src: '/photos/h2.jpg', type: 'Independent House', label: 'Independent houses' },
]

export default function Hero({ onSearch }: { onSearch: (f: Filters) => void }) {
  const root = useRef<HTMLElement>(null)
  const [f, setF] = useState<Filters>(NO_FILTERS)

  useGSAP(() => {
    if (still) return
    gsap.timeline({ defaults: { ease: 'power3.out', duration: 1 } })
      .from('.hero-top > *', { y: 24, autoAlpha: 0, stagger: 0.08 })
      .from('.tile', { y: 60, autoAlpha: 0, stagger: 0.07, duration: 1.1 }, 0.35)
    gsap.utils.toArray<HTMLElement>('.tile', root.current).forEach((t, i) => {
      gsap.to(t.querySelector('img'), { yPercent: 8 + (i % 2) * 6, ease: 'none', scrollTrigger: { trigger: '.tiles', start: 'top 70%', end: 'bottom top', scrub: true } })
    })
  }, { scope: root })

  const submit = (e: FormEvent) => { e.preventDefault(); onSearch(f) }

  return (
    <header className="hero" ref={root}>
      <div className="hero-top">
        <p className="eyebrow"><Icon name="shield" size={15} /> Verified rental homes across India</p>
        <h1>Verified rental homes,<br />listed directly by owners.</h1>
        <p className="lede">Apartments, PG accommodation and shared flats for students and working professionals. Each listing is reviewed by our team before it is published.</p>

        <form className="search" onSubmit={submit}>
          <div className="tabs" role="radiogroup" aria-label="Property type">
            {TYPES.map(([v, label]) => (
              <button type="button" role="radio" aria-checked={f.type === v} key={label} className={f.type === v ? 'on' : ''} onClick={() => setF({ ...f, type: v })}>{label}</button>
            ))}
          </div>
          <div className="search-row">
            <label className="field">
              <span>Bedrooms</span>
              <select value={f.rooms} onChange={(e) => setF({ ...f, rooms: +e.target.value })}>
                <option value="0">Any</option>
                {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} BHK</option>)}
              </select>
            </label>
            <label className="field">
              <span>Monthly budget</span>
              <select value={f.maxRent} onChange={(e) => setF({ ...f, maxRent: +e.target.value })}>
                <option value="0">No limit</option>
                {[8000, 12000, 18000, 25000].map((n) => <option key={n} value={n}>Up to ₹{n.toLocaleString('en-IN')}</option>)}
              </select>
            </label>
            <button type="submit"><Icon name="search" /> Search homes</button>
          </div>
        </form>

        <ul className="trust">
          <li><Icon name="check" size={16} /> Reviewed before publication</li>
          <li><Icon name="check" size={16} /> Direct contact with owners</li>
          <li><Icon name="check" size={16} /> No brokerage charges</li>
        </ul>
      </div>

      <div className="tiles">
        {TILES.map((t) => (
          <button key={t.label} className="tile" onClick={() => onSearch({ ...NO_FILTERS, type: t.type })}>
            <span className="tile-img"><img src={t.src} alt="" loading="eager" /></span>
            <span className="tile-label">{t.label} <Icon name="arrow" size={16} /></span>
          </button>
        ))}
      </div>
    </header>
  )
}
