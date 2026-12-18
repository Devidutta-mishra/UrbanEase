import { useRef } from 'react'
import { gsap, useGSAP, still } from '../lib/motion'
import { photoReveal } from '../lib/fx'
import Icon, { type IconName } from './Icon'

const POINTS: [IconName, string, string][] = [
  ['shield', 'Reviewed listings', 'Every new or updated listing is reviewed by our team before it is visible to tenants.'],
  ['phone', 'Direct contact', 'Pay ₹49 once to get the owner’s name and phone number.'],
  ['home', 'No brokerage', 'Properties are listed by their owners, so there is no broker’s commission.'],
  ['star', 'Genuine reviews', 'Only tenants who have paid for a property may review it.'],
]

export default function Why() {
  const root = useRef<HTMLElement>(null)
  useGSAP(() => {
    photoReveal(root.current)
    if (still) return
    gsap.from('.point', { y: 30, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.points', start: 'top 85%' } })
  }, { scope: root })
  return (
    <section className="section why" id="why" ref={root}>
      <div className="section-head"><div><p className="kicker">Why UrbanEase</p><h2>A safer, simpler way to rent.</h2></div></div>
      <div className="bento">
        <figure className="b-photo" data-reveal>
          <img src="/photos/hero-2.jpg" srcSet="/photos/hero-2-sm.jpg 900w, /photos/hero-2.jpg 1920w" sizes="(max-width: 860px) 100vw, 40vw" alt="Warm, well-lit bedroom" loading="lazy" />
          <figcaption className="glass"><strong>Every home is reviewed</strong><span>before tenants can see it.</span></figcaption>
        </figure>
        {POINTS.map(([icon, title, text]) => (
          <div className="b-card glass point" key={title}>
            <span className="ico"><Icon name={icon} size={22} /></span>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
