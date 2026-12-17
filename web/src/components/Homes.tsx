import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP, still } from '../lib/motion'
import { NO_FILTERS, matches, useHomes, type Filters, type Home } from '../lib/listings'
import Icon from './Icon'

function Card({ h }: { h: Home }) {
  return (
    <div className="slot">
      <article className="card">
        <div className="shot">
          {h.imageUrls[0] ? <img src={h.imageUrls[0]} alt={h.title} loading="lazy" /> : <div className="nophoto"><Icon name="home" size={40} /></div>}
          <span className="tag">{h.propertyType}</span>
          <span className="price">₹{h.rent.toLocaleString('en-IN')}<small>/mo</small></span>
        </div>
        <h3>{h.title}</h3>
        <p className="where"><Icon name="pin" size={14} /> {h.location}</p>
        <p className="meta"><span><Icon name="bed" size={15} /> {h.rooms} bed</span><span><Icon name="bath" size={15} /> {h.bathrooms} bath</span><span>{h.furnishing}</span></p>
      </article>
    </div>
  )
}

export default function Homes({ filters, setFilters }: { filters: Filters; setFilters: (f: Filters) => void }) {
  const root = useRef<HTMLElement>(null)
  const { homes, live } = useHomes()
  const shown = homes.filter((h) => matches(h, filters))
  const types = [...new Set(homes.map((h) => h.propertyType).filter(Boolean))]
  const key = shown.map((h) => h.propertyId).join()

  useGSAP(() => {
    ScrollTrigger.refresh()
    if (still || !shown.length) return
    gsap.utils.toArray<HTMLElement>('.slot', root.current).forEach((el, i) => {
      gsap.fromTo(el, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, delay: (i % 3) * 0.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } })
      gsap.fromTo(el.querySelector('.shot'), { clipPath: 'inset(100% 0 0 0 round 22px)' }, { clipPath: 'inset(0% 0 0 0 round 22px)', duration: 1, delay: (i % 3) * 0.1, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 92%' } })
    })
  }, { scope: root, dependencies: [key], revertOnUpdate: true })

  const active = Object.values(filters).some(Boolean)

  return (
    <section className="section homes" id="homes" ref={root}>
      <div className="section-head">
        <div><p className="kicker">Available now</p><h2>Available properties</h2></div>
        {!live && <p className="note">Sample listings are shown. Live listings will appear here once public access is enabled.</p>}
      </div>
      <div className="chips" role="group" aria-label="Filter by type">
        {['', ...types].map((t) => (
          <button key={t} className={filters.type === t ? 'on' : ''} aria-pressed={filters.type === t}
            onClick={() => setFilters({ ...filters, type: t })}>{t || 'All properties'}</button>
        ))}
        {active && <button className="clear" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button>}
      </div>
      <div className="grid">{shown.map((h) => <Card key={h.propertyId} h={h} />)}</div>
      {!shown.length && <p className="empty">No properties match the selected filters. Please adjust your search.</p>}
    </section>
  )
}
