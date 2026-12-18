import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP, still } from '../lib/motion'
import Icon from './Icon'

/** Small, working pieces of the product that play out as each step scrolls in. */
const Search = () => (
  <div className="vig v-search">
    <div className="v-bar"><Icon name="search" size={16} /> <span className="v-type">Patia, Bhubaneswar</span><i className="v-caret" /></div>
    <div className="v-chips"><span>Apartment</span><span>2 BHK</span><span>Up to ₹12,000</span></div>
    <p className="v-found"><span className="live-dot" /> Showing verified homes only</p>
  </div>
)
const Pay = () => (
  <div className="vig v-pay">
    <div className="v-row"><span>Owner name and number</span><strong>₹49</strong></div>
    <div className="v-row v-soft"><span>Brokerage</span><span>₹0</span></div>
    <span className="v-btn"><span className="t1">Pay ₹49</span><span className="t2"><Icon name="check" size={16} /> Unlocked</span></span>
  </div>
)
const Connect = () => (
  <div className="vig v-contact">
    <span className="avatar" style={{ width: 46, height: 46 }}>RK</span>
    <div className="v-who"><strong className="v-blur">Rakesh Kumar</strong><span className="v-blur">+91 98•••• ••210</span></div>
    <span className="v-call"><Icon name="phone" size={18} /></span>
  </div>
)
const Review = () => (
  <div className="vig v-review">
    <p className="v-q">How was your stay?</p>
    <div className="v-stars">{[0, 1, 2, 3, 4].map((k) => <span key={k}><Icon name="star" size={26} filled /></span>)}</div>
    <span className="pill v-posted"><Icon name="check" size={13} /> Review posted</span>
  </div>
)

const STEPS = [
  ['Search', 'Filter by area, type, bedrooms and budget. Only listings our team has verified appear.', Search],
  ['Unlock', 'Like a home? Complete your details and pay ₹49 once to unlock the owner.', Pay],
  ['Connect', 'Call the owner directly, ask your questions and fix a time to visit.', Connect],
  ['Move in', 'Settle in, then rate the home so the next tenant knows what to expect.', Review],
] as const

export default function Steps() {
  const root = useRef<HTMLElement>(null)

  useGSAP(() => {
    const rows = gsap.utils.toArray<HTMLElement>('.jr-row', root.current)
    if (still) { rows.forEach((r) => r.classList.add('on', 'played')); return }
    gsap.fromTo('.jr-fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.journey', start: 'top 65%', end: 'bottom 65%', scrub: 0.4 } })
    gsap.from('.how-head > *', { y: 30, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.how-head', start: 'top 80%' } })
    rows.forEach((row) => {
      ScrollTrigger.create({ trigger: row, start: 'top 65%', end: 'bottom 35%', toggleClass: 'on' })
      const q = gsap.utils.selector(row)
      gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 72%' }, onComplete: () => row.classList.add('played') })
        .from(q('.jr-text > *'), { y: 24, autoAlpha: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out' })
        .from(q('.vig'), { y: 40, scale: 0.95, autoAlpha: 0, duration: 0.9, ease: 'expo.out' }, 0.1)
        .from(q('.v-type'), { width: 0, duration: 0.9, ease: 'steps(18)' }, 0.5)
        .from(q('.v-chips span, .v-row'), { y: 12, scale: 0.8, autoAlpha: 0, stagger: 0.12, duration: 0.5, ease: 'back.out(2)' }, 0.8)
        .from(q('.v-found, .v-btn, .v-call'), { autoAlpha: 0, y: 10, duration: 0.5 }, 1.1)
        .fromTo(q('.v-blur'), { filter: 'blur(7px)' }, { filter: 'blur(0px)', duration: 0.9, stagger: 0.15 }, 1.2)
        .from(q('.v-stars span'), { scale: 0, rotate: -40, stagger: 0.1, duration: 0.45, ease: 'back.out(3)' }, 0.8)
        .from(q('.v-posted'), { scale: 0.6, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)' }, 1.5)
    })
  }, { scope: root })

  return (
    <section className="how-band" id="how" ref={root}>
      <div className="section how2">
        <div className="how-head">
          <p className="kicker">How it works</p>
          <h2>From search to keys, in four steps.</h2>
          <p className="how-note"><Icon name="shield" size={18} /> Tenants pay ₹49 per home. Owners list for free.</p>
        </div>
        <ol className="journey">
          <i className="jr-line" aria-hidden><i className="jr-fill" /></i>
          {STEPS.map(([title, text, Vig], n) => (
            <li className="jr-row" key={title}>
              <span className="jr-dot">{n + 1}</span>
              <div className="jr-text"><small>Step 0{n + 1}</small><h3>{title}</h3><p>{text}</p></div>
              <Vig />
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
