import { useRef } from 'react'
import { gsap, useGSAP, still } from '../lib/motion'
import Icon, { type IconName } from './Icon'

const STEPS: [IconName, string, string][] = [
  ['search', 'Search', 'Filter by property type, bedrooms and budget. Only verified listings are shown.'],
  ['send', 'Unlock', 'Complete your details and pay ₹49 for the property you like.'],
  ['phone', 'Connect', 'Get the owner’s name and number and arrange a visit directly.'],
  ['key', 'Move in', 'Move in, and share a review to help future tenants.'],
]

export default function Steps() {
  const root = useRef<HTMLElement>(null)
  useGSAP(() => {
    if (still) return
    gsap.from('.step', { y: 70, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.steps', start: 'top 82%' } })
    gsap.from('.steps-line i', { scaleX: 0, duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '.steps', start: 'top 82%' } })
  }, { scope: root })
  return (
    <section className="how-band" id="how" ref={root}>
      <div className="section how">
      <div className="section-head"><div><p className="kicker">How it works</p><h2>Four steps from search to move-in.</h2></div></div>
      <div className="steps-line" aria-hidden><i /></div>
      <ol className="steps">
        {STEPS.map(([icon, title, text], i) => (
          <li className="step" key={title}>
            <span className="ico"><Icon name={icon} size={22} /></span>
            <small>0{i + 1}</small>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      </div>
    </section>
  )
}
