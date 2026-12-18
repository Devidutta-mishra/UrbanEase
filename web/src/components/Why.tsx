import { useRef } from 'react'
import { gsap, useGSAP, still } from '../lib/motion'
import { useFeed } from '../pages/Browse'
import Icon from './Icon'
import CountUp from './CountUp'

const ROWS: [string, string, string][] = [
  ['Broker commission on top of rent', 'No brokerage', 'Owners list their own homes.'],
  ['Photos and prices that do not match', 'Reviewed listings', 'Our team checks every listing before it goes live.'],
  ['Owner details hidden behind endless calls', 'Owner contact for ₹49', 'Real name and phone number, unlocked once.'],
  ['Reviews anyone can write', 'Genuine reviews', 'Only tenants who paid to view a home can rate it.'],
  ['Owners never know who is moving in', 'Known tenants', 'Owners see the details of everyone staying.'],
]

export default function Why() {
  const root = useRef<HTMLElement>(null)
  const { homes } = useFeed()

  useGSAP(() => {
    if (still) return
    const st = { trigger: root.current, start: 'top 70%' }
    gsap.fromTo('.why3-panel', { clipPath: 'inset(8% 6% 8% 6% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 36px)', duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: root.current, start: 'top 85%' } })
    gsap.fromTo('.why3-bg', { yPercent: -8, scale: 1.15 }, { yPercent: 8, scale: 1.05, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } })
    gsap.from('.why3-copy > *', { y: 30, autoAlpha: 0, stagger: 0.1, duration: 1, ease: 'power3.out', scrollTrigger: st })
    gsap.from('.compare', { y: 60, autoAlpha: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: st })
    gsap.utils.toArray<HTMLElement>('.cmp-row', root.current).forEach((row, n) => {
      const q = gsap.utils.selector(row)
      gsap.timeline({ scrollTrigger: { trigger: '.compare', start: 'top 70%' }, delay: 0.35 + n * 0.16 })
        .from(q('.cmp-old'), { x: -16, autoAlpha: 0, duration: 0.5, ease: 'power2.out' })
        .fromTo(q('.cmp-old .t span'), { backgroundSize: '0% 1.5px' }, { backgroundSize: '100% 1.5px', duration: 0.6, ease: 'power2.inOut' }, 0.35)
        .from(q('.cmp-new'), { x: 20, autoAlpha: 0, duration: 0.6, ease: 'power3.out' }, 0.45)
        .from(q('.cmp-new .tick'), { scale: 0, rotate: -90, duration: 0.5, ease: 'back.out(3)' }, 0.6)
    })
  }, { scope: root })

  return (
    <section className="section why3" id="why" ref={root}>
      <div className="why3-panel">
        <img className="why3-bg" src="/photos/hero-4-sm.jpg" srcSet="/photos/hero-4-sm.jpg 900w, /photos/hero-4.jpg 2000w" sizes="100vw" alt="" loading="lazy" />
        <div className="why3-copy">
          <p className="kicker">Why UrbanEase</p>
          <h2>Renting, without the usual headaches.</h2>
          <p>Built for students and working bachelors who want a real home without brokers, fake listings or surprises.</p>
          {homes.length > 0 && <span className="why3-live"><span className="live-dot" /> <strong><CountUp n={homes.length} /></strong> verified homes live now</span>}
        </div>
        <div className="compare">
          <div className="cmp-head"><span>The usual way</span><span><span className="mark"><Icon name="home" size={14} /></span>With UrbanEase</span></div>
          {ROWS.map(([old, title, text]) => (
            <div className="cmp-row" key={title}>
              <p className="cmp-old"><span className="x"><Icon name="x" size={13} /></span><span className="t"><span>{old}</span></span></p>
              <p className="cmp-new"><span className="tick"><Icon name="check" size={15} /></span><span><strong>{title}</strong><small>{text}</small></span></p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
