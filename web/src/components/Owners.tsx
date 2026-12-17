import { useRef } from 'react'
import { useGSAP, gsap, still } from '../lib/motion'
import { photoReveal } from '../lib/fx'
import Icon from './Icon'
import { useListProperty } from './Chrome'

export default function Owners() {
  const root = useRef<HTMLElement>(null)
  const listProperty = useListProperty()
  useGSAP(() => {
    photoReveal(root.current)
    if (still) return
    gsap.from('.owners li', { x: -30, autoAlpha: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.owners ul', start: 'top 85%' } })
    gsap.from('.owners .chip-float', { y: 40, autoAlpha: 0, scale: 0.9, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.owners .frame', start: 'top 55%' } })
  }, { scope: root })
  return (
    <section className="section owners" id="owners" ref={root}>
      <div className="frame" data-reveal>
        <img src="/photos/hero-4.jpg" srcSet="/photos/hero-4-sm.jpg 900w, /photos/hero-4.jpg 2000w" sizes="(max-width: 860px) 100vw, 50vw" alt="Bright living room with large windows" loading="lazy" />
        <div className="chip-float"><span className="pill"><Icon name="check" size={13} /> Approved</span><small>Your listing has been published</small></div>
      </div>
      <div className="owners-copy">
        <p className="kicker">For owners</p>
        <h2>List your property with UrbanEase.</h2>
        <ul>
          <li><Icon name="check" /> Add property details and photographs in minutes</li>
          <li><Icon name="check" /> Our team reviews the listing before it is published</li>
          <li><Icon name="check" /> View every request and contact tenants directly</li>
          <li><Icon name="check" /> Update availability once the property is rented</li>
        </ul>
        <button className="btn" onClick={listProperty}>List your property <Icon name="arrow" /></button>
      </div>
    </section>
  )
}
