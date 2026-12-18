import { useRef } from 'react'
import { Link } from 'react-router'
import { gsap, ScrollTrigger, useGSAP, still } from '../lib/motion'
import { useFeed } from '../pages/Browse'
import PropertyCard from './PropertyCard'
import Icon from './Icon'
import { CardSkeletons } from './ui'

/** Latest listings on the home page. */
export default function Homes() {
  const root = useRef<HTMLElement>(null)
  const { homes, loading, saved, toggle } = useFeed()
  const shown = homes.slice(0, homes.length >= 6 ? 6 : homes.length >= 4 ? 4 : homes.length)
  const featured = shown.length >= 4
  const key = shown.map((h) => h.propertyId).join()

  useGSAP(() => {
    ScrollTrigger.refresh()
    if (still || !shown.length) return
    gsap.utils.toArray<HTMLElement>('.card', root.current).forEach((el, i) => {
      gsap.fromTo(el, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, delay: (i % 3) * 0.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } })
    })
  }, { scope: root, dependencies: [key], revertOnUpdate: true })

  return (
    <section className="section homes" id="homes" ref={root}>
      <div className="section-head">
        <div><p className="kicker">Available now</p><h2>Available properties</h2></div>
        <Link className="btn secondary" to="/homes">View all properties <Icon name="arrow" /></Link>
      </div>
 
      {loading ? <CardSkeletons /> : <div className={featured ? 'grid featured' : 'grid'}>
        {shown.map((p) => (
          <PropertyCard key={p.propertyId} p={p} to={`/homes/${p.propertyId}`}
            saved={saved.has(p.propertyId)} onSave={toggle && (() => toggle(p.propertyId))} />
        ))}
      </div>}
      {!loading && !shown.length && <p className="empty">No properties are available at the moment. Please check back soon.</p>}
    </section>
  )
}
